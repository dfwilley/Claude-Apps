// Desert Season Cards: the park guide. Questions visitors ask at Saguaro National Park that do not change
// with the month, in nine topics, plus today's sunrise and sunset. No screen code here, so Node can test it.
//
// Written December 13, 2026 for the owner's wife, a park volunteer, from web-search summaries of the pages in
// SOURCES (the pages themselves could not be opened from the session that wrote it). Where two park pages
// disagreed, the answer says so. Hours, fees and closures change: those answers say to check, and link out.
// Only add or change a fact from those kinds of sources, and only use a web address a search has returned.
(function (root) {
  "use strict";

  const NPS = "https://www.nps.gov/sagu/";
  const SOURCES = {
    basics: { name: "Saguaro National Park: Basic Information", url: NPS + "planyourvisit/basicinfo.htm" },
    hours: { name: "Saguaro National Park: Operating Hours and Seasons", url: NPS + "planyourvisit/hours.htm" },
    fees: { name: "Saguaro National Park: Fees and Passes", url: NPS + "planyourvisit/fees.htm" },
    around: { name: "Saguaro National Park: Getting Around", url: NPS + "planyourvisit/gettingaround.htm" },
    hiking: { name: "Saguaro National Park: Hiking Trail Recommendations", url: NPS + "planyourvisit/saguaro_hiking.htm" },
    access: { name: "Saguaro National Park: Accessibility", url: NPS + "planyourvisit/accessibility.htm" },
    outdoor: { name: "Saguaro National Park: Outdoor Activities", url: NPS + "planyourvisit/outdooractivities.htm" },
    pets: { name: "Saguaro National Park: Pets", url: NPS + "planyourvisit/pets.htm" },
    rules: { name: "Saguaro National Park: Rules and Regulations", url: NPS + "planyourvisit/rules-and-regulations.htm" },
    safety: { name: "Saguaro National Park: Safety Information", url: NPS + "planyourvisit/safety-information.htm" },
    hikeSafety: { name: "Saguaro National Park: Hiking Safety", url: NPS + "planyourvisit/hiking-safety-information.htm" },
    saguaro: { name: "Saguaro National Park: The Saguaro Cactus", url: NPS + "learn/nature/saguaro.htm" },
    growth: { name: "Saguaro National Park: How Saguaros Grow", url: NPS + "learn/nature/how-saguaros-grow.htm" },
    crested: { name: "Saguaro National Park: The Crested Saguaro", url: NPS + "learn/nature/the-crested-saguaro.htm" },
    signs: { name: "Saguaro National Park: Signs of Life", url: NPS + "learn/nature/signs-of-life.htm" },
    plants: { name: "Saguaro National Park: Plants", url: NPS + "learn/nature/plants.htm" },
    animals: { name: "Saguaro National Park: Animals", url: NPS + "learn/nature/animals.htm" },
    cacti: { name: "Saguaro National Park: Cacti and Desert Succulents", url: NPS + "learn/nature/cacti-and-desert-succulents.htm" },
    gila: { name: "Saguaro National Park: Gila Monster", url: NPS + "learn/nature/gila-monster.htm" },
    reptiles: { name: "Saguaro National Park: Reptiles", url: NPS + "learn/nature/reptiles.htm" },
    petroglyphs: { name: "Saguaro National Park: Petroglyphs", url: NPS + "learn/historyculture/petroglyphs.htm" },
    history: { name: "Saguaro National Park: History and Culture", url: NPS + "learn/historyculture/index.htm" },
    signalHill: { name: "National Park Service: Signal Hill", url: "https://www.nps.gov/places/signal-hill.htm" },
    javelinaRocks: { name: "National Park Service: Javelina Rocks Overlook", url: "https://www.nps.gov/places/javelina-rocks-overlook.htm" },
    gatesPass: { name: "National Park Service: Gates Pass Trailhead", url: "https://www.nps.gov/places/gates-pass-trailhead.htm" },
    discovery: { name: "National Park Service: Desert Discovery Trail", url: "https://www.nps.gov/places/desert-discovery-trail.htm" },
    desertMuseum: { name: "Arizona-Sonora Desert Museum: Overview and History", url: "https://desertmuseum.org/about/" },
    cranes: { name: "Tucson Bird Alliance: Sandhill Crane", url: "https://tucsonbirds.org/bird_profile/sandhill-crane/" },
    monsoon: { name: "National Weather Service Tucson: Monsoon Safety", url: "https://www.weather.gov/twc/monsoonsafety" },
  };

  // Each topic: an id (used in shared links, so never change one), a title, a line saying what it covers, and
  // its entries: [question or name, answer, source id].
  const TOPICS = [
    {
      id: "saguaro", emoji: "🌵", title: "Saguaro questions", about: "The questions visitors ask most about the big cactus.",
      entries: [
        ["How old is a big saguaro?", "An adult saguaro is about 125 years old. A typical lifespan is 150 to 175 years, and some may live past 200.", "saguaro"],
        ["When do they grow arms?", "Usually at around 50 to 75 years old. In drier places it can take up to 100 years, and some saguaros never grow arms at all.", "growth"],
        ["How fast do they grow?", "Very slowly at first. In the park a young saguaro grows only 1 to 1.5 inches in its first eight years, and may take about 70 years to reach six feet. They grow faster on the wetter east side of the park.", "growth"],
        ["Where are the baby saguaros?", "Hidden. A young saguaro grows under a \"nurse tree\" such as a palo verde, ironwood or mesquite, which shades it from the summer sun and shelters it from winter frost. Look under the trees, not out in the open.", "saguaro"],
        ["How tall and heavy do they get?", "Mature saguaros reach about 40 to 50 feet; the tallest ever recorded was 78 feet. Most of the weight is water. Park Service pages give anything from about 2 tons to 6 tons or more for a large one.", "saguaro"],
        ["When do they flower and fruit?", "A saguaro makes its first flowers at about 35 years old. Flowering begins around the last two weeks of April and peaks from the last week of May through the first week of June. Each flower opens at night and lasts only 18 to 24 hours. The fruit turns deep red in late June and early July.", "saguaro"],
        ["What are the holes in them?", "Nest holes. Gila woodpeckers and gilded flickers dig them in the saguaro's pulpy flesh. When the woodpeckers move out, elf owls, purple martins and other birds move in.", "signs"],
        ["What is a crested saguaro?", "A rare saguaro whose top grows into a crest. About 75 have been found in the park. Nobody knows the cause: ideas include a genetic mutation, or damage from a freeze or from lightning.", "crested"],
        ["How many seeds does one make?", "One saguaro may produce 20 to 40 million seeds, but very few of them ever become an adult cactus.", "saguaro"],
        ["Can I take a piece home, or carve my name?", "No. Picking or taking anything in the park is prohibited, including rocks, flowers and spines, and so is damaging anything, including carving or digging into a cactus.", "rules"],
      ],
    },
    {
      id: "time", emoji: "⏱️", title: "If you have an hour, a half day, a day", about: "Suggestions for each side of the park. Trails and roads close for repairs from time to time, so check at the visitor center.",
      entries: [
        ["One hour, east side (Rincon Mountain District)", "Stop at the Rincon Mountain Visitor Center, then walk the Desert Ecology Trail: a quarter mile, paved, with signs about the plants and animals of the Sonoran Desert.", "around"],
        ["Half a day, east side", "Drive the Cactus Forest Loop Drive, an 8-mile paved loop with tight turns and steep hills, stopping at the pull-outs. Add the Freeman Homestead Trail, a one-mile loop about homesteading in the desert, or the Mica View Trail, 0.7 miles on a hard-packed surface. There is no drinking water along the drive.", "around"],
        ["A full day, east side", "Add a hike. From the Javelina Picnic Area the Tanque Verde Ridge Trail climbs to wide views west after only about a quarter mile; go as far as you like and turn around.", "outdoor"],
        ["One hour, west side (Tucson Mountain District)", "Stop at the Red Hills Visitor Center, then walk the Desert Discovery Nature Trail: a half-mile paved loop with signs about desert life. It is easy and wheelchair accessible.", "discovery"],
        ["Half a day, west side", "Drive the Bajada Loop Drive, a gravel loop of 5 to 6 miles. On the way, walk the Valley View Overlook Trail, an easy 0.8 miles there and back that ends at a ridge with benches, and climb Signal Hill to see the petroglyphs.", "around"],
        ["A full day, west side", "Hike to Wasson Peak, at 4,687 feet the highest point on the west side of the park. The Hugh Norris Trail is one way up; a short spur of 0.3 miles leads to the top. Ask at the visitor center about routes and distances.", "hiking"],
        ["Both sides in one day?", "It can be done, but the two districts are about 30 miles apart, a 45 to 60 minute drive across Tucson. One entrance pass covers both.", "basics"],
        ["With a wheelchair or stroller", "The Desert Ecology Trail (east, a quarter mile) and the Desert Discovery Nature Trail (west, half a mile) are paved. The Mica View Trail (east, 0.7 miles) has a hard-packed surface, but the park's page said it was under repair, so ask first. The walk up to the Signal Hill petroglyphs is not wheelchair accessible.", "access"],
      ],
    },
    {
      id: "basics", emoji: "ℹ️", title: "Park basics", about: "The two districts, hours, fees and water. Hours and fees change, so each answer links to the park's own page.",
      entries: [
        ["Why are there two parts?", "The park is in two districts with the city of Tucson between them: the Tucson Mountain District on the west and the Rincon Mountain District on the east. They are about 30 miles apart, 45 to 60 minutes by car.", "basics"],
        ["When is the park open?", "The park is always open, except in emergencies; you can walk in at any hour. The scenic drives have their own hours: the Cactus Forest Loop Drive (east) opens at 5 am and closes in the evening (one park page says 8:30 pm, another says dusk), and the Bajada Loop Drive (west) is open dawn to dusk.", "hours"],
        ["When are the visitor centers open?", "Both visitor centers are open daily: 9 am to 5 pm from October 1 through May 31, and 8 am to 4 pm from June 1 through September 30, as last checked in December 2026. The restrooms are outside and open around the clock.", "hours"],
        ["What does it cost?", "As last checked in December 2026: $25 per private vehicle, $20 per motorcycle, or $15 per person on foot or bicycle. The pass is good for 7 days and covers both districts. The park does not take cash: credit or debit card only.", "fees"],
        ["Where can I get water?", "Both visitor centers have water fountains and restrooms. There is no drinking water along the Cactus Forest Loop Drive, so fill up before you set out and carry your own on the trails.", "basics"],
        ["Is there something for children?", "The Junior Ranger program. Pick up the activity booklet at either visitor center, complete the activities for your age group, and hand it in to a ranger to earn a badge. Hand it in before 4:30 pm.", "basics"],
      ],
    },
    {
      id: "what", emoji: "🔍", title: "What is that?", about: "The plants and animals visitors point at most.",
      entries: [
        ["Ocotillo", "The tall spray of thin, spiny stems. It bursts into full leaf within about two days of a rain and drops its leaves again when the ground dries out. Scarlet flower clusters appear in late spring.", "plants"],
        ["Palo verde", "The tree with green bark. The green bark lets it keep making food from sunlight after it has dropped its leaves. Young saguaros often grow in its shade.", "plants"],
        ["Mesquite", "A tree of the washes. Its beans feed deer and other animals, and like the palo verde it shelters young saguaros.", "plants"],
        ["Prickly pear", "The cactus with flat pads. Animals eat it for its moisture: its pads and fruit make up much of the javelina's diet, and packrats build their nests underneath it.", "signs"],
        ["Cholla", "The cactus with jointed, very spiny branches. Teddy bear cholla forms thick stands on warm south- and west-facing slopes and blooms in April. A joint breaks off at a touch, so keep your distance.", "cacti"],
        ["Barrel cactus", "The short, stout cactus with hooked spines. In the park the fishhook barrel blooms from July to September with yellow or orange flowers, followed by yellow fruits.", "cacti"],
        ["Gila woodpecker and gilded flicker", "The two birds that dig nest holes in saguaros. Elf owls, purple martins and others use the holes afterwards.", "signs"],
        ["Cactus wren", "Builds nests of straw in mesquite, palo verde and cholla. A nest made of twigs in the same places belongs to a curve-billed thrasher.", "signs"],
        ["Gambel's quail and roadrunner", "Both are common desert birds in the park. Look for them on the ground and along the washes.", "animals"],
        ["Javelina", "It looks like a wild pig but is not one: javelinas belong to the peccary family. They are fairly common and travel in herds of 2 to 30 animals.", "animals"],
        ["Gila monster", "A large, slow lizard, out mostly in daylight from spring through fall, but it spends up to 98 percent of its time in burrows, so seeing one takes luck. Leave it alone.", "gila"],
        ["Desert tortoise", "Most active in early morning or at dusk. It spends most of its long life in burrows, out of the winter cold and summer heat.", "reptiles"],
        ["Rattlesnakes", "The park has six kinds. Most snakes are out at dusk or at night. They are rarely seen from November through March, and most often during and after the July and August rains.", "reptiles"],
      ],
    },
    {
      id: "rules", emoji: "📋", title: "Park rules visitors ask about", about: "Pets, drones, collecting and bikes.",
      entries: [
        ["Can I bring my dog?", "Only in a few places, always on a leash no longer than six feet: around the visitor centers, in picnic areas, on park roads, and on the paved Desert Ecology Trail and the Mica View Trail (east) and the Desert Discovery Nature Trail (west). Dogs are not allowed on the other trails. Pack out your dog's waste. Service animals are welcome; comfort animals count as pets.", "pets"],
        ["Can I fly a drone?", "No. Launching, landing or operating a drone anywhere in the park is prohibited unless the Superintendent has approved it in writing.", "rules"],
        ["Can I take a rock, a flower or a cactus spine?", "No. Picking or taking anything is prohibited: rocks, flowers, spines, plants, animals and historic objects. Damaging anything is prohibited too, including carving into a cactus.", "rules"],
        ["Where can I ride a bicycle?", "Not on the trails, apart from a few marked multi-use trails; the park's pages do not agree on exactly which, so ask at the visitor center. Electric bikes may go only where ordinary bikes may. Riders under 18 must wear a helmet.", "rules"],
        ["Can I feed or go up to the animals?", "No. Keep your distance from all wildlife. Rabies has been confirmed in the Tucson area, including in the park: stay away from any animal that is acting oddly and tell a ranger.", "safety"],
      ],
    },
    {
      id: "help", emoji: "⛑️", title: "What do I do if...", about: "Quick answers for the trail. In any emergency call 911.",
      entries: [
        ["A piece of cholla is stuck in me", "Do not grab it with your hand. Use two sticks, a large comb or a multi-tool as a lever to flip the piece off and away from you, then pull out the remaining spines with tweezers. The spines are not poisonous, but the punctures can get infected.", "hikeSafety"],
        ["Someone is bitten by a rattlesnake", "Stay calm and keep the bitten arm or leg still: less movement slows the spread. Have someone call 911 and get a ranger. Get to a doctor as soon as possible.", "hikeSafety"],
        ["It is very hot", "In summer stay off the trails between 10 am and 4 pm. Carry one quart of water for each hour of hiking, bring electrolytes as well as water, and turn back when half your water is gone. Learn the signs of heat exhaustion and heat stroke before you go, and call 911 if someone is in trouble.", "hikeSafety"],
        ["Bees are attacking", "Run. Cover your head and face and keep going: Africanized bees usually give up once you are a quarter to half a mile from their hive. Afterwards scrape the stingers off with a fingernail or a card, call 911 and see a doctor.", "safety"],
        ["A storm is coming", "Stay out of canyons and washes (dry stream beds) when there are thunderstorms anywhere nearby, especially uphill from you. Never drive across a flooded road. When you hear thunder, get indoors or into a hard-topped car, and wait 30 minutes after the last thunder.", "monsoon"],
        ["I see a snake on the trail", "Stop, back away slowly and give it room. Let it move off by itself; never try to move it or kill it.", "hikeSafety"],
      ],
    },
    {
      id: "sun", emoji: "🌅", title: "Sunrise and sunset", about: "Today's times for Tucson, worked out on the phone, and good places to watch.",
      entries: [
        ["East side: Javelina Rocks", "A pull-out about 6 miles into the Cactus Forest Loop Drive, on the right, where you can climb onto the rocks for the view. The park calls it a great sunset stop. Check when the loop drive closes for the evening.", "javelinaRocks"],
        ["East side: Tanque Verde Ridge", "From the Javelina Picnic Area, hike about a quarter mile up the Tanque Verde Ridge Trail to a rocky outcrop with wide views to the west. Bring a light for the walk down.", "outdoor"],
        ["West side: Gates Pass", "The best-known sunset spot on the west side. It is in Pima County's Tucson Mountain Park, just outside the national park. It is open 6 am to 8 pm, and the gates are locked at 8 pm with no way to drive out, so do not linger.", "gatesPass"],
      ],
    },
    {
      id: "nearby", emoji: "🧭", title: "Nearby places", about: "For \"what else should we see?\" Check each place's own hours and prices.",
      entries: [
        ["Arizona-Sonora Desert Museum", "A zoo, botanical garden, natural history museum and art gallery in one, founded in 1952. It is on Kinney Road, the same road as the park's Red Hills Visitor Center on the west side.", "desertMuseum"],
        ["Gates Pass and Tucson Mountain Park", "Pima County's park next to the west district, with the Gates Pass overlook. Its gates are locked from 8 pm to 6 am.", "gatesPass"],
        ["Whitewater Draw (in winter)", "From October through March more than 10,000 sandhill cranes spend the winter here, a day trip southeast of Tucson. Be there at sunrise to watch them lift off together.", "cranes"],
        ["The Signal Hill petroglyphs", "Inside the park, on the west side: more than 200 rock carvings on a small hill beside a picnic area. See \"People and history\".", "signalHill"],
      ],
    },
    {
      id: "history", emoji: "🏺", title: "People and history", about: "Who lived here, the rock art, and how the park came to be.",
      entries: [
        ["Whose land is this?", "The park is on the ancestral land of the Tohono O'odham and the Pascua Yaqui people. The Tohono O'odham still harvest saguaro fruit with long poles made of saguaro ribs, for ceremonial wine, jelly and candies, and the harvest traditionally marked the start of their new year.", "history"],
        ["Who made the petroglyphs?", "The Hohokam, who farmed and hunted in southern Arizona from about A.D. 300 to 1450. Most of the rock art in the park appears to be theirs. No one can date the carvings exactly; park pages put them at roughly 550 to 1,550 years old.", "petroglyphs"],
        ["Where can I see them?", "Signal Hill, on the west side, is the best place: more than 200 petroglyphs, many of them visible from the short trail up the hill, about half a mile from the picnic area and back. Please do not touch them.", "signalHill"],
        ["Who built the picnic areas?", "The Civilian Conservation Corps built the Signal Hill picnic area and its trails in the 1930s. Many of the structures they built remain and are in good condition.", "signalHill"],
        ["When did it become a park?", "It was set aside as Saguaro National Monument in 1933, at first only the Rincon Mountain side. The Tucson Mountain side, until then part of Pima County's Tucson Mountain Park, was added by presidential proclamation in 1961. It became a national park in 1994.", "history"],
      ],
    },
  ];

  const topic = (id) => TOPICS.find((t) => t.id === id) || null;
  const sourceOf = (entry) => SOURCES[entry[2]] || null;

  // Which topic an address asks for ("#guide" is the list, "#guide-saguaro" one topic).
  // Returns "" for the list, a topic id, or null when the address is not about the guide.
  function topicFromHash(hash) {
    const h = String(hash || "").replace(/^#/, "").trim().toLowerCase();
    if (h === "guide") return "";
    const m = /^guide-([a-z]+)$/.exec(h);
    return m && topic(m[1]) ? m[1] : null;
  }
  function shareLink(base, id) { return base + "#guide-" + id; }

  // A topic as plain text, to send as a message.
  function shareText(base, id, now) {
    const t = topic(id);
    const lines = ["Saguaro National Park: " + t.title, ""];
    if (id === "sun") {
      const s = sunToday(now);
      lines.push("Today in Tucson (" + s.date + "): sunrise " + s.rise + ", sunset " + s.set + ".", "");
    }
    t.entries.forEach((e) => {
      lines.push("• " + e[0], "  " + e[1]);
      const s = sourceOf(e);
      if (s) lines.push("  Read more: " + s.url);
    });
    lines.push("", "See it online: " + shareLink(base, id));
    return lines.join("\n");
  }

  // ---------- the sun (NOAA's formulas, the same ones as the Pico Analemma Planner) ----------
  // Tucson, and Arizona's clock: Mountain Standard Time all year, 7 hours behind UTC, with no daylight saving.
  const PLACE = { lat: 32.22, lon: -110.93, utcOffset: -7 };
  const R = Math.PI / 180, sin = (d) => Math.sin(d * R), cos = (d) => Math.cos(d * R), tan = (d) => Math.tan(d * R);
  const wrap = (x, n) => ((x % n) + n) % n;
  function solar(ms) {
    const jd = ms / 86400000 + 2440587.5;
    const T = (jd - 2451545) / 36525;
    const L0 = wrap(280.46646 + T * (36000.76983 + T * 0.0003032), 360);
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C = sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) + sin(2 * M) * (0.019993 - 0.000101 * T) + sin(3 * M) * 0.000289;
    const om = 125.04 - 1934.136 * T;
    const lam = L0 + C - 0.00569 - 0.00478 * sin(om);
    const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    const eps = eps0 + 0.00256 * cos(om);
    const decl = Math.asin(sin(eps) * sin(lam)) / R;
    const y = tan(eps / 2) ** 2;
    const eot = 4 / R * (y * sin(2 * L0) - 2 * e * sin(M) + 4 * e * y * sin(M) * cos(2 * L0) - 0.5 * y * y * sin(4 * L0) - 1.25 * e * e * sin(2 * M));
    return { decl, eot };
  }
  // Sunrise and sunset in Tucson on a calendar date, as minutes after midnight on a Tucson clock.
  function sunTimes(y, m, d) {
    const { decl, eot } = solar(Date.UTC(y, m - 1, d, 12) - PLACE.utcOffset * 3600000);
    const noon = 720 - 4 * PLACE.lon - eot + PLACE.utcOffset * 60;
    const h = Math.acos((cos(90.833) / (cos(PLACE.lat) * cos(decl))) - tan(PLACE.lat) * tan(decl)) / R;
    return { rise: noon - 4 * h, set: noon + 4 * h };
  }
  function clock(min) {
    const t = Math.round(min), h = Math.floor(t / 60), mm = String(t % 60).padStart(2, "0");
    return ((h + 11) % 12 + 1) + ":" + mm + (h < 12 ? " am" : " pm");
  }
  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  // Today's date in Tucson (whatever time zone the phone is set to) with its sunrise, sunset and hours of daylight.
  function sunToday(now) {
    const t = new Date((now == null ? Date.now() : +now) + PLACE.utcOffset * 3600000);
    const y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, d = t.getUTCDate();
    const s = sunTimes(y, m, d), len = Math.round(s.set - s.rise);
    return { date: MONTH_NAMES[m - 1] + " " + d, rise: clock(s.rise), set: clock(s.set), daylight: Math.floor(len / 60) + " hours " + (len % 60) + " minutes" };
  }

  const api = { SOURCES, TOPICS, PLACE, topic, sourceOf, topicFromHash, shareLink, shareText, sunTimes, sunToday, clock };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DSG = api;
})(typeof self !== "undefined" ? self : this);
