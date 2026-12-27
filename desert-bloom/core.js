// Sonora Blooms: the rules. No screen code here, so the tests can run it with Node.
// Run the tests: node tests/desert-bloom.test.js
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Bloom = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const VERSION = "1.11";
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MON = MONTHS.map((m) => m.slice(0, 3));

  // How far along the flowers are. "bud" is logged but does not count as blooming on the calendar.
  const STAGES = [
    { id: "bud", name: "Buds", hint: "Buds showing, no open flowers yet" },
    { id: "first", name: "First flowers", hint: "A few flowers open" },
    { id: "peak", name: "Peak", hint: "Covered in flowers" },
    { id: "fading", name: "Fading", hint: "Mostly finished, a few flowers left" },
  ];
  const STAGE_NAME = Object.fromEntries(STAGES.map((s) => [s.id, s.name]));

  const COLORS = {
    yellow: "#E3B505", orange: "#E8762C", red: "#C8322B", pink: "#D9609A", magenta: "#B5247A",
    purple: "#7D4FB3", blue: "#3F6FC4", white: "#F3EFE2", cream: "#E9DCA8", green: "#7DA453",
  };

  // Starter list for the Tucson area. "months" is a general guide to the usual season (1 = January),
  // taken from the Arizona-Sonora Desert Museum's "Desert Wildflower Blooms" page and Saguaro National
  // Park's "Flowers" page (see SOURCES). Your own sightings are what build the real calendar.
  const P = (id, name, sci, color, kind, months, note) => ({ id, name, sci, color, kind, months, note: note || "" });
  const GUIDE = [
    P("gold-poppy", "Mexican gold poppy", "Eschscholzia californica ssp. mexicana", "orange", "Wildflower", [2, 3, 4], "Late February to mid April, usually best in mid March. Good years need early, steady winter rain."),
    P("desert-lupine", "Desert lupine", "Lupinus sparsiflorus", "blue", "Wildflower", [2, 3, 4], "Late February to mid April, often alongside the poppies."),
    P("owl-clover", "Owl clover", "Castilleja exserta", "magenta", "Wildflower", [2, 3, 4], "Late February to mid April."),
    P("parry-penstemon", "Parry's penstemon", "Penstemon parryi", "pink", "Wildflower", [3], "Peaks in March."),
    P("brittlebush", "Brittlebush", "Encelia farinosa", "yellow", "Small shrub", [3], "Peaks in March; hillsides turn yellow."),
    P("fairy-duster", "Fairy duster", "Calliandra eriophylla", "pink", "Small shrub", [3], "Peaks in March. Blooms again, more lightly, in wet summers."),
    P("globemallow", "Desert globemallow", "Sphaeralcea species", "orange", "Wildflower", [3], "Spring, around March."),
    P("desert-marigold", "Desert marigold", "Baileya multiradiata", "yellow", "Wildflower", [3, 4, 5, 6, 7, 8, 9, 10], "Not tied to a season: flowers after rain in all but the coldest months."),
    P("paper-flower", "Paper flower", "Psilostrophe cooperi", "yellow", "Small shrub", [3], "Spring, around March."),
    P("desert-verbena", "Desert verbena", "Glandularia gooddingii", "purple", "Wildflower", [3], "Spring, around March."),
    P("larkspur", "Desert larkspur", "Delphinium parishii", "blue", "Wildflower", [3], "Spring, around March."),
    P("indigobush", "Indigo bush", "Dalea pulchra", "pink", "Shrub", [3], "Spring, around March."),
    P("ocotillo", "Ocotillo", "Fouquieria splendens", "red", "Shrub", [3, 4], "Red flower spikes at the cane tips, reliably through April, whatever the rain."),
    P("creosote", "Creosote bush", "Larrea tridentata", "yellow", "Shrub", [3, 4, 5], "Mainly spring; sometimes again after summer rain."),
    P("hedgehog", "Strawberry hedgehog cactus", "Echinocereus fasciculatus", "magenta", "Cactus", [4, 5], "April is the best month for the widest mix of cactus flowers."),
    P("blue-palo-verde", "Blue palo verde", "Parkinsonia florida", "yellow", "Tree", [4], "Late April. Grows mostly along washes."),
    P("foothill-palo-verde", "Foothill palo verde", "Parkinsonia microphylla", "yellow", "Tree", [5], "About two weeks after the blue palo verde; paler yellow."),
    P("velvet-mesquite", "Velvet mesquite", "Prosopis velutina", "cream", "Tree", [4, 5], "Spring; often blooms again in summer."),
    P("staghorn-cholla", "Staghorn cholla", "Cylindropuntia versicolor", "orange", "Cactus", [4, 5], "Flower color varies from plant to plant: yellow, orange, red or purple."),
    P("teddy-bear-cholla", "Teddy bear cholla", "Cylindropuntia bigelovii", "green", "Cactus", [4, 5], "Small pale green flowers."),
    P("prickly-pear", "Prickly pear", "Opuntia species", "yellow", "Cactus", [4, 5], "Usually best in early May."),
    P("soaptree-yucca", "Soaptree yucca", "Yucca elata", "white", "Yucca", [4, 5], "Tall stalk of white flowers."),
    P("fishhook-pincushion", "Fishhook pincushion", "Mammillaria grahamii", "pink", "Cactus", [4, 5, 7, 8], "A ring of pink flowers. Also opens about five days after each of the first few summer rains."),
    P("saguaro", "Saguaro", "Carnegiea gigantea", "white", "Cactus", [4, 5, 6], "First flowers in late April; peak from the last week of May through the first week of June. Each flower opens at night and lasts into the next day."),
    P("ironwood", "Desert ironwood", "Olneya tesota", "purple", "Tree", [5], "Usually late May, with a heavy bloom about every other year."),
    P("desert-willow", "Desert willow", "Chilopsis linearis", "pink", "Tree", [4, 5, 6, 7, 8, 9, 10], "Spring through fall when it has enough water."),
    P("night-blooming-cereus", "Night-blooming cereus", "Peniocereus greggii", "white", "Cactus", [6, 7], "Queen of the night: flowers open after dark and are gone by morning, most of them on the same few nights."),
    P("sotol", "Sotol", "Dasylirion wheeleri", "cream", "Yucca", [6, 7, 8, 9], "Summer flower season."),
    P("palmer-agave", "Palmer's agave", "Agave palmeri", "yellow", "Agave", [6, 7, 8, 9], "Century plant: one tall stalk, summer. The plant dies after flowering."),
    P("sacred-datura", "Sacred datura", "Datura wrightii", "white", "Wildflower", [6, 7, 8, 9], "Mainly summer; large white trumpets that open in the evening. All parts are poisonous."),
    P("desert-senna", "Desert senna", "Senna covesii", "yellow", "Wildflower", [6, 7, 8, 9], "Flowers after any warm rain; best in summer."),
    P("summer-poppy", "Summer poppy", "Kallstroemia grandiflora", "orange", "Wildflower", [7, 8, 9], "Arizona poppy: about three weeks after the first soaking monsoon rain."),
    P("devils-claw", "Devil's claw", "Proboscidea parviflora", "pink", "Wildflower", [7, 8, 9], "About three weeks after the first soaking monsoon rain."),
    P("desert-zinnia", "Desert zinnia", "Zinnia acerosa", "white", "Small shrub", [3, 4, 7, 8, 9], "Flowers well in both rainy seasons."),
    P("fishhook-barrel", "Fishhook barrel cactus", "Ferocactus wislizeni", "orange", "Cactus", [8, 9], "A crown of flowers through August and September."),
    P("desert-broom", "Desert broom", "Baccharis sarothroides", "cream", "Shrub", [10, 11], "Late fall; the fluffy white seed follows."),
  ];
  // What Saguaro National Park's "Flowers" page says about each of its three flower seasons, and which starter
  // plants it lists under each (read December 13, 2026; the page was last updated May 5, 2025). The park gives
  // exact weeks only for the saguaro, on its Saguaro Flower Power Project page.
  const NPS_SEASONS = {
    spring: { name: "spring flower season (March)", says: "blooms are often best mid to late March", peak: [7, 8] },
    cactus: { name: "cactus flower season (April and May)", says: "the first week in May is when you will likely find the greatest number of species in bloom", peak: [12, 12] },
    summer: { name: "summer flower season (June to September)", says: "good summer rains can increase late blooming of many species", peak: null },
  };
  const NPS_LIST = {
    spring: ["desert-zinnia", "desert-marigold", "paper-flower", "brittlebush", "gold-poppy", "globemallow", "ocotillo", "fairy-duster", "indigobush", "parry-penstemon", "desert-verbena", "larkspur", "desert-lupine"],
    cactus: ["saguaro", "teddy-bear-cholla", "prickly-pear", "staghorn-cholla", "fishhook-pincushion", "hedgehog", "soaptree-yucca", "blue-palo-verde", "foothill-palo-verde", "velvet-mesquite"],
    summer: ["night-blooming-cereus", "sotol", "palmer-agave", "fishhook-barrel"],
  };
  // Timing the sources state outright, in thirds of a month (0 = early January). Everything else is worked out
  // from the plant's usual months. Saguaro: the park's Flower Power page ("flowering begins around the last two
  // weeks of April, and peak flowering occurs during the last week of May through the first week in June").
  // The others repeat what the plant's own note in GUIDE already says.
  const TIMING = {
    saguaro: { first: 10, firstTo: 11, peak: [14, 15], stated: true },
    "gold-poppy": { first: 5, peak: [7, 7], last: 10 }, "desert-lupine": { first: 5, last: 10 }, "owl-clover": { first: 5, last: 10 },
    "blue-palo-verde": { first: 11, peak: [11, 11], last: 11 }, "prickly-pear": { peak: [12, 12] }, ironwood: { first: 14, peak: [14, 14], last: 14 },
  };
  // A picture of each starter plant in flower, saved in the plants folder under the plant's id. Each comes from
  // Wikimedia Commons under a licence that allows reuse with credit; "by" and "lic" are shown under the picture.
  const PLANT_PHOTOS = {
    "gold-poppy": { by: "Kaldari", lic: "CC0", url: "https://commons.wikimedia.org/wiki/File:Kaldari_Eschscholzia_californica_01.jpg" },
    "desert-lupine": { by: "Krzysztof Ziarnek", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Lupinus_sparsiflorus_kz02.jpg" },
    "owl-clover": { by: "Bureau of Land Management", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Castilleja_exserta_in_Arizona_(33569624914).jpg" },
    "parry-penstemon": { by: "Rachel Stringham", lic: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Penstemon_parryi_-_Rachel_Stringham_01.jpg" },
    "brittlebush": { by: "Joshua Tree National Park", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Brittlebush_(Encelia_farinosa)_flower_(17238752305).jpg" },
    "fairy-duster": { by: "Krzysztof Ziarnek", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Calliandra_eriophylla_kz01.jpg" },
    "globemallow": { by: "Sue in az", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Desert-Globemalllow.jpg" },
    "desert-marigold": { by: "Stan Shebs", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Baileya_multiradiata_flower_2.jpg" },
    "paper-flower": { by: "Patrick Alexander", lic: "CC0", url: "https://commons.wikimedia.org/wiki/File:Psilostrophe_cooperi_-_Flickr_-_aspidoscelis.jpg" },
    "desert-verbena": { by: "BLM Nevada", lic: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Gooding%27s_Verbena_(8950888906).jpg" },
    "larkspur": { by: "Stan Shebs", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Delphinium_parishii_2.jpg" },
    "indigobush": { by: "Andy Reago & Chrissy McClarren", lic: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Dalea_pulchra_(33636531890).jpg" },
    "ocotillo": { by: "U.S. Fish and Wildlife Service", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Ocotillo_in_bloom_(33213849630).jpg" },
    "creosote": { by: "Leslie Seaton", lic: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Creosote_flower_(5301405822).jpg" },
    "hedgehog": { by: "Fluff Berger", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Echinocereus_fasciculatus_1.jpeg" },
    "blue-palo-verde": { by: "Joshua Tree National Park", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Paloverde_Flower_(Parkinsonia_florida)_(26376862785).jpg" },
    "foothill-palo-verde": { by: "Stan Shebs", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Parkinsonia_microphylla_form.jpg" },
    "velvet-mesquite": { by: "Sue in az", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Velvet_mesquite_catkins.jpg" },
    "teddy-bear-cholla": { by: "Joshua Tree National Park", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Flowering_Cholla_cactus_(Cylindropuntia_bigelovii)_(49834011096).jpg" },
    "prickly-pear": { by: "AntanO", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Cactus_(Opuntia_phaeacantha)_flower.JPG" },
    "fishhook-pincushion": { by: "Steve Evans", lic: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Mammillaria_grahamii_-_Arizona_Desert_Cactus_Flower_(210234767).jpg" },
    "saguaro": { by: "National Park Service", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Don%27t_neglet_the_value_of_the_bee!_The_saguaro_cactus_bloom,_Arizona%27s_state_flower,_enjoys_only_24_hours_of_being_open_for_(9eb21aed-1dd8-b71b-0b43-9bee8463aa49).JPG" },
    "ironwood": { by: "Ken Bosma", lic: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Olneya_tesota_in_flower.jpg" },
    "desert-willow": { by: "Stan Shebs", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Chilopsis_linearis_flower_2.jpg" },
    "night-blooming-cereus": { by: "unknown, about 1920", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Close-up_of_a_specimen_of_a_night-blooming_cereus_(Cereus_greggii),_ca.1920_(CHS-5503).jpg" },
    "sotol": { by: "James St. John", lic: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Dasylirion_wheeleri_(common_sotol)_(39500079462).jpg" },
    "sacred-datura": { by: "Alex Abair", lic: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Datura_wrightii_22233017.jpg" },
    "desert-senna": { by: "Krzysztof Ziarnek", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Senna_covesii_kz03.jpg" },
    "summer-poppy": { by: "Alan Schmierer", lic: "CC0", url: "https://commons.wikimedia.org/wiki/File:ORANGE_CALTROP_(Kallstroemia_grandiflora)_(8-23-10)_sonoita_creek,_patagonia,_scc,_az_-02_(4921701004).jpg" },
    "devils-claw": { by: "JerryFriedman", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Proboscidea_parviflora_flower1.jpg" },
    "desert-zinnia": { by: "Stan Shebs", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Zinnia_acerosa_flowers.jpg" },
    "fishhook-barrel": { by: "Alex Abair", lic: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Ferocactus_wislizeni_9633216.jpg" },
    "desert-broom": { by: "Prahlad balaji", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Baccharis_sarothroides_by_Prahlad_balaji_3.jpg" },
    "staghorn-cholla": { by: "", lic: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Cylindropuntia_versicolor.jpg" },
    "soaptree-yucca": { by: "Judy Gallagher", lic: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Soaptree_Yucca_-_Yucca_elata,_White_Sands_National_Monument,_Alamogordo,_New_Mexico.jpg" },
    "palmer-agave": { by: "Krzysztof Ziarnek", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Agave_palmeri_kz04.jpg" }
  };
  const SOURCES = [
    { name: "Arizona-Sonora Desert Museum, Desert Wildflower Blooms", url: "https://www.desertmuseum.org/programs/flowering.php" },
    { name: "Saguaro National Park (National Park Service), Flowers", url: "https://www.nps.gov/sagu/learn/nature/flowers.htm" },
    { name: "Saguaro National Park, Saguaro Flower Power Project", url: "https://www.nps.gov/sagu/getinvolved/saguaro-flower-power-project.htm" },
  ];

  // ---------- dates ----------
  const pad = (n) => String(n).padStart(2, "0");
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parts(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "")); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
  function validDate(s) {
    const p = parts(s); if (!p) return false;
    const d = new Date(p.y, p.m - 1, p.d);
    return d.getFullYear() === p.y && d.getMonth() === p.m - 1 && d.getDate() === p.d;
  }
  // Written out in full so a date can't be misread: "March 14, 2027".
  function longDate(s) { const p = parts(s); return p ? MONTHS[p.m - 1] + " " + p.d + ", " + p.y : ""; }
  function shortDate(s) { const p = parts(s); return p ? MON[p.m - 1] + " " + p.d : ""; }

  // The year is cut into 36 slices: early (1st to 10th), mid (11th to 20th) and late (21st on) of each month.
  const BINS = 36;
  function binOf(s) { const p = parts(s); return p ? (p.m - 1) * 3 + (p.d <= 10 ? 0 : p.d <= 20 ? 1 : 2) : -1; }
  function binName(b) { return ["early ", "mid ", "late "][b % 3] + MONTHS[Math.floor(b / 3)]; }
  function binMonth(b) { return Math.floor(b / 3) + 1; }

  // ---------- plants ----------
  function allPlants(db) { return GUIDE.concat((db && db.plants) || []); }
  function plantById(db, id) { return allPlants(db).find((p) => p.id === id) || null; }
  function slug(name) { return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "plant"; }
  function addPlant(db, name, color) {
    name = String(name || "").trim().replace(/\s+/g, " ");
    if (!name) throw new Error("Give the plant a name.");
    const same = allPlants(db).find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (same) return same;
    let id = "my-" + slug(name), n = 2;
    while (plantById(db, id)) id = "my-" + slug(name) + "-" + n++;
    const p = { id, name, sci: "", color: COLORS[color] ? color : "yellow", kind: "Added by you", months: [], note: "", custom: true };
    db.plants.push(p);
    return p;
  }
  function searchPlants(db, q) {
    q = String(q || "").trim().toLowerCase();
    const list = allPlants(db);
    if (!q) return list;
    const words = q.split(/\s+/);
    return list.filter((p) => { const hay = (p.name + " " + p.sci + " " + p.kind).toLowerCase(); return words.every((w) => hay.includes(w)); });
  }
  // Order for the plant picker: ones you logged lately, then ones the guide expects that month, then A to Z.
  function pickerOrder(db, dateStr) {
    const month = (parts(dateStr) || {}).m, last = {};
    for (const s of db.sightings) if (!last[s.plantId] || s.date > last[s.plantId]) last[s.plantId] = s.date;
    const rank = (p) => (last[p.id] ? 0 : p.months.includes(month) ? 1 : 2);
    return allPlants(db).slice().sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? last[b.id].localeCompare(last[a.id]) : 0) || a.name.localeCompare(b.name));
  }

  // ---------- the database ----------
  // "share" is this device's part in sharing: the id and secret key it made up for itself (so only it can change
  // the plants it shared), the name shown with them, the day the rules were agreed to, people whose plants are
  // hidden here, and shared plants deleted while there was no signal (still to be taken off the shared list).
  // auto: "on" shares every find by itself, "off" leaves it to the share button on each find, "" means not asked yet.
  // autoCopy: new plants other people share are copied into Finds without asking.
  function emptyShare() { return { id: "", key: "", name: "", agreed: "", auto: "", autoCopy: false, hidden: [], gone: [], seen: null, notify: true }; }
  function emptyDB() { return { version: 1, sightings: [], plants: [], places: [], finds: [], settings: { showGuide: true }, share: emptyShare() }; }
  function cleanShare(x) {
    const s = emptyShare(); if (!x || typeof x !== "object") return s;
    if (/^[A-Za-z0-9]{16,40}$/.test(x.id) && /^[A-Za-z0-9]{20,80}$/.test(x.key)) { s.id = x.id; s.key = x.key; }
    s.name = tidy(x.name).slice(0, 30); s.agreed = validDate(x.agreed) ? x.agreed : ""; s.auto = x.auto === "on" || x.auto === "off" ? x.auto : ""; s.autoCopy = x.autoCopy === true;
    if (Array.isArray(x.hidden)) s.hidden = x.hidden.filter((o) => /^[A-Za-z0-9]{16,40}$/.test(o)).slice(0, 500);
    if (Array.isArray(x.gone)) s.gone = x.gone.filter(remoteId).slice(0, 500);
    if (Array.isArray(x.seen)) s.seen = x.seen.filter(remoteId).slice(0, 5000);
    s.notify = x.notify !== false;
    return s;
  }
  function cleanDB(x) {
    const db = emptyDB();
    if (!x || typeof x !== "object") return db;
    if (Array.isArray(x.plants)) for (const p of x.plants) if (p && p.id && p.name) db.plants.push({ id: String(p.id), name: String(p.name), sci: String(p.sci || ""), color: COLORS[p.color] ? p.color : "yellow", kind: String(p.kind || "Added by you"), months: [], note: String(p.note || ""), custom: true });
    if (Array.isArray(x.sightings)) for (const s of x.sightings) {
      if (!s || !s.id || !validDate(s.date) || !plantById(db, s.plantId)) continue;
      const lat = Number(s.lat), lon = Number(s.lon), hasPos = s.lat != null && s.lon != null && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
      db.sightings.push({ id: String(s.id), plantId: s.plantId, date: s.date, stage: STAGE_NAME[s.stage] ? s.stage : "peak", place: String(s.place || "").trim(), lat: hasPos ? lat : null, lon: hasPos ? lon : null, note: String(s.note || ""), photoId: s.photoId ? String(s.photoId) : null, sample: !!s.sample, created: Number(s.created) || 0 });
    }
    if (Array.isArray(x.places)) for (const p of x.places) if (p && p.name) db.places.push({ name: String(p.name), lat: isFinite(Number(p.lat)) && p.lat != null ? Number(p.lat) : null, lon: isFinite(Number(p.lon)) && p.lon != null ? Number(p.lon) : null });
    if (Array.isArray(x.finds)) for (const f of x.finds) { const c = cleanFind(f); if (c) db.finds.push(c); }
    if (x.settings && typeof x.settings === "object") db.settings.showGuide = x.settings.showGuide !== false;
    db.share = cleanShare(x.share);
    return db;
  }
  function newId(prefix) { return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function checkSighting(db, s) {
    if (!plantById(db, s.plantId)) return "Pick a plant.";
    if (!validDate(s.date)) return "Pick the date.";
    if (!STAGE_NAME[s.stage]) return "Pick how far along the flowers are.";
    return "";
  }
  function saveSighting(db, s) {
    const err = checkSighting(db, s); if (err) throw new Error(err);
    const rec = { id: s.id || newId("s"), plantId: s.plantId, date: s.date, stage: s.stage, place: String(s.place || "").trim(), lat: s.lat == null ? null : +s.lat, lon: s.lon == null ? null : +s.lon, note: String(s.note || "").trim(), photoId: s.photoId || null, sample: false, created: s.created || Date.now() };
    const i = db.sightings.findIndex((x) => x.id === rec.id);
    if (i >= 0) db.sightings[i] = rec; else db.sightings.push(rec);
    rememberPlace(db, rec.place, rec.lat, rec.lon);
    return rec;
  }
  function removeSighting(db, id) { const i = db.sightings.findIndex((x) => x.id === id); return i >= 0 ? db.sightings.splice(i, 1)[0] : null; }
  function sorted(list) { return list.slice().sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created); }

  // ---------- places ----------
  function miles(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180, a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lon2 - lon1) * r / 2) ** 2;
    return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function rememberPlace(db, name, lat, lon) {
    name = String(name || "").trim(); if (!name) return;
    const p = db.places.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!p) db.places.push({ name, lat: lat == null ? null : lat, lon: lon == null ? null : lon });
    else if (p.lat == null && lat != null) { p.lat = lat; p.lon = lon; }
  }
  // A place you've named before that is within half a mile of where you are standing.
  function nearestPlace(db, lat, lon, maxMiles) {
    let best = null, bestD = maxMiles == null ? 0.5 : maxMiles;
    for (const p of db.places) { if (p.lat == null) continue; const d = miles(lat, lon, p.lat, p.lon); if (d <= bestD) { best = p; bestD = d; } }
    return best;
  }
  function placeNames(db) {
    const last = {};
    for (const s of db.sightings) if (s.place && (!last[s.place] || s.date > last[s.place])) last[s.place] = s.date;
    return db.places.map((p) => p.name).sort((a, b) => (last[b] || "").localeCompare(last[a] || "") || a.localeCompare(b));
  }
  function coordText(lat, lon) { return lat == null || lon == null ? "" : Math.abs(lat).toFixed(5) + "° " + (lat >= 0 ? "N" : "S") + ", " + Math.abs(lon).toFixed(5) + "° " + (lon >= 0 ? "E" : "W"); }

  // ---------- the bloom calendar ----------
  // Runs of slices with flowers. Two runs with more than two months of nothing between them are separate
  // seasons (a plant that blooms in spring and again with the monsoon); the year is treated as a circle,
  // so a winter bloom that runs from December into January is one season.
  function seasons(flags) {
    const on = []; for (let b = 0; b < BINS; b++) if (flags[b]) on.push(b);
    if (!on.length) return [];
    const GAP = 6, runs = []; let start = on[0], prev = on[0];
    for (let i = 1; i < on.length; i++) { if (on[i] - prev - 1 > GAP) { runs.push({ from: start, to: prev }); start = on[i]; } prev = on[i]; }
    runs.push({ from: start, to: prev });
    if (runs.length > 1 && runs[0].from + BINS - runs[runs.length - 1].to - 1 <= GAP) { const lastRun = runs.pop(); runs[0] = { from: lastRun.from, to: runs[0].to }; }
    else if (runs.length === 1 && on.length > 1) {
      // One run so far, but the biggest empty stretch may be in the middle of it (sightings in December and
      // January only): start the season after the biggest gap.
      let big = on[0] + BINS - on[on.length - 1] - 1, at = 0;
      for (let i = 1; i < on.length; i++) { const g = on[i] - on[i - 1] - 1; if (g > big) { big = g; at = i; } }
      if (at > 0) runs[0] = { from: on[at], to: on[at - 1] };
    }
    return runs;
  }
  function seasonText(runs) {
    if (!runs.length) return "";
    const one = (r) => (r.from === r.to ? binName(r.from) : binName(r.from) + " to " + binName(r.to));
    return runs.map(one).join(", and again ");
  }
  function inSeason(runs, bin, pad) {
    pad = pad || 0;
    return runs.some((r) => { const len = ((r.to - r.from + BINS) % BINS) + 1 + 2 * pad, off = (bin - r.from + pad + BINS * 2) % BINS; return off < len || len >= BINS; });
  }
  function guideFlags(plant) { const f = new Array(BINS).fill(false); for (const m of plant.months || []) for (let k = 0; k < 3; k++) f[(m - 1) * 3 + k] = true; return f; }
  function guideText(plant) {
    const ms = (plant.months || []).slice().sort((a, b) => a - b); if (!ms.length) return "";
    if (ms.length === 12) return "all year";
    const runs = []; let a = ms[0], p = ms[0];
    for (let i = 1; i < ms.length; i++) { if (ms[i] !== p + 1) { runs.push([a, p]); a = ms[i]; } p = ms[i]; }
    runs.push([a, p]);
    if (runs.length > 1 && runs[0][0] === 1 && runs[runs.length - 1][1] === 12) { const l = runs.pop(); runs[0] = [l[0], runs[0][1]]; }
    return runs.map((r) => (r[0] === r[1] ? MONTHS[r[0] - 1] : MONTHS[r[0] - 1] + " to " + MONTHS[r[1] - 1])).join(", and ");
  }

  // "early March", or "mid to late March", or "late February to early March", for a run of thirds of a month.
  function binSpan(a, b) {
    a = (a + BINS) % BINS; b = (b + BINS) % BINS;
    if (a === b) return binName(a);
    const ma = Math.floor(a / 3), mb = Math.floor(b / 3), part = ["early", "mid", "late"];
    if (ma === mb) return a % 3 === 0 && b % 3 === 2 ? MONTHS[ma] : part[a % 3] + " to " + part[b % 3] + " " + MONTHS[ma];
    return binName(a) + " to " + binName(b);
  }
  const within = (bin, a, b) => ((bin - a + BINS) % BINS) <= ((b - a + BINS) % BINS);
  // What to expect from a starter plant in a typical year: when buds, first flowers, the peak and the fading
  // usually come, what stage that makes it today, and where the timing comes from. Only the saguaro's weeks are
  // stated by the park; the rest is worked out from the plant's usual months, and the page says so.
  function outlook(plant, todayBin) {
    const ms = (plant.months || []).slice().sort((x, y) => x - y); if (!ms.length) return null;
    const runs = []; let a = ms[0], p = ms[0];
    for (let i = 1; i < ms.length; i++) { if (ms[i] !== p + 1) { runs.push([a, p]); a = ms[i]; } p = ms[i]; }
    runs.push([a, p]);
    const season = Object.keys(NPS_LIST).find((k) => NPS_LIST[k].includes(plant.id)) || "", nps = season ? NPS_SEASONS[season] : null, t = TIMING[plant.id] || {};
    const main = runs[0], long = main[1] - main[0] >= 4;
    const first = t.first != null ? t.first : (main[0] - 1) * 3, last = t.last != null ? t.last : (main[1] - 1) * 3 + 2, len = last - first + 1;
    let peak = t.peak || null, peakFrom = t.peak ? (t.stated ? "park" : "note") : "";
    if (!peak && !long && nps && nps.peak && nps.peak[0] >= first && nps.peak[1] <= last) { peak = nps.peak; peakFrom = "season"; }
    if (!peak && !long) { peak = len <= 3 ? [first + (len > 1 ? 1 : 0), last - (len > 2 ? 1 : 0)] : [first + Math.floor(len / 3), last - Math.floor(len / 3)]; peakFrom = "worked"; }
    const rows = [{ stage: "buds", label: "Buds", from: first - 2, to: first - 1 }, { stage: "first", label: "First flowers", from: first, to: t.firstTo != null ? t.firstTo : first }];
    if (peak) rows.push({ stage: "peak", label: "Peak", from: peak[0], to: peak[1] });
    rows.push({ stage: "fading", label: "Fading", from: Math.max(last - (len > 3 ? 1 : 0), peak ? peak[1] : first), to: last });
    for (const r of rows) r.text = binSpan(r.from, r.to);
    if (!peak) rows.splice(2, 0, { stage: "peak", label: "Peak", text: "no single peak; it comes and goes with rain" });
    const again = runs.slice(1).map((r) => (r[0] === r[1] ? MONTHS[r[0] - 1] : MONTHS[r[0] - 1] + " to " + MONTHS[r[1] - 1]));
    let now = null;
    if (todayBin != null && todayBin >= 0) {
      if (within(todayBin, first - 2, first - 1)) now = { stage: "buds", text: "Look for buds now." };
      else if (peak && within(todayBin, peak[0], peak[1])) now = { stage: "peak", text: "Usually at its peak now." };
      else if (within(todayBin, first, last)) {
        if (!peak) now = { stage: "peak", text: "Can be in flower now, mostly after rain." };
        else if (within(todayBin, first, peak[0] - 1) && todayBin !== peak[0]) now = { stage: "first", text: "The first flowers usually open about now." };
        else now = { stage: "fading", text: "Usually fading now, with the last flowers still out." };
      } else if (runs.slice(1).some((r) => within(todayBin, (r[0] - 1) * 3, (r[1] - 1) * 3 + 2))) now = { stage: "peak", text: "Often flowers again about now." };
      else now = { stage: "", text: "Not usually in flower now. Buds usually start in " + binSpan(first - 2, first - 1) + "." };
    }
    const basis = [];
    if (nps) basis.push("Saguaro National Park lists it in its " + nps.name + (peakFrom === "season" ? " and says " + nps.says : "") + ".");
    if (peakFrom === "park") basis.push("The first flowers and the peak are the park's own weeks, from its Saguaro Flower Power Project.");
    basis.push((peakFrom === "park" ? "The buds and fading" : peakFrom === "worked" || !peak ? "The weeks shown" : "The other weeks") + " are worked out from the plant's usual months, so treat them as a guide. Rain and temperature move every year's bloom.");
    return { rows, now, again, season, basis: basis.join(" ") };
  }

  // Everything the calendar shows for one plant.
  function plantCalendar(db, plantId) {
    const plant = plantById(db, plantId), list = db.sightings.filter((s) => s.plantId === plantId);
    const count = new Array(BINS).fill(0), yearSets = Array.from({ length: BINS }, () => new Set()), peak = new Array(BINS).fill(false), bud = new Array(BINS).fill(false);
    const years = {};
    for (const s of list) {
      const b = binOf(s.date), y = parts(s.date).y;
      const yr = years[y] || (years[y] = { year: y, count: 0, first: null, last: null, peak: null, buds: null });
      yr.count++;
      if (s.stage === "bud") { bud[b] = true; if (!yr.buds || s.date < yr.buds) yr.buds = s.date; continue; }
      count[b]++; yearSets[b].add(y);
      if (s.stage === "peak") { peak[b] = true; if (!yr.peak || s.date < yr.peak) yr.peak = s.date; }
      if (!yr.first || s.date < yr.first) yr.first = s.date;
      if (!yr.last || s.date > yr.last) yr.last = s.date;
    }
    const yearsSeen = yearSets.map((s) => s.size), flags = count.map((n) => n > 0), runs = seasons(flags);
    const blooms = list.filter((s) => s.stage !== "bud").length;
    return {
      plant, total: list.length, blooms, count, yearsSeen, peak, bud, runs,
      text: seasonText(runs), peakText: seasonText(seasons(peak)),
      years: Object.values(years).sort((a, b) => b.year - a.year),
      seasonsLogged: Object.values(years).filter((y) => y.first).length,
      maxYears: Math.max(0, ...yearsSeen),
      guide: guideFlags(plant), guideText: guideText(plant),
    };
  }
  // Plants you have logged, in the order their season starts, then (optionally) guide plants not logged yet.
  function calendarRows(db, withGuide) {
    const ids = [...new Set(db.sightings.map((s) => s.plantId))];
    const firstBin = (flags) => { const runs = seasons(flags); return runs.length ? Math.min(...runs.map((r) => r.from)) : 99; };
    const mine = ids.map((id) => plantCalendar(db, id)).sort((a, b) => firstBin(a.blooms ? a.count.map((n) => n > 0) : a.bud) - firstBin(b.blooms ? b.count.map((n) => n > 0) : b.bud) || a.plant.name.localeCompare(b.plant.name));
    const rest = withGuide ? GUIDE.filter((p) => !ids.includes(p.id)).map((p) => plantCalendar(db, p.id)).sort((a, b) => firstBin(a.guide) - firstBin(b.guide) || a.plant.name.localeCompare(b.plant.name)) : [];
    return { mine, rest };
  }
  // What to look for today: first from your own log (within about ten days either side of when you've seen
  // it before), then from the guide for plants you haven't logged.
  function lookNow(db, today) {
    const bin = binOf(today), month = parts(today).m, year = parts(today).y, mine = [], guide = [];
    const logged = new Set(db.sightings.map((s) => s.plantId));
    for (const id of logged) {
      const c = plantCalendar(db, id);
      if (c.blooms && inSeason(c.runs, bin, 1)) mine.push({ plant: c.plant, text: c.text, seenThisYear: c.years.some((y) => y.year === year && y.first), seasons: c.seasonsLogged });
    }
    for (const p of GUIDE) if (!logged.has(p.id) && p.months.includes(month)) guide.push({ plant: p, text: guideText(p) });
    mine.sort((a, b) => Number(a.seenThisYear) - Number(b.seenThisYear) || a.plant.name.localeCompare(b.plant.name));
    return { mine, guide };
  }

  // ---------- finds: single plants worth going back to (a crested saguaro, a huge ironwood) ----------
  // Each find has a category you type yourself, a name of its own, the spot, photos and notes, and a diary
  // of later visits (a dated note and one photo each).
  const tidy = (v) => String(v == null ? "" : v).trim().replace(/\s+/g, " ");
  const safeId = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,70}$/.test(v);
  // The name of something on the sharing service: two or three safe names joined by dots.
  const remoteId = (v) => typeof v === "string" && v.length <= 220 && /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+){1,2}$/.test(v);
  function position(o) {
    const lat = Number(o.lat), lon = Number(o.lon), ok = o.lat != null && o.lon != null && o.lat !== "" && o.lon !== "" && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    const acc = Number(o.acc);
    return { lat: ok ? lat : null, lon: ok ? lon : null, acc: ok && o.acc != null && isFinite(acc) && acc > 0 ? acc : null };
  }
  function cleanFind(f) {
    if (!f || !f.id || !tidy(f.category)) return null;
    const pos = position(f), visits = [];
    if (Array.isArray(f.visits)) for (const v of f.visits) if (v && v.id && validDate(v.date)) visits.push({ id: String(v.id), date: v.date, note: String(v.note || ""), photoId: safeId(v.photoId) ? v.photoId : null });
    return { id: String(f.id), category: tidy(f.category), name: tidy(f.name), date: validDate(f.date) ? f.date : "", foundBy: tidy(f.foundBy).slice(0, 40), place: tidy(f.place), lat: pos.lat, lon: pos.lon, acc: pos.acc,
      note: String(f.note || ""), photoIds: Array.isArray(f.photoIds) ? f.photoIds.filter(safeId) : [], visits, created: Number(f.created) || 0,
      // shared: on the list everyone sees since that day; "sent" is false while a change has not reached it yet.
      // from: the shared plant this one was copied from, so it is not copied twice.
      shared: f.shared && validDate(f.shared.at) ? { at: f.shared.at, sent: f.shared.sent === true } : null, from: remoteId(f.from) ? f.from : "",
      // For a copy: when the shared plant had last been changed at the time it was copied or brought up to date, the
      // note as it was copied (to tell whether the user has since written their own), and which photo here came from
      // which shared photo. Copies made before version 1.7 have none of these.
      fromUpdated: Number(f.fromUpdated) || 0, fromNote: typeof f.fromNote === "string" ? f.fromNote : null, fromPhotos: cleanPhotoMap(f.fromPhotos),
      // held: kept off the shared list on purpose (you tapped Stop sharing, or it came from someone's QR code), so it is not shared by itself.
      held: f.held === true, monitor: cleanMonitor(f.monitor),
      // moveDue: a copy whose pin you moved, and the new spot has not reached the shared list yet.
      // movedSeen: the time of the last move of the shared plant's spot that this find has taken in.
      moveDue: f.moveDue === true && !!remoteId(f.from), movedSeen: Number(f.movedSeen) || 0 };
  }
  function cleanPhotoMap(m) {
    if (!m || typeof m !== "object" || Array.isArray(m)) return null;
    const out = {}; for (const k of Object.keys(m).slice(0, 40)) if (remoteId(k) && safeId(m[k])) out[k] = m[k];
    return out;
  }
  // The categories in use, A to Z, with how many finds each holds. "crested saguaros" and "Crested Saguaros" are the same category.
  function categories(db) {
    const map = {};
    for (const f of db.finds) { const k = f.category.toLowerCase(); (map[k] || (map[k] = { name: f.category, count: 0 })).count++; }
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
  }
  // "Monitor this plant": a reminder to go and look at it again every so often. every + unit is the time between
  // looks; since is the day the count started (the day it was switched on, or "I checked it today"). A visit logged
  // after that restarts the count from the visit's date. Kept on the device; it is not sent when a plant is shared.
  const MONITOR_UNITS = ["days", "weeks", "months"];
  // What the Monitor card starts with (the owner asked for 6 months, December 2026).
  const MONITOR_DEFAULT = { every: 6, unit: "months" };
  function cleanMonitor(m) {
    if (!m || typeof m !== "object") return null;
    const every = Math.round(Number(m.every));
    return { on: m.on === true, every: every >= 1 && every <= 999 ? every : MONITOR_DEFAULT.every, unit: MONITOR_UNITS.includes(m.unit) ? m.unit : MONITOR_DEFAULT.unit, since: validDate(m.since) ? m.since : "" };
  }
  function addInterval(date, every, unit) {
    const p = parts(date); if (!p) return "";
    if (unit === "months") { const last = new Date(p.y, p.m - 1 + every + 1, 0).getDate(); return ymd(new Date(p.y, p.m - 1 + every, Math.min(p.d, last))); }
    return ymd(new Date(p.y, p.m - 1, p.d + every * (unit === "weeks" ? 7 : 1)));
  }
  // The day a monitored plant is next due a look ("" if it is not monitored).
  function monitorDue(f) {
    const m = f.monitor; if (!m || !m.on || !m.since) return "";
    let from = m.since; for (const v of f.visits) if (v.date > from) from = v.date;
    return addInterval(from, m.every, m.unit);
  }
  function monitorText(m) { return m.every + " " + (m.every === 1 ? m.unit.slice(0, -1) : m.unit); }
  // The reminders the device should hold: one per monitored plant due today or later, soonest first. Today's must stay
  // in the set: the set replaces what the device holds, so leaving it out would cancel a reminder that has not gone off yet.
  // iPhones keep at most 64 waiting notifications, so only the soonest 60 are asked for.
  function monitorReminders(db, todayStr) {
    return db.finds.map((f) => ({ id: f.id, due: monitorDue(f), title: "Time to check on " + findTitle(f), body: (f.place ? f.place + ". " : "") + "You asked to look at this plant every " + (f.monitor ? monitorText(f.monitor) : "") + "." }))
      .filter((x) => x.due && x.due >= todayStr).sort((a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id)).slice(0, 60);
  }
  // The people named under "Found by", each with how many plants. Kept on the device: it is not sent when a plant is shared.
  function finders(db) {
    const map = {};
    for (const f of db.finds) if (f.foundBy) { const k = f.foundBy.toLowerCase(); (map[k] || (map[k] = { name: f.foundBy, count: 0 })).count++; }
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
  }
  function checkFind(f) {
    if (!tidy(f.category)) return "Give it a category, such as Crested saguaros.";
    if (f.date && !validDate(f.date)) return "Pick the date you found it.";
    return "";
  }
  function saveFind(db, f) {
    const err = checkFind(f); if (err) throw new Error(err);
    let category = tidy(f.category);
    const same = db.finds.find((x) => x.id !== f.id && x.category.toLowerCase() === category.toLowerCase());
    if (same) category = same.category;
    let foundBy = tidy(f.foundBy);   // one spelling per person, like categories
    const sameBy = foundBy && db.finds.find((x) => x.id !== f.id && x.foundBy && x.foundBy.toLowerCase() === foundBy.toLowerCase());
    if (sameBy) foundBy = sameBy.foundBy;
    const rec = cleanFind(Object.assign({}, f, { id: f.id || newId("f"), category, foundBy, note: String(f.note || "").trim(), created: f.created || Date.now() }));
    if (rec.shared && !f.keepSent) rec.shared.sent = false;   // an edit has to be sent again
    const i = db.finds.findIndex((x) => x.id === rec.id);
    if (i >= 0) db.finds[i] = rec; else db.finds.push(rec);
    rememberPlace(db, rec.place, rec.lat, rec.lon);
    return rec;
  }
  function removeFind(db, id) { const i = db.finds.findIndex((x) => x.id === id); return i >= 0 ? db.finds.splice(i, 1)[0] : null; }
  function findTitle(f) { return f.name || f.category; }
  // Every photo that belongs to a find: its own, then one per visit.
  function findPhotoIds(f) { return f.photoIds.concat(f.visits.filter((v) => v.photoId).map((v) => v.photoId)); }
  function saveVisit(db, findId, v) {
    const f = db.finds.find((x) => x.id === findId); if (!f) throw new Error("That find is gone.");
    if (!validDate(v.date)) throw new Error("Pick the date of the visit.");
    const note = String(v.note || "").trim(), photoId = safeId(v.photoId) ? v.photoId : null;
    if (!note && !photoId) throw new Error("Add a note or a photo for this visit.");
    const rec = { id: v.id || newId("v"), date: v.date, note, photoId };
    const i = f.visits.findIndex((x) => x.id === rec.id);
    if (i >= 0) f.visits[i] = rec; else f.visits.push(rec);
    if (f.shared) f.shared.sent = false;
    return rec;
  }
  function removeVisit(db, findId, visitId) {
    const f = db.finds.find((x) => x.id === findId); if (!f) return null;
    const i = f.visits.findIndex((x) => x.id === visitId); if (i < 0) return null;
    if (f.shared) f.shared.sent = false;
    return f.visits.splice(i, 1)[0];
  }
  function sortedVisits(f) { return f.visits.slice().sort((a, b) => b.date.localeCompare(a.date)); }

  // Which way to walk: the compass direction from where you stand to the plant.
  function bearing(lat1, lon1, lat2, lon2) {
    const r = Math.PI / 180, dl = (lon2 - lon1) * r;
    const y = Math.sin(dl) * Math.cos(lat2 * r), x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos(dl);
    return (Math.atan2(y, x) / r + 360) % 360;
  }
  const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  function compass(deg) { return COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]; }
  // Feet when it is close, miles when it is not.
  function distanceText(mi) {
    const feet = mi * 5280;
    if (feet < 1000) return Math.max(10, Math.round(feet / 10) * 10) + " feet";
    if (mi < 10) return mi.toFixed(1) + " miles";
    return Math.round(mi) + " miles";
  }
  // "0.4 miles to the north-east", or "right here" within the phone's usual error.
  function awayText(fromLat, fromLon, lat, lon) {
    const mi = miles(fromLat, fromLon, lat, lon);
    if (mi * 5280 < 30) return "right here, within about 30 feet";
    return distanceText(mi) + " to the " + compass(bearing(fromLat, fromLon, lat, lon));
  }
  // The finds in one category (or all of them). With a position, nearest first and finds with no saved spot last;
  // without one, by category, then name.
  function listFinds(db, category, here, foundBy) {
    const key = tidy(category).toLowerCase(), by = tidy(foundBy).toLowerCase();
    const list = db.finds.filter((f) => (!key || f.category.toLowerCase() === key) && (!by || (f.foundBy || "").toLowerCase() === by)).map((f) => ({ find: f, miles: here && f.lat != null ? miles(here.lat, here.lon, f.lat, f.lon) : null }));
    if (here) list.sort((a, b) => (a.miles == null) - (b.miles == null) || a.miles - b.miles || findTitle(a.find).localeCompare(findTitle(b.find)));
    else list.sort((a, b) => a.find.category.localeCompare(b.find.category) || findTitle(a.find).localeCompare(findTitle(b.find)) || a.find.created - b.find.created);
    return list;
  }

  // ---------- sharing finds by QR code ----------
  // The plants ride inside a web link: everything after the # is the list itself, squeezed into letters and digits.
  // A browser never sends that part to the web server, so the locations go only from one phone's screen to the
  // other phone's camera. Photos and visits are left out; a code is kept to about 1,800 characters so it stays easy to scan.
  const SHARE_URL = "https://sonorablooms.pages.dev/", SHARE_MAX = 1800, SHARE_MOST = 40;
  function toB64u(str) { let bin = ""; for (const b of new TextEncoder().encode(str)) bin += String.fromCharCode(b); return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function fromB64u(s) { const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/")), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
  const clip = (s, n) => (s.length > n ? s.slice(0, Math.max(0, n - 1)).trimEnd() + (n > 0 ? "…" : "") : s);
  function packFinds(list, noteMax) {
    const cats = [], rows = [];
    for (const f of list) {
      let ci = cats.findIndex((c) => c.toLowerCase() === f.category.toLowerCase()); if (ci < 0) ci = cats.push(f.category) - 1;
      const row = [ci, f.name, Number(f.lat.toFixed(5)), Number(f.lon.toFixed(5)), noteMax ? clip(tidy(f.note), noteMax) : "", f.place];
      while (row.length > 4 && row[row.length - 1] === "") row.pop();
      rows.push(row);
    }
    return toB64u(JSON.stringify({ v: 1, c: cats, f: rows }));
  }
  // The link for a code holding these finds. Finds with no saved spot are left out. Notes go in whole if they fit,
  // then shortened, then not at all; if the list still does not fit, url is null.
  function shareLink(list, max) {
    const withSpot = list.filter((f) => f.lat != null).slice(0, SHARE_MOST);
    if (!withSpot.length) return { url: null, count: 0, notes: "full" };
    const hasNotes = withSpot.some((f) => tidy(f.note));
    for (const [noteMax, notes] of [[300, "full"], [150, "short"], [90, "short"], [60, "short"], [40, "short"], [0, "none"]]) {
      const url = SHARE_URL + "#f=" + packFinds(withSpot, noteMax);
      const state = !hasNotes || (noteMax === 300 && withSpot.every((f) => tidy(f.note).length <= 300)) ? "full" : notes;
      if (url.length <= (max || SHARE_MAX)) return { url, count: withSpot.length, notes: state };
    }
    return { url: null, count: withSpot.length, notes: "none" };
  }
  // Reads the list back out of a link (or just its # part). Anything odd is dropped: this text comes from a
  // stranger's code, so it is checked the same way as a file being loaded.
  function readShare(hash) {
    const m = /(?:^|[#&])f=([A-Za-z0-9_-]+)/.exec(String(hash || "")); if (!m) return null;
    let data; try { data = JSON.parse(fromB64u(m[1])); } catch (e) { return null; }
    if (!data || !Array.isArray(data.c) || !Array.isArray(data.f)) return null;
    const out = [];
    for (const r of data.f.slice(0, SHARE_MOST)) {
      if (!Array.isArray(r)) continue;
      const pos = position({ lat: r[2], lon: r[3] }), category = tidy(data.c[r[0]]).slice(0, 60);
      if (pos.lat == null || !category) continue;
      out.push({ category, name: tidy(r[1]).slice(0, 80), lat: pos.lat, lon: pos.lon, note: tidy(r[4]).slice(0, 300), place: tidy(r[5]).slice(0, 80) });
    }
    return out.length ? out : null;
  }
  // Adds shared plants to the Finds. One already here (same category and name, within about 30 feet) is skipped.
  function importFinds(db, list) {
    let added = 0, skipped = 0;
    for (const x of list) {
      const dup = db.finds.some((f) => f.lat != null && f.category.toLowerCase() === x.category.toLowerCase() && f.name.toLowerCase() === x.name.toLowerCase() && miles(f.lat, f.lon, x.lat, x.lon) * 5280 < 30);
      if (dup) { skipped++; continue; }
      saveFind(db, { category: x.category, name: x.name, date: "", place: "", lat: x.lat, lon: x.lon, note: x.place && x.note ? x.note + " (" + x.place + ")" : x.note || x.place, photoIds: [], visits: [], held: true });
      added++;
    }
    return { added, skipped };
  }
  // ---------- sharing through the sharing service (plants with photos) ----------
  // The service is a small program beside the web pages (_worker.js). It holds only what someone chose to share:
  // the list every app user can see, and links with photos that work for 30 days for people with no app.
  const API = SHARE_URL + "api";
  const photoLink = (id) => API + "/photos/" + id;
  // What is sent for one plant: no ids of this device except the photo names.
  function shareBody(f) {
    return { category: f.category, name: f.name, date: f.date, place: f.place, lat: f.lat, lon: f.lon, acc: f.acc, note: f.note, photoIds: f.photoIds.slice(),
      visits: sortedVisits(f).reverse().map((v) => ({ date: v.date, note: v.note, photoId: v.photoId })) };
  }
  // A plant that came from the service. It was typed by a stranger, so it is checked like a file being loaded.
  function cleanRemote(x) {
    if (!x || !remoteId(x.id) || !tidy(x.category)) return null;
    const pos = position(x), visits = [];
    if (Array.isArray(x.visits)) for (const v of x.visits.slice(0, 40)) if (v && validDate(v.date)) visits.push({ date: v.date, note: String(v.note || "").slice(0, 800), photoId: remoteId(v.photoId) ? v.photoId : null });
    return { id: x.id, owner: /^[A-Za-z0-9]{16,40}$/.test(x.owner) ? x.owner : "", by: tidy(x.by).slice(0, 30), updated: Number(x.updated) || 0, movedAt: Number(x.movedAt) || 0,
      category: tidy(x.category).slice(0, 60), name: tidy(x.name).slice(0, 80), date: validDate(x.date) ? x.date : "", place: tidy(x.place).slice(0, 80),
      lat: pos.lat, lon: pos.lon, acc: pos.acc, note: String(x.note || "").slice(0, 1500), photoIds: Array.isArray(x.photoIds) ? x.photoIds.filter(remoteId).slice(0, 12) : [], visits };
  }
  function cleanRemoteList(list) { return Array.isArray(list) ? list.map(cleanRemote).filter(Boolean) : []; }
  // The shared list as shown: people you have hidden are left out; nearest first when you have said where you are.
  function listRemote(list, category, here, hidden) {
    const key = tidy(category).toLowerCase(), out = list.filter((f) => !(hidden || []).includes(f.owner) && (!key || f.category.toLowerCase() === key))
      .map((f) => ({ find: f, miles: here && f.lat != null ? miles(here.lat, here.lon, f.lat, f.lon) : null }));
    if (here) out.sort((a, b) => (a.miles == null) - (b.miles == null) || a.miles - b.miles || findTitle(a.find).localeCompare(findTitle(b.find)));
    else out.sort((a, b) => a.find.category.localeCompare(b.find.category) || findTitle(a.find).localeCompare(findTitle(b.find)) || b.find.updated - a.find.updated);
    return out;
  }
  function remoteCategories(list, hidden) { return categories({ finds: list.filter((f) => !(hidden || []).includes(f.owner)) }); }
  // The note a copy starts with: the sharer's note and who it came from.
  function copiedNote(x) { return (x.note + (x.by ? (x.note ? "\n" : "") + "Shared by " + x.by + "." : "")).trim(); }
  // Copies of shared plants that the person who shared them has changed since. A copy made by version 1.7 or later
  // knows when the shared plant had last been changed, so any difference that shows counts; an older copy does not,
  // so only a moved spot (30 feet or more) counts. Plants from someone the user hid are left out.
  function changedCopies(db, list) {
    const out = [];
    for (const f of list) {
      if (db.share.hidden.includes(f.owner)) continue;
      const m = db.finds.find((x) => x.from === f.id); if (!m) continue;
      const feet = f.lat != null && m.lat != null ? miles(m.lat, m.lon, f.lat, f.lon) * 5280 : null;
      const moved = f.lat != null && (m.lat == null || feet >= 30);
      let changed = moved;
      if (m.fromUpdated) {
        if (f.updated <= m.fromUpdated) continue;
        const ownNote = m.fromNote == null || m.note !== m.fromNote;
        const photos = m.fromPhotos && (f.photoIds.some((p) => !m.fromPhotos[p]) || Object.keys(m.fromPhotos).some((p) => !f.photoIds.includes(p)));
        changed = moved || f.name !== m.name || f.category.toLowerCase() !== m.category.toLowerCase() || f.place !== m.place || (f.date && f.date !== m.date) || (!ownNote && copiedNote(f) !== m.note) || !!photos;
      }
      if (changed) out.push({ copy: m, remote: f, moved, miles: moved && feet != null ? feet / 5280 : null });
    }
    return out;
  }
  // Anyone can move a shared plant's pin, and the new spot follows the plant to every device that has it: the copies
  // people made, and the plant on the device that shared it. Run on each list fetched; gives back the finds it moved.
  // Left alone: a copy whose own move is still waiting to be sent, and a plant of yours with changes not sent yet.
  // Whose plant is it? By the person's name, not the device: a plant is mine when its "Found by" is the name I gave
  // under More. A plant with no name on it is mine if it was entered here, and not if it was copied from the shared
  // list. With no name given there is nothing to go by, so the plants entered on this device are mine.
  // A photo's spot this close to a plant already kept here may well be the same plant, so the user is asked.
  const NEAR_FEET = 50;
  // Shown under About: what this version added, briefly. Rewrite it when VERSION changes.
  const WHATS_NEW = [
    "Monitor this plant: tick it on any find, choose how often to look again, and get a reminder that opens the plant. A button sends a test reminder.",
    "My finds lists the plants found by you, by the name under More, on every device you use. Plants from other people that are kept here are under Other people's.",
    "The Finds switch shows what is stored on this device and what is on the internet.",
    "A shared plant you already have opens your own copy, with its visits and reminders.",
    "A photo taken very close to a plant you already have asks whether it is the same plant, and can add the photo to it.",
    "Monitor starts at every 6 months; change it for any plant.",
    "Choose photos picks several photos at once when you log a plant.",
  ];
  // The nearest plant on the device within NEAR_FEET of a spot (leaving out any the user said it is not), or null.
  function nearFind(db, lat, lon, notIds) {
    if (lat == null || lon == null) return null;
    let best = null;
    for (const f of db.finds) {
      if (f.lat == null || (notIds || []).includes(f.id)) continue;
      const feet = miles(lat, lon, f.lat, f.lon) * 5280;
      if (feet <= NEAR_FEET && (!best || feet < best.feet)) best = { find: f, feet };
    }
    return best;
  }
  // The plant kept on this device for one on the shared list: a copy of it, or the user's own plant that was shared. Or null.
  function localOf(db, x) {
    return db.finds.find((f) => f.from === x.id) || (db.share.id && x.owner === db.share.id ? db.finds.find((f) => db.share.id + "." + f.id === x.id) : null) || null;
  }
  function isMine(db, f) {
    const me = tidy(db.share && db.share.name).toLowerCase();
    if (!me || !f.foundBy) return !f.from;
    return f.foundBy.toLowerCase() === me;
  }
  // Copies made before version 1.10 did not keep who shared them: fills in "Found by" from the shared list. Returns how many.
  function nameCopies(db, list) {
    let n = 0;
    for (const x of list) { if (!x.by) continue; for (const f of db.finds) if (f.from === x.id && !f.foundBy) { f.foundBy = tidy(x.by).slice(0, 40); n++; } }
    return n;
  }
  function applyMoves(db, list) {
    const out = [];
    for (const f of list) {
      if (!f.movedAt || f.lat == null) continue;
      const mine = db.share.id && f.owner === db.share.id ? db.finds.find((x) => x.shared && x.shared.sent && db.share.id + "." + x.id === f.id) : null;
      for (const m of db.finds.filter((x) => x.from === f.id && !x.moveDue).concat(mine ? [mine] : [])) {
        if (f.movedAt <= (m.movedSeen || 0)) continue;
        m.movedSeen = f.movedAt;
        if (m.lat === f.lat && m.lon === f.lon) continue;
        m.lat = f.lat; m.lon = f.lon; m.acc = f.acc; out.push(m);
      }
    }
    return out;
  }
  // The shared photos a copy does not have yet (only known for copies that remember which photo came from which).
  function photosToFetch(copy, remote) { return copy.fromPhotos ? remote.photoIds.filter((p) => !copy.fromPhotos[p]) : []; }
  // Brings a copy up to date with the shared plant: spot, name, category, place, date and the sharer's photos. The
  // user's own visits and added photos stay, and so does the note if they have written their own. photoMap gives
  // the name each newly fetched photo was saved under. Gives back the photos to delete from the device.
  function updateCopy(db, copy, remote, photoMap) {
    photoMap = photoMap || {};
    const next = Object.assign({}, copy, { category: remote.category, name: remote.name, place: remote.place, date: remote.date || copy.date, fromUpdated: remote.updated, keepSent: true });
    if (remote.lat != null) { next.lat = remote.lat; next.lon = remote.lon; next.acc = remote.acc; }
    if (copy.fromNote != null && copy.note === copy.fromNote) { next.note = copiedNote(remote); next.fromNote = next.note; }
    const dropped = [];
    if (copy.fromPhotos) {
      const map = {}; let ids = copy.photoIds.slice();
      for (const p of Object.keys(copy.fromPhotos)) {
        if (remote.photoIds.includes(p)) map[p] = copy.fromPhotos[p];
        else if (ids.includes(copy.fromPhotos[p])) { ids = ids.filter((id) => id !== copy.fromPhotos[p]); dropped.push(copy.fromPhotos[p]); }
      }
      for (const p of remote.photoIds) if (!map[p] && photoMap[p]) { map[p] = photoMap[p]; ids.push(photoMap[p]); }
      next.photoIds = ids; next.fromPhotos = map;
    }
    return { find: saveFind(db, next), dropped };
  }
  // "Not now": the copy is left as it is and not asked about again until the shared plant changes once more.
  function skipUpdate(copy, remote) { copy.fromUpdated = remote.updated || 1; }
  // Copies a shared plant into your own Finds. photoMap gives the name each of its photos was saved under here.
  // Returns null if you already have it (copied before, or the same category and name within about 30 feet).
  function keepRemote(db, x, photoMap) {
    photoMap = photoMap || {};
    const dup = db.finds.some((f) => f.from === x.id || (x.lat != null && f.lat != null && f.category.toLowerCase() === x.category.toLowerCase() && f.name.toLowerCase() === x.name.toLowerCase() && miles(f.lat, f.lon, x.lat, x.lon) * 5280 < 30));
    if (dup) return null;
    const fromPhotos = {}; for (const p of x.photoIds) if (photoMap[p]) fromPhotos[p] = photoMap[p];
    const rec = saveFind(db, { category: x.category, name: x.name, date: x.date, foundBy: x.by, place: x.place, lat: x.lat, lon: x.lon, acc: x.acc, note: copiedNote(x),
      photoIds: x.photoIds.map((p) => photoMap[p]).filter(Boolean), visits: [], from: x.id, fromUpdated: x.updated, fromNote: copiedNote(x), fromPhotos });
    for (const v of x.visits) { const photoId = v.photoId && photoMap[v.photoId] ? photoMap[v.photoId] : null; if (v.note.trim() || photoId) saveVisit(db, rec.id, { date: v.date, note: v.note, photoId }); }
    return rec;
  }
  // The shared list is kept on the device after each fetch so it can be read with no signal, with the small
  // picture shown beside each plant. cacheName is the name that small picture is saved under here.
  function cacheName(photoId) { const n = "rc_" + String(photoId).replace(/\./g, "_") + "_t"; return remoteId(photoId) && n.length < 80 ? n : null; }
  function cleanCache(x) {
    if (!x || typeof x !== "object" || !Array.isArray(x.finds)) return null;
    return { at: Number(x.at) || 0, finds: cleanRemoteList(x.finds), thumbs: Array.isArray(x.thumbs) ? x.thumbs.filter((t) => safeId(t) || (typeof t === "string" && /^rc_[A-Za-z0-9_-]{1,76}$/.test(t))) : [] };
  }
  // The shared plants in a list that could still be copied: not your own, and not already in your Finds.
  // With "share every find" on, the finds that should go on the shared list by themselves: your own plants that have a
  // spot. Not ones copied from the shared list or a QR code (they are someone else's), and not ones you took back.
  function autoShareable(db) {
    if (db.share.auto !== "on" || !db.share.agreed) return [];
    return db.finds.filter((f) => !f.shared && !f.held && !f.from && f.lat != null);
  }
  // Marks those as shared and waiting to be sent. Gives back how many.
  function markAuto(db, day) { const list = autoShareable(db); for (const f of list) f.shared = { at: day, sent: false }; return list.length; }
  function copyable(db, list) { return list.filter((f) => !(f.owner && f.owner === db.share.id) && !db.finds.some((m) => m.from === f.id)); }
  // New shared plants to tell the user about: on the list now, not there the last time the user was told, and
  // still worth copying (not their own, not already copied, not from someone they hid). "seen" is the list as
  // it stood then; until a first list has been noted there is nothing to compare with, so nothing counts as new.
  function newShared(db, list) {
    const seen = db.share.seen; if (!Array.isArray(seen)) return [];
    const was = new Set(seen);
    return copyable(db, list).filter((f) => !db.share.hidden.includes(f.owner) && !was.has(f.id));
  }
  function markSeen(db, list) { db.share.seen = list.map((f) => f.id).slice(0, 5000); }
  const linkURL = (id) => SHARE_URL + "#s=" + id;
  function readLink(hash) { const m = /(?:^|[#&])s=([A-Za-z0-9_-]{8,70})(?:$|&)/.exec(String(hash || "")); return m ? m[1] : null; }
  // A made-up id and secret key for this device, from the browser's own random numbers.
  function randomName(n) {
    const u = new Uint8Array(n), abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; crypto.getRandomValues(u);
    let s = ""; for (const b of u) s += abc[b % 62]; return s;
  }

  // A link that opens the Maps app with a pin at one spot.
  function mapsLink(lat, lon, title) { return "https://maps.apple.com/?ll=" + lat.toFixed(6) + "," + lon.toFixed(6) + "&q=" + encodeURIComponent(title || "Plant"); }

  // ---------- sharing ----------
  function csv(db) {
    const q = (v) => { v = v == null ? "" : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const rows = [["Date", "Plant", "Scientific name", "Stage", "Place", "Latitude", "Longitude", "Notes"]];
    for (const s of sorted(db.sightings).reverse()) {
      if (s.sample) continue;
      const p = plantById(db, s.plantId);
      rows.push([s.date, p.name, p.sci, STAGE_NAME[s.stage], s.place, s.lat == null ? "" : s.lat.toFixed(6), s.lon == null ? "" : s.lon.toFixed(6), s.note]);
    }
    return "﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n") + "\r\n";
  }
  function findsCsv(db) {
    const q = (v) => { v = v == null ? "" : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const rows = [["Category", "Name", "Found", "Place", "Latitude", "Longitude", "Notes", "Visits"]];
    for (const x of listFinds(db)) {
      const f = x.find;
      rows.push([f.category, f.name, f.date, f.place, f.lat == null ? "" : f.lat.toFixed(6), f.lon == null ? "" : f.lon.toFixed(6), f.note, sortedVisits(f).reverse().map((v) => v.date + (v.note ? ": " + v.note : "")).join("\n")]);
    }
    return "﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n") + "\r\n";
  }

  // ---------- reading the date and place a photo was taken (the EXIF notes a camera adds to a JPEG) ----------
  function parseExif(buf) {
    const out = { date: null, lat: null, lon: null };
    try {
      const v = new DataView(buf);
      if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return out;
      let o = 2;
      while (o + 4 <= v.byteLength) {
        if (v.getUint8(o) !== 0xFF) break;
        const marker = v.getUint8(o + 1), size = v.getUint16(o + 2);
        if (marker === 0xE1 && v.getUint32(o + 4) === 0x45786966 && v.getUint16(o + 8) === 0) { readTiff(v, o + 10, Math.min(v.byteLength, o + 2 + size), out); break; }
        if (marker === 0xDA) break;
        o += 2 + size;
      }
    } catch (e) { /* a photo with damaged notes just gets no date or place */ }
    return out;
  }
  function readTiff(v, t, end, out) {
    const le = v.getUint16(t) === 0x4949, u16 = (o) => v.getUint16(o, le), u32 = (o) => v.getUint32(o, le);
    if (u16(t + 2) !== 42) return;
    const entries = (ifd) => { const list = {}; if (!ifd || t + ifd + 2 > end) return list; const n = u16(t + ifd); for (let i = 0; i < n; i++) { const e = t + ifd + 2 + i * 12; if (e + 12 > end) break; list[u16(e)] = { type: u16(e + 2), n: u32(e + 4), at: e + 8 }; } return list; };
    const text = (e) => { if (!e || e.type !== 2) return ""; const at = e.n > 4 ? t + u32(e.at) : e.at; let s = ""; for (let i = 0; i < e.n && at + i < end; i++) { const c = v.getUint8(at + i); if (!c) break; s += String.fromCharCode(c); } return s; };
    const rationals = (e) => { if (!e || e.type !== 5 || e.n < 3) return null; const at = t + u32(e.at); if (at + 24 > end) return null; const r = []; for (let i = 0; i < 3; i++) { const den = u32(at + i * 8 + 4); r.push(den ? u32(at + i * 8) / den : 0); } return r; };
    const ifd0 = entries(u32(t + 4));
    const exif = ifd0[0x8769] ? entries(u32(ifd0[0x8769].at)) : {};
    const when = text(exif[0x9003]) || text(exif[0x9004]) || text(ifd0[0x0132]);
    const m = /^(\d{4}):(\d{2}):(\d{2})/.exec(when);
    if (m && validDate(m[1] + "-" + m[2] + "-" + m[3])) out.date = m[1] + "-" + m[2] + "-" + m[3];
    if (ifd0[0x8825]) {
      const gps = entries(u32(ifd0[0x8825].at)), la = rationals(gps[2]), lo = rationals(gps[4]), laRef = text(gps[1]), loRef = text(gps[3]);
      if (la && lo) {
        const lat = (la[0] + la[1] / 60 + la[2] / 3600) * (laRef === "S" ? -1 : 1), lon = (lo[0] + lo[1] / 60 + lo[2] / 3600) * (loRef === "W" ? -1 : 1);
        if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)) { out.lat = lat; out.lon = lon; }
      }
    }
  }

  // Should a find take its spot from this photo? Yes when the photo knows where it was taken and the find has no spot,
  // or (for a photo chosen from the library) the only spot so far is the one a new find marks by itself from where
  // you are standing. A spot you asked for with the button, or cleared, or one on a saved find, is left alone.
  function spotFromPhoto(draft, exif, chosen) {
    if (!exif || exif.lat == null || exif.lon == null) return false;
    if (draft.lat == null) return true;
    return chosen === true && draft.spotFrom === "auto";
  }

  // ---------- made-up sightings, so the calendar can be tried before a season has been logged ----------
  function sampleSightings(today) {
    const y = parts(today).y, list = [];
    const add = (plantId, md, stage, place, back) => { const date = (y - back) + "-" + md; if (date <= today) list.push({ id: "sample-" + list.length, plantId, date, stage, place, lat: null, lon: null, note: "", photoId: null, sample: true, created: list.length }); };
    for (const back of [2, 1, 0]) {
      add("brittlebush", "02-2" + (4 - back), "first", "Sabino Canyon", back); add("brittlebush", "03-12", "peak", "Sabino Canyon", back); add("brittlebush", "04-0" + (3 + back), "fading", "Gates Pass", back);
      add("gold-poppy", "03-0" + (2 + back * 2), "first", "Catalina State Park", back); add("gold-poppy", "03-18", "peak", "Catalina State Park", back);
      add("ocotillo", "03-2" + (5 + back), "first", "Saguaro National Park East", back); add("ocotillo", "04-14", "peak", "Saguaro National Park East", back);
      add("blue-palo-verde", "04-1" + (8 - back * 2), "first", "Rillito River path", back); add("blue-palo-verde", "04-27", "peak", "Rillito River path", back);
      add("saguaro", "05-0" + (2 + back * 3), "bud", "Saguaro National Park East", back); add("saguaro", "05-1" + (4 + back), "first", "Saguaro National Park East", back); add("saguaro", "05-29", "peak", "Saguaro National Park East", back); add("saguaro", "06-1" + (2 + back), "fading", "Gates Pass", back);
      add("fishhook-barrel", "08-1" + (0 + back * 4), "first", "Tumamoc Hill", back); add("fishhook-barrel", "09-05", "peak", "Tumamoc Hill", back);
      add("desert-zinnia", "03-22", "peak", "Tumamoc Hill", back); add("desert-zinnia", "08-2" + (1 + back), "peak", "Tumamoc Hill", back);
    }
    return list;
  }

  // Made-up finds, shown only when the screenshot test starts the app, so the App Store pictures have something in them.
  function sampleFinds(today) {
    const y = parts(today).y, db = emptyDB();
    const twin = saveFind(db, { category: "Crested saguaros", name: "Twin crest by the wash", date: (y - 1) + "-03-14", place: "Sample Wash Trail", lat: 32.2104, lon: -110.7031, acc: 5, note: "Fan-shaped top with two lobes. About 40 steps east of the trail, just past the big boulder." });
    saveVisit(db, twin.id, { date: (y - 1) + "-05-28", note: "Flowers along the whole crest this year." });
    saveVisit(db, twin.id, { date: y + "-01-09", note: "A new arm is starting on the north side." });
    saveFind(db, { category: "Crested saguaros", name: "Roadside crest", date: (y - 1) + "-11-02", place: "Sample Loop Road", lat: 32.2251, lon: -110.7188, acc: 8, note: "Easy to see from the pullout." });
    saveFind(db, { category: "Big ironwoods", name: "The old one", date: (y - 2) + "-05-20", place: "Sample Wash Trail", lat: 32.2069, lon: -110.6957, acc: 6, note: "Widest trunk I have seen. Purple with flowers in late May." });
    saveFind(db, { category: "Night-blooming cereus", name: "Under the creosote", date: (y - 1) + "-06-30", place: "Sample Ridge", lat: 32.1987, lon: -110.7102, acc: 4, note: "Looks like a dead stick most of the year. Check at dusk in late June." });
    saveFind(db, { category: "Big ironwoods", name: "Three trunks", date: (y - 1) + "-04-11", place: "Sample Ridge", lat: 32.1952, lon: -110.7149, acc: 7, note: "" });
    db.finds.forEach((f, i) => { f.created = i; });
    return db.finds;
  }
  const SAMPLE_HERE = { lat: 32.2052, lon: -110.7093 };

  return {
    VERSION, MONTHS, MON, STAGES, STAGE_NAME, COLORS, GUIDE, SOURCES, BINS,
    ymd, parts, validDate, longDate, shortDate, binOf, binName, binMonth, binSpan, outlook, applyMoves, isMine, nameCopies, localOf, nearFind, NEAR_FEET, WHATS_NEW, cleanFind, finders, cleanMonitor, addInterval, monitorDue, monitorText, monitorReminders, MONITOR_UNITS, MONITOR_DEFAULT, NPS_SEASONS, NPS_LIST, PLANT_PHOTOS,
    allPlants, plantById, addPlant, searchPlants, pickerOrder,
    emptyDB, cleanDB, newId, checkSighting, saveSighting, removeSighting, sorted,
    miles, rememberPlace, nearestPlace, placeNames, coordText,
    seasons, seasonText, inSeason, guideFlags, guideText, plantCalendar, calendarRows, lookNow,
    categories, checkFind, saveFind, removeFind, findTitle, findPhotoIds, saveVisit, removeVisit, sortedVisits,
    bearing, compass, distanceText, awayText, listFinds,
    SHARE_URL, SHARE_MAX, shareLink, readShare, importFinds, mapsLink,
    API, photoLink, shareBody, cleanRemote, cleanRemoteList, listRemote, remoteCategories, keepRemote, linkURL, readLink, randomName, emptyShare, cacheName, cleanCache, copyable, newShared, markSeen, copiedNote, changedCopies, photosToFetch, updateCopy, skipUpdate, autoShareable, markAuto,
    csv, findsCsv, parseExif, spotFromPhoto, sampleSightings, sampleFinds, SAMPLE_HERE,
  };
});
