import Compression
import Foundation

// A KMZ file is a zip with the KML inside (usually doc.kml). This finds it and unpacks it.
enum KMZ {
    static func kml(from zip: Data) -> String? {
        let b = [UInt8](zip)
        func u16(_ i: Int) -> Int { i + 1 < b.count ? Int(b[i]) | Int(b[i + 1]) << 8 : 0 }
        func u32(_ i: Int) -> Int { i + 3 < b.count ? u16(i) | u16(i + 2) << 16 : 0 }
        guard b.count > 22 else { return nil }
        var eocd = -1
        var i = b.count - 22
        while i >= max(0, b.count - 66000) { if u32(i) == 0x06054b50 { eocd = i; break }; i -= 1 }
        guard eocd >= 0 else { return nil }
        var p = u32(eocd + 16)
        struct Entry { let name: String; let method: Int; let csize: Int; let usize: Int; let off: Int }
        var entries: [Entry] = []
        for _ in 0..<u16(eocd + 10) {
            guard u32(p) == 0x02014b50 else { break }
            let nlen = u16(p + 28), xlen = u16(p + 30), clen = u16(p + 32)
            guard p + 46 + nlen <= b.count else { break }
            let name = String(decoding: b[(p + 46)..<(p + 46 + nlen)], as: UTF8.self)
            entries.append(Entry(name: name, method: u16(p + 10), csize: u32(p + 20), usize: u32(p + 24), off: u32(p + 42)))
            p += 46 + nlen + xlen + clen
        }
        let isDoc = { (e: Entry) in e.name.lowercased() == "doc.kml" || e.name.lowercased().hasSuffix("/doc.kml") }
        guard let e = entries.first(where: isDoc) ?? entries.first(where: { $0.name.lowercased().hasSuffix(".kml") }) else { return nil }
        let start = e.off + 30 + u16(e.off + 26) + u16(e.off + 28)
        guard start >= 0, start + e.csize <= b.count else { return nil }
        let raw = Array(b[start..<(start + e.csize)])
        if e.method == 0 { return String(decoding: raw, as: UTF8.self) }
        guard e.method == 8, e.usize > 0, e.usize < 200_000_000 else { return nil }
        var out = [UInt8](repeating: 0, count: e.usize)
        // Apple's ZLIB setting reads raw deflate data, which is what zip files hold.
        let n = compression_decode_buffer(&out, e.usize, raw, raw.count, nil, COMPRESSION_ZLIB)
        guard n > 0 else { return nil }
        return String(decoding: out[0..<n], as: UTF8.self)
    }
}
