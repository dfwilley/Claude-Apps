package io.github.dfwilley.travelmap;

import android.content.res.AssetManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

// A tiny web server on the home Wi-Fi. A phone opens its page, picks KML or KMZ files, and they are
// handed to the map. It answers only on the local network and only with the code shown on the TV.
class PhoneServer {
    private static final int MAX_BYTES = 40 * 1024 * 1024;
    private final AssetManager assets;
    private final String token;
    private ServerSocket socket;
    private int port;
    private volatile boolean running;
    private final JSONArray inbox = new JSONArray();
    private volatile String state = "{}";

    PhoneServer(AssetManager assets, String token) { this.assets = assets; this.token = token; }

    void start() {
        running = true;
        Thread t = new Thread(() -> {
            for (int p = 8765; p < 8775 && socket == null; p++) {
                try { socket = new ServerSocket(p); port = p; } catch (IOException ignored) { }
            }
            if (socket == null) return;
            while (running) {
                try {
                    Socket c = socket.accept();
                    new Thread(() -> handle(c)).start();
                } catch (IOException e) { if (!running) return; }
            }
        });
        t.setDaemon(true);
        t.start();
    }

    void stop() {
        running = false;
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
    }

    // The address to show on the TV, such as http://192.168.1.23:8765/?k=ab3xyz
    String address() {
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress())
                        return "http://" + a.getHostAddress() + ":" + (port == 0 ? 8765 : port) + "/?k=" + token;
                }
            }
        } catch (Exception ignored) { }
        return "";
    }

    synchronized String take() {
        String s = inbox.toString();
        while (inbox.length() > 0) inbox.remove(0);
        return s;
    }

    synchronized void put(JSONObject o) { inbox.put(o); }

    void publish(String json) { state = json == null ? "{}" : json; }

    // ---------- one request ----------
    private void handle(Socket c) {
        try (Socket s = c) {
            s.setSoTimeout(30000);
            InputStream in = new BufferedInputStream(s.getInputStream());
            OutputStream out = s.getOutputStream();
            String line = readLine(in);
            if (line == null) return;
            String[] parts = line.split(" ");
            if (parts.length < 2) return;
            String method = parts[0], target = parts[1];
            int length = 0;
            for (String h; (h = readLine(in)) != null && !h.isEmpty(); ) {
                int i = h.indexOf(':');
                if (i > 0 && h.substring(0, i).trim().equalsIgnoreCase("Content-Length")) length = Integer.parseInt(h.substring(i + 1).trim());
            }
            String path = target, query = "";
            int q = target.indexOf('?');
            if (q >= 0) { path = target.substring(0, q); query = target.substring(q + 1); }

            if (method.equals("GET") && (path.equals("/") || path.equals("/index.html"))) {
                send(out, 200, "text/html; charset=utf-8", asset("www/phone.html"));
                return;
            }
            if (path.equals("/favicon.ico")) { send(out, 404, "text/plain", new byte[0]); return; }
            if (!token.equals(param(query, "k"))) { send(out, 403, "text/plain; charset=utf-8", "Open the address shown on the TV.".getBytes(StandardCharsets.UTF_8)); return; }

            if (method.equals("GET") && path.equals("/state")) { json(out, state); return; }
            if (!method.equals("POST")) { send(out, 404, "text/plain", new byte[0]); return; }
            if (length > MAX_BYTES) { json(out, "{\"ok\":false,\"error\":\"That file is too big (over 40 MB).\"}"); return; }
            byte[] body = readBody(in, length);

            if (path.equals("/upload")) {
                String name = param(query, "name");
                String text;
                if (body.length > 1 && body[0] == 'P' && body[1] == 'K') text = kmlFromKmz(body);
                else text = new String(body, StandardCharsets.UTF_8);
                if (text == null) { json(out, "{\"ok\":false,\"error\":\"That KMZ file has no KML inside.\"}"); return; }
                put(new JSONObject().put("type", "kml").put("name", name).put("text", text));
                json(out, "{\"ok\":true}");
            } else if (path.equals("/place") || path.equals("/action")) {
                JSONObject o = new JSONObject(new String(body, StandardCharsets.UTF_8));
                if (path.equals("/place")) o.put("type", "place");
                String type = o.optString("type");
                if (type.equals("place") || type.equals("toggle") || type.equals("delete")) put(o);
                json(out, "{\"ok\":true}");
            } else send(out, 404, "text/plain", new byte[0]);
        } catch (Exception ignored) { }
    }

    private static String kmlFromKmz(byte[] zip) throws IOException {
        String fallback = null;
        try (ZipInputStream z = new ZipInputStream(new ByteArrayInputStream(zip))) {
            for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
                String n = e.getName().toLowerCase();
                if (!n.endsWith(".kml")) continue;
                String text = new String(readAll(z), StandardCharsets.UTF_8);
                if (n.equals("doc.kml") || n.endsWith("/doc.kml")) return text;
                if (fallback == null) fallback = text;
            }
        }
        return fallback;
    }

    private byte[] asset(String name) throws IOException {
        try (InputStream a = assets.open(name)) { return readAll(a); }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n);
        return b.toByteArray();
    }

    private static byte[] readBody(InputStream in, int length) throws IOException {
        byte[] body = new byte[length];
        int got = 0;
        while (got < length) {
            int n = in.read(body, got, length - got);
            if (n < 0) break;
            got += n;
        }
        return body;
    }

    private static String readLine(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder();
        for (int ch; (ch = in.read()) >= 0; ) {
            if (ch == '\n') return b.toString().replace("\r", "");
            b.append((char) ch);
            if (b.length() > 8192) return null;
        }
        return b.length() > 0 ? b.toString() : null;
    }

    private static String param(String query, String key) {
        for (String kv : query.split("&")) {
            int i = kv.indexOf('=');
            if (i > 0 && kv.substring(0, i).equals(key)) {
                try { return URLDecoder.decode(kv.substring(i + 1), "UTF-8"); } catch (Exception e) { return ""; }
            }
        }
        return "";
    }

    private static void json(OutputStream out, String body) throws IOException {
        send(out, 200, "application/json; charset=utf-8", body.getBytes(StandardCharsets.UTF_8));
    }

    private static void send(OutputStream out, int code, String type, byte[] body) throws IOException {
        String status = code == 200 ? "OK" : code == 403 ? "Forbidden" : "Not Found";
        String head = "HTTP/1.1 " + code + " " + status + "\r\nContent-Type: " + type + "\r\nContent-Length: " + body.length
            + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.UTF_8));
        out.write(body);
        out.flush();
    }
}
