// Desert Season Cards: the twelve month cards and the small rules around them.
// No screen code here, so it can be tested with Node.
//
// The cards are a general guide for the Tucson area, written December 7, 2026 from the sources in SOURCES.
// Typical highs and lows are the National Weather Service's 1991-2020 normals for Tucson, rounded.
// Nature keeps its own calendar: blooms, storms and birds come early or late from year to year.
(function (root) {
  "use strict";

  const VERSION = "1.3";

  // The web address a QR code points at. It is a Cloudflare Pages copy of this folder with no person's name in it
  // (the owner's choice, December 13, 2026). The month goes after "#", which a browser never sends to the server.
  const SHARE_URL = "https://desertseasoncards.pages.dev/";

  // What each line on a card is about. The emoji is only decoration; the word is what is read aloud.
  const KINDS = {
    bloom: { emoji: "🌼", label: "Blooms" },
    birds: { emoji: "🐦", label: "Birds" },
    wildlife: { emoji: "🦎", label: "Wildlife" },
    weather: { emoji: "⛅", label: "Weather" },
    people: { emoji: "🎉", label: "Around town" },
  };

  const SOURCES = {
    npsFlowers: { name: "Saguaro National Park: Flowers", url: "https://www.nps.gov/sagu/learn/nature/flowers.htm" },
    npsSafety: { name: "Saguaro National Park: Hiking Safety", url: "https://www.nps.gov/sagu/planyourvisit/hiking-safety-information.htm" },
    npsReptiles: { name: "Saguaro National Park: Reptiles", url: "https://www.nps.gov/sagu/learn/nature/reptiles.htm" },
    npsHarvest: { name: "Saguaro National Park: Saguaro Fruit, a Traditional Harvest", url: "https://home.nps.gov/sagu/learn/historyculture/upload/Saguaro-Fruit-A-Traditional-Harvest-Brief.pdf" },
    npsBirds: { name: "Saguaro National Park: Neotropical Migratory Birds", url: "https://www.nps.gov/sagu/learn/nature/neotropical-migratory-birds.htm" },
    nwsNormals: { name: "National Weather Service Tucson: Monthly Normals", url: "https://www.weather.gov/twc/TucsonMonthlyNormalExtremes" },
    nwsMonsoon: { name: "National Weather Service Tucson: Monsoon Safety", url: "https://www.weather.gov/twc/monsoonsafety" },
    nwsHeat: { name: "National Weather Service: Heat Safety", url: "https://www.weather.gov/safety/heat" },
    desertMuseum: { name: "Arizona-Sonora Desert Museum: Desert Wildflower Blooms", url: "https://www.desertmuseum.org/programs/flowering.php" },
    npsCacti: { name: "Saguaro National Park: Cacti and Desert Succulents", url: "https://www.nps.gov/sagu/learn/nature/cacti-and-desert-succulents.htm" },
    npsSaguaro: { name: "Saguaro National Park: Saguaro", url: "https://www.nps.gov/sagu/learn/nature/saguaro.htm" },
    npsGila: { name: "Saguaro National Park: Gila Monster", url: "https://www.nps.gov/sagu/learn/nature/gila-monster.htm" },
    npsAmphibians: { name: "Saguaro National Park: Amphibians", url: "https://www.nps.gov/sagu/learn/nature/amphibians.htm" },
    npsBirdsPage: { name: "Saguaro National Park: Birds", url: "https://www.nps.gov/sagu/learn/nature/birds.htm" },
    asdmPredict: { name: "Arizona-Sonora Desert Museum: Predicting Desert Wildflower Blooms", url: "https://www.desertmuseum.org/programs/flw_predicting.php" },
    asdmCreosote: { name: "Arizona-Sonora Desert Museum: Creosote Bush", url: "https://www.desertmuseum.org/kids/facts/?animal=Creosote+Bush" },
    tbaCrane: { name: "Tucson Bird Alliance: Sandhill Crane", url: "https://tucsonbirds.org/bird_profile/sandhill-crane/" },
    tbaFestival: { name: "Tucson Bird Alliance: Southeast Arizona Birding Festival", url: "https://tucsonbirds.org/festival/festival-faq/" },
    birdAlliance: { name: "Tucson Bird Alliance", url: "https://tucsonbirds.org/" },
  };

  // One card per month. hi/lo are degrees Fahrenheit. "tell" is a one-line answer to "what can we see right now?"
  // A line may carry a third part, { more, src }: extra reading that opens when the line is tapped, and the id of
  // the source it came from. The extra reading was written December 13, 2026 from search summaries of those pages
  // (the pages themselves could not be opened from the session that wrote it).
  const MONTHS = [
    {
      name: "January", title: "Cool, clear and green after winter rain", hi: 67, lo: 41,
      tell: "It's our coolest month: sunny days in the 60s, cold nights, and sometimes snow on the mountain tops above town.",
      items: [
        ["weather", "Tucson's coolest stretch of the year. Frost is possible on clear nights, and the Santa Catalinas sometimes wear snow."],
        ["birds", "Winter birds are here. Thousands of sandhill cranes spend the winter at Whitewater Draw, a day trip southeast of town.",
          { more: "Sandhill cranes are in southeast Arizona from October through March. Whitewater Draw is known for more than 10,000 wintering cranes, which gather at night to roost on shallow water. Willcox Lake and the Apache Station viewing area are the other best places to watch them.", src: "tbaCrane" }],
        ["bloom", "Winter rains green up the desert floor. Desert Christmas cholla shows off bright red fruit.",
          { more: "Christmas cholla flowers in April and May, but it then grows brilliant red fruits that last through the winter.", src: "npsCacti" }],
        ["people", "The gem and mineral shows start setting up around town late in the month."],
      ],
      safety: "Days are short and nights get cold fast. Start hikes early, carry a warm layer and a flashlight, and plan to be off the trail by sunset.",
      sources: ["nwsNormals", "npsSafety"],
    },
    {
      name: "February", title: "First flowers and gem show season", hi: 69, lo: 43,
      tell: "If the winter rains came, the first wildflowers are opening, and the whole city is busy with the gem shows and the rodeo.",
      items: [
        ["bloom", "After a wet winter, the first poppies and brittlebush start to bloom on the warm slopes.",
          { more: "Poppies and other annual flowers depend heavily on winter rain. A really good bloom needs a winter rainy season that is both unusually early and unusually wet, and big, widespread displays come only about once in ten years. Brittlebush, a shrub, is less fussy: it makes a good show in about half of the years and peaks some time in March.", src: "asdmPredict" }],
        ["birds", "Anna's hummingbirds, here all year, are already nesting. Watch for males diving to show off."],
        ["people", "The Tucson gem and mineral shows fill the city, and the Tucson Rodeo is usually late in the month."],
        ["weather", "Pleasant afternoons in the high 60s, still chilly mornings."],
      ],
      safety: "Watch out for cholla: the jumping kind breaks off at a touch. Carry a comb to flick a piece away, and keep children and dogs well clear.",
      sources: ["nwsNormals", "desertMuseum", "npsSafety"],
    },
    {
      name: "March", title: "Wildflower peak", hi: 76, lo: 48,
      tell: "This is the best wildflower month: lupine, globemallow and desert marigold peak in mid to late March, and the ocotillo turns red at the tips.",
      items: [
        ["bloom", "Spring wildflowers usually peak in mid to late March: desert lupine, globemallow and desert marigold. Ocotillo blooms red.",
          { more: "The park says wildflower season is most often mid to late March, though some flowers are in bloom nearly every month of the year. Cactus flowers are more dependable than wildflowers: the water-storing cacti put on a great display in the spring of most years.", src: "npsFlowers" }],
        ["birds", "Spring migration begins late in the month as birds head north from Mexico.",
          { more: "Lucy's warblers, which nest here, show up in mid-March, and Wilson's warblers first appear in low numbers this month. The busiest stretch for migrating birds comes later, from mid-April through early May.", src: "birdAlliance" }],
        ["wildlife", "Snakes and lizards begin waking up as the days warm.",
          { more: "Reptiles are rarely seen from November through March. The park has six kinds of rattlesnake, and most snakes are out at dusk or at night.", src: "npsReptiles" }],
        ["weather", "Warm, sunny days in the mid 70s. How good the flowers are depends on the winter rain."],
      ],
      safety: "Rattlesnakes are waking up. Stay on the trail, look before you step or sit, and never put hands or feet where you can't see.",
      sources: ["npsFlowers", "npsReptiles", "nwsNormals"],
    },
    {
      name: "April", title: "Cactus flowers begin", hi: 83, lo: 53,
      tell: "The cactus flowers are starting: hedgehog, claret cup and cholla blooms, and the palo verde trees start turning yellow.",
      items: [
        ["bloom", "Cactus season: staghorn and teddy bear cholla, claret cup and other cacti bloom. Palo verde and mesquite follow.",
          { more: "In the park, teddy bear cholla and staghorn cholla bloom in April; staghorn flowers may be yellow, red, green or brown. Strawberry hedgehog, the most common small cactus on the park's desert flats, has pink to magenta flowers. The Desert Museum says blue palo verdes turn bright yellow in late April, with the more common foothill palo verdes about two weeks behind.", src: "npsCacti" }],
        ["birds", "Spring migration peaks from late April into early May, with hummingbirds, warblers and flycatchers passing through.",
          { more: "Wilson's warblers build up greatly from mid-April to mid-May and taper off by the end of May. The Tucson Bird Alliance says a visit to its Paton Center for Hummingbirds during the peak, mid-April through early May, turns up a lot of hummingbirds.", src: "birdAlliance" }],
        ["wildlife", "Reptiles are out on warm days; Gila monsters may be seen in the spring.",
          { more: "Gila monsters are out mostly in daylight from spring through fall, but they spend up to 98 percent of their time in burrows, so seeing one takes luck. In spring and fall they tend to be out in the morning and evening; in summer, usually at night. Desert tortoises are most active in early morning or at dusk.", src: "npsGila" }],
        ["weather", "Warm and very dry, with highs in the low 80s."],
      ],
      safety: "If you meet a rattlesnake, stop, back away slowly and give it room. Let it move off; never try to move or kill it.",
      sources: ["npsFlowers", "npsReptiles", "npsSafety", "nwsNormals"],
    },
    {
      name: "May", title: "Saguaro blossom time", hi: 92, lo: 62,
      tell: "The saguaros are blooming. The white flowers open at night and stay open into the next day, usually peaking toward the end of May.",
      items: [
        ["bloom", "Saguaro blooms are often at their peak toward the end of May, crowning the arms with white flowers. Palo verde and mesquite bloom too.",
          { more: "Saguaro flowering begins around the last two weeks of April and peaks from the last week of May through the first week of June. Each flower opens at night and lasts only 18 to 24 hours. A saguaro is about 35 years old before it makes its first flowers.", src: "npsSaguaro" }],
        ["wildlife", "Bats feed at the saguaro flowers at night; birds and bees take over by day.",
          { more: "Nectar-feeding bats, birds and insects all pollinate saguaro flowers. Lesser long-nosed bats are often called the main night-time pollinators, but a study in the Rincon Mountains found that bees and other daytime visitors were behind most of the fruit.", src: "npsSaguaro" }],
        ["birds", "White-winged doves have arrived from the south for the summer, and they love the saguaro flowers.",
          { more: "White-winged doves move from flower to flower sipping nectar, and their calls fill the desert air in spring. Later they are among the main eaters of the saguaro fruit's pulp and seeds.", src: "npsBirdsPage" }],
        ["weather", "The heat arrives: highs in the 90s, and the first 100-degree day often comes this month."],
      ],
      safety: "Hike at dawn and be done by mid-morning. On hot days drink about a quart of water per hour on the trail, and turn back when half your water is gone.",
      sources: ["npsFlowers", "npsBirds", "npsSafety", "nwsNormals"],
    },
    {
      name: "June", title: "The hot, dry month and the saguaro harvest", hi: 101, lo: 71,
      tell: "June is our hottest, driest month. The saguaro fruit is ripening, and the Tohono O'odham harvest it to mark their New Year.",
      items: [
        ["bloom", "Saguaro fruit ripens and splits open red, usually from mid-June. Birds feast on it.",
          { more: "The fruit typically turns deep red in late June and early July. White-winged doves are among the main animals that eat its pulp and seeds.", src: "npsSaguaro" }],
        ["people", "The Tohono O'odham saguaro fruit harvest marks their New Year and the call for summer rain.",
          { more: "The Tohono O'odham still harvest the fruit with long poles made of saguaro ribs, and use it for ceremonial wine, jelly and candies.", src: "npsSaguaro" }],
        ["weather", "The hottest month, with an average high above 100. The monsoon season officially starts June 15, though the rain usually comes later.",
          { more: "The National Weather Service defines the Monsoon by the calendar: June 15 through September 30. In a normal year Tucson has about 21 days of 100 degrees or more in June, and about 68 over the whole year.", src: "nwsNormals" }],
        ["weather", "Early storms can bring wind and dry lightning with little rain, a big wildfire risk.",
          { more: "Dust storms, also called haboobs, are more common in the early part of the monsoon, though they can come any time thunderstorms are nearby. The Weather Service calls them an underrated killer in Arizona.", src: "nwsMonsoon" }],
      ],
      safety: "Heat is the desert's biggest danger. Stay indoors in the afternoon, take Extreme Heat Warnings seriously, and never leave a child or pet in a parked car, even for a minute.",
      sources: ["npsHarvest", "nwsNormals", "nwsMonsoon", "nwsHeat"],
    },
    {
      name: "July", title: "Monsoon storms arrive", hi: 100, lo: 76,
      tell: "Monsoon season: afternoon thunderstorms build over the mountains, and the desert smells like creosote after the rain.",
      items: [
        ["weather", "Thunderstorms build over the mountains in the afternoon. July and August bring most of Tucson's summer rain.",
          { more: "Tucson averages 5.69 inches of rain during the Monsoon, June 15 through September 30. July normally has about 19 days of 100 degrees or more.", src: "nwsNormals" }],
        ["weather", "After a storm, the desert smells of wet creosote bush, the famous smell of desert rain.",
          { more: "The creosote bush gives off its strong scent when there is moisture in the air and on its leaves: chemicals on the surface of the leaf are released when it gets wet. Wherever creosote grows, that scent is known as the smell of rain.", src: "asdmCreosote" }],
        ["wildlife", "Reptile season peaks during and after the summer rains. Toads appear in the puddles after storms.",
          { more: "Couch's spadefoot spends most of the year several feet underground. The sound of thunder and rain brings it up to feed, often on termites, and to breed in rain pools. The eggs hatch in about 15 hours, and tadpoles can become toadlets in as few as 9 days. For reptiles, the best season is during and after the July and August rains.", src: "npsAmphibians" }],
        ["bloom", "Barrel cactus and century plant bloom, and the rains wake up summer wildflowers.",
          { more: "In the park, fishhook barrel cactus blooms from July to September with yellow or orange flowers, followed by yellow fruits.", src: "npsCacti" }],
      ],
      safety: "When thunder roars, go indoors. Lightning strikes miles from a storm, so get off ridges and out of the open, and come back 30 minutes after the last thunder.",
      sources: ["nwsMonsoon", "nwsNormals", "npsReptiles", "npsFlowers"],
    },
    {
      name: "August", title: "Green desert, wild skies", hi: 99, lo: 75,
      tell: "The monsoon is in full swing, the desert is green, and hummingbirds are everywhere on their way south.",
      items: [
        ["weather", "Storms continue, with spectacular lightning shows in the evening and sometimes walls of blowing dust.",
          { more: "If you are caught driving in a dust storm, pull off the pavement as far as you can, stop, turn off your lights, set the emergency brake and take your foot off the brake pedal: other drivers may follow tail lights and hit you from behind.", src: "nwsMonsoon" }],
        ["birds", "A great month for hummingbirds as many species start heading south. The Southeast Arizona Birding Festival is usually in August.",
          { more: "The Tucson Bird Alliance runs the Southeast Arizona Birding Festival. In 2026 it was August 12 to 16, based at a hotel beside Reid Park, and earlier festivals were also in early to mid August.", src: "tbaFestival" }],
        ["wildlife", "Animals are busy in the rains: lizards, snakes, tortoises and toads are out, mostly early and late in the day.",
          { more: "Most snakes are out at dusk or at night, and some switch to hunting at night in hot weather. Desert tortoises are most active in early morning or at dusk. The best season for seeing reptiles is during and after the July and August rains.", src: "npsReptiles" }],
        ["bloom", "Summer wildflowers and fresh green leaves after the rain."],
      ],
      safety: "Turn around, don't drown. Never drive into a flooded wash or dip, even if it looks shallow. In a dust storm, pull aside, stay alive: pull off, lights off, foot off the brake.",
      sources: ["nwsMonsoon", "birdAlliance", "npsReptiles", "nwsNormals"],
    },
    {
      name: "September", title: "Last storms, first hints of fall", hi: 95, lo: 70,
      tell: "The last monsoon storms roll through and monsoon season officially ends September 30. Birds start passing through on fall migration.",
      items: [
        ["weather", "Still hot, in the mid 90s. The monsoon season officially ends September 30.",
          { more: "Most flood deaths involve vehicles. Fast water more than 8 inches deep across a road counts as a flood, so when in doubt, wait it out or find a safer route. Tucson averages 5.69 inches of rain over the whole Monsoon.", src: "nwsMonsoon" }],
        ["birds", "Fall migration begins: birds stop to rest and feed on their way south.",
          { more: "Sparrows that spend the winter here start to arrive by September.", src: "birdAlliance" }],
        ["bloom", "Barrel cactus still blooming; good summer rains keep the wildflowers going.",
          { more: "In the park, fishhook barrel cactus blooms from July to September with yellow or orange flowers, followed by yellow fruits.", src: "npsCacti" }],
        ["wildlife", "Animals stay busy while the ground is still wet.",
          { more: "When the summer rainy season ends, spadefoot toads dig deep into the soil and go dormant until the next summer's storms.", src: "npsAmphibians" }],
      ],
      safety: "Washes can flood from a storm you can't see. If you hear rushing water or see muddy flow, climb to high ground at once. Flash floods mostly happen July through September.",
      sources: ["nwsMonsoon", "npsSafety", "npsFlowers", "nwsNormals"],
    },
    {
      name: "October", title: "Perfect weather returns", hi: 86, lo: 59,
      tell: "The heat breaks: warm days, cool evenings and clear skies, the start of the best hiking season.",
      items: [
        ["weather", "Sunny days in the mid 80s and pleasant evenings. Hiking season is back."],
        ["birds", "Fall migration continues through the fall, and winter birds start to arrive.",
          { more: "Elf owls, which nest in old woodpecker holes in saguaros, leave for southern Mexico before the end of October and are back by March to breed. Sandhill cranes begin arriving in southeast Arizona in October and stay through March.", src: "npsBirdsPage" }],
        ["wildlife", "Rattlesnakes are still active and often seen in the fall. Male tarantulas may wander across trails and roads looking for mates.",
          { more: "The park has six kinds of rattlesnake. Most snakes are out at dusk or at night.", src: "npsReptiles" }],
        ["weather", "Very dry; the rains are over until winter."],
      ],
      safety: "Rattlesnakes are often met in fall, so keep watching your step, and wear sunscreen and a hat: the sun is still strong in the middle of the day.",
      sources: ["nwsNormals", "npsReptiles", "npsSafety"],
    },
    {
      name: "November", title: "Crisp mornings, fall color in the canyons", hi: 75, lo: 48,
      tell: "Mild sunny days and cool nights. The cottonwoods and sycamores in the canyons turn gold, and the sandhill cranes are back for the winter.",
      items: [
        ["weather", "Highs in the 70s and cool nights in the 40s."],
        ["bloom", "Cottonwoods and sycamores along the creeks and canyons turn yellow."],
        ["birds", "Winter visitors arrive, including sparrows in the desert and sandhill cranes in the grasslands to the southeast.",
          { more: "In winter, large numbers of sparrows feed and shelter here, mostly white-crowned, chipping and Lincoln's sparrows. The cranes gather at night to roost on shallow water; Whitewater Draw, Willcox Lake and the Apache Station viewing area are the best places to see them.", src: "birdAlliance" }],
        ["wildlife", "Snakes and lizards slow down and are seldom seen from now until spring.",
          { more: "Reptiles are rarely seen from November through March, though Gila monsters occasionally come out in winter to bask.", src: "npsReptiles" }],
      ],
      safety: "It gets dark early and cools off quickly after sunset. Carry a light and a jacket, and remember Mount Lemmon is much colder than town.",
      sources: ["nwsNormals", "npsReptiles", "npsSafety"],
    },
    {
      name: "December", title: "Short days, snow on the peaks", hi: 66, lo: 41,
      tell: "Our winter: sunny days in the 60s, cold nights, and on some mornings snow on the Catalinas and Mount Lemmon.",
      items: [
        ["weather", "Cool days and cold nights; winter storms can bring gentle rain to town and snow to the mountains."],
        ["bloom", "Desert Christmas cholla is covered in red fruit, a holiday touch in the desert.",
          { more: "Christmas cholla flowers in April and May, but it then grows brilliant red fruits that last through the winter.", src: "npsCacti" }],
        ["birds", "Winter birds are settled in, and the sandhill cranes at Whitewater Draw are a famous sight.",
          { more: "Whitewater Draw is known for more than 10,000 wintering cranes, and the numbers climb later in the winter. Be in place at sunrise to watch them lift off together, along with thousands of geese.", src: "tbaCrane" }],
        ["wildlife", "Reptiles are tucked away. Watch for coyotes and javelina at dawn and dusk.",
          { more: "Reptiles are rarely seen from November through March, though Gila monsters occasionally come out in winter to bask.", src: "npsReptiles" }],
      ],
      safety: "Before driving up Mount Lemmon in winter, check the road status: snow and ice can close the highway. Dress in layers for much colder weather at the top.",
      sources: ["nwsNormals", "npsReptiles", "npsSafety"],
    },
  ];

  // Which card to open on a given date (the phone's own date).
  function monthIndex(date) { return (date || new Date()).getMonth(); }

  // Step through the year, wrapping December to January.
  function step(i, by) { return ((i + by) % 12 + 12) % 12; }

  // A plain-text version of a card, to text or email to a visitor: the same lines, the extra reading and its links.
  function shareText(i) {
    const m = MONTHS[i];
    const lines = [
      "What's happening in the Sonoran Desert in " + m.name,
      m.title + ". Typical Tucson high " + m.hi + "°F, low " + m.lo + "°F.",
      "",
    ];
    // Each line, then its extra reading and the page it came from, when it has them.
    m.items.forEach((item) => {
      lines.push("• " + item[1]);
      const more = moreFor(item);
      if (more) {
        lines.push("  More: " + more.text);
        if (more.source) lines.push("  Read more: " + more.source.url);
      }
    });
    lines.push("", "Safety tip: " + m.safety, "", "See the card: " + shareLink(i));
    return lines.join("\n");
  }

  // The address that opens one month's card, for the QR code: .../#may
  function shareLink(i) { return SHARE_URL + "#" + MONTHS[i].name.toLowerCase(); }

  // Which card an address asks for ("#may", "#May" or "#5"); -1 when it names none.
  function monthFromHash(hash) {
    const h = String(hash || "").replace(/^#/, "").trim().toLowerCase();
    if (!h) return -1;
    if (/^\d{1,2}$/.test(h)) { const n = Number(h); return n >= 1 && n <= 12 ? n - 1 : -1; }
    return MONTHS.findIndex((m) => m.name.toLowerCase() === h);
  }

  // The extra reading behind a line on a card, or null: { text, source } where source is one of SOURCES.
  function moreFor(item) {
    const x = item && item[2];
    return x && x.more ? { text: x.more, source: SOURCES[x.src] || null } : null;
  }

  const api = { VERSION, SHARE_URL, KINDS, SOURCES, MONTHS, monthIndex, step, shareText, shareLink, monthFromHash, moreFor };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DSC = api;
})(typeof self !== "undefined" ? self : this);
