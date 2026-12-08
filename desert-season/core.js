// Desert Season Cards: the twelve month cards and the small rules around them.
// No screen code here, so it can be tested with Node.
//
// The cards are a general guide for the Tucson area, written December 7, 2026 from the sources in SOURCES.
// Typical highs and lows are the National Weather Service's 1991-2020 normals for Tucson, rounded.
// Nature keeps its own calendar: blooms, storms and birds come early or late from year to year.
(function (root) {
  "use strict";

  const VERSION = "1.0";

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
    birdAlliance: { name: "Tucson Bird Alliance", url: "https://tucsonbirds.org/" },
  };

  // One card per month. hi/lo are degrees Fahrenheit. "tell" is a one-line answer to "what can we see right now?"
  const MONTHS = [
    {
      name: "January", title: "Cool, clear and green after winter rain", hi: 67, lo: 41,
      tell: "It's our coolest month: sunny days in the 60s, cold nights, and sometimes snow on the mountain tops above town.",
      items: [
        ["weather", "Tucson's coolest stretch of the year. Frost is possible on clear nights, and the Santa Catalinas sometimes wear snow."],
        ["birds", "Winter birds are here. Thousands of sandhill cranes spend the winter at Whitewater Draw, a day trip southeast of town."],
        ["bloom", "Winter rains green up the desert floor. Desert Christmas cholla shows off bright red fruit."],
        ["people", "The gem and mineral shows start setting up around town late in the month."],
      ],
      safety: "Days are short and nights get cold fast. Start hikes early, carry a warm layer and a flashlight, and plan to be off the trail by sunset.",
      sources: ["nwsNormals", "npsSafety"],
    },
    {
      name: "February", title: "First flowers and gem show season", hi: 69, lo: 43,
      tell: "If the winter rains came, the first wildflowers are opening, and the whole city is busy with the gem shows and the rodeo.",
      items: [
        ["bloom", "After a wet winter, the first poppies and brittlebush start to bloom on the warm slopes."],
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
        ["bloom", "Spring wildflowers usually peak in mid to late March: desert lupine, globemallow and desert marigold. Ocotillo blooms red."],
        ["birds", "Spring migration begins late in the month as birds head north from Mexico."],
        ["wildlife", "Snakes and lizards begin waking up as the days warm."],
        ["weather", "Warm, sunny days in the mid 70s. How good the flowers are depends on the winter rain."],
      ],
      safety: "Rattlesnakes are waking up. Stay on the trail, look before you step or sit, and never put hands or feet where you can't see.",
      sources: ["npsFlowers", "npsReptiles", "nwsNormals"],
    },
    {
      name: "April", title: "Cactus flowers begin", hi: 83, lo: 53,
      tell: "The cactus flowers are starting: hedgehog, claret cup and cholla blooms, and the palo verde trees start turning yellow.",
      items: [
        ["bloom", "Cactus season: staghorn and teddy bear cholla, claret cup and other cacti bloom. Palo verde and mesquite follow."],
        ["birds", "Spring migration peaks from late April into early May, with hummingbirds, warblers and flycatchers passing through."],
        ["wildlife", "Reptiles are out on warm days; Gila monsters may be seen in the spring."],
        ["weather", "Warm and very dry, with highs in the low 80s."],
      ],
      safety: "If you meet a rattlesnake, stop, back away slowly and give it room. Let it move off; never try to move or kill it.",
      sources: ["npsFlowers", "npsReptiles", "npsSafety", "nwsNormals"],
    },
    {
      name: "May", title: "Saguaro blossom time", hi: 92, lo: 62,
      tell: "The saguaros are blooming. The white flowers open at night and stay open into the next day, usually peaking toward the end of May.",
      items: [
        ["bloom", "Saguaro blooms are often at their peak toward the end of May, crowning the arms with white flowers. Palo verde and mesquite bloom too."],
        ["wildlife", "Bats feed at the saguaro flowers at night; birds and bees take over by day."],
        ["birds", "White-winged doves have arrived from the south for the summer, and they love the saguaro flowers."],
        ["weather", "The heat arrives: highs in the 90s, and the first 100-degree day often comes this month."],
      ],
      safety: "Hike at dawn and be done by mid-morning. On hot days drink about a quart of water per hour on the trail, and turn back when half your water is gone.",
      sources: ["npsFlowers", "npsBirds", "npsSafety", "nwsNormals"],
    },
    {
      name: "June", title: "The hot, dry month and the saguaro harvest", hi: 101, lo: 71,
      tell: "June is our hottest, driest month. The saguaro fruit is ripening, and the Tohono O'odham harvest it to mark their New Year.",
      items: [
        ["bloom", "Saguaro fruit ripens and splits open red, usually from mid-June. Birds feast on it."],
        ["people", "The Tohono O'odham saguaro fruit harvest marks their New Year and the call for summer rain."],
        ["weather", "The hottest month, with an average high above 100. The monsoon season officially starts June 15, though the rain usually comes later."],
        ["weather", "Early storms can bring wind and dry lightning with little rain, a big wildfire risk."],
      ],
      safety: "Heat is the desert's biggest danger. Stay indoors in the afternoon, take Extreme Heat Warnings seriously, and never leave a child or pet in a parked car, even for a minute.",
      sources: ["npsHarvest", "nwsNormals", "nwsMonsoon", "nwsHeat"],
    },
    {
      name: "July", title: "Monsoon storms arrive", hi: 100, lo: 76,
      tell: "Monsoon season: afternoon thunderstorms build over the mountains, and the desert smells like creosote after the rain.",
      items: [
        ["weather", "Thunderstorms build over the mountains in the afternoon. July and August bring most of Tucson's summer rain."],
        ["weather", "After a storm, the desert smells of wet creosote bush, the famous smell of desert rain."],
        ["wildlife", "Reptile season peaks during and after the summer rains. Toads appear in the puddles after storms."],
        ["bloom", "Barrel cactus and century plant bloom, and the rains wake up summer wildflowers."],
      ],
      safety: "When thunder roars, go indoors. Lightning strikes miles from a storm, so get off ridges and out of the open, and come back 30 minutes after the last thunder.",
      sources: ["nwsMonsoon", "nwsNormals", "npsReptiles", "npsFlowers"],
    },
    {
      name: "August", title: "Green desert, wild skies", hi: 99, lo: 75,
      tell: "The monsoon is in full swing, the desert is green, and hummingbirds are everywhere on their way south.",
      items: [
        ["weather", "Storms continue, with spectacular lightning shows in the evening and sometimes walls of blowing dust."],
        ["birds", "A great month for hummingbirds as many species start heading south. The Southeast Arizona Birding Festival is usually in August."],
        ["wildlife", "Animals are busy in the rains: lizards, snakes, tortoises and toads are out, mostly early and late in the day."],
        ["bloom", "Summer wildflowers and fresh green leaves after the rain."],
      ],
      safety: "Turn around, don't drown. Never drive into a flooded wash or dip, even if it looks shallow. In a dust storm, pull aside, stay alive: pull off, lights off, foot off the brake.",
      sources: ["nwsMonsoon", "birdAlliance", "npsReptiles", "nwsNormals"],
    },
    {
      name: "September", title: "Last storms, first hints of fall", hi: 95, lo: 70,
      tell: "The last monsoon storms roll through and monsoon season officially ends September 30. Birds start passing through on fall migration.",
      items: [
        ["weather", "Still hot, in the mid 90s. The monsoon season officially ends September 30."],
        ["birds", "Fall migration begins: birds stop to rest and feed on their way south."],
        ["bloom", "Barrel cactus still blooming; good summer rains keep the wildflowers going."],
        ["wildlife", "Animals stay busy while the ground is still wet."],
      ],
      safety: "Washes can flood from a storm you can't see. If you hear rushing water or see muddy flow, climb to high ground at once. Flash floods mostly happen July through September.",
      sources: ["nwsMonsoon", "npsSafety", "npsFlowers", "nwsNormals"],
    },
    {
      name: "October", title: "Perfect weather returns", hi: 86, lo: 59,
      tell: "The heat breaks: warm days, cool evenings and clear skies, the start of the best hiking season.",
      items: [
        ["weather", "Sunny days in the mid 80s and pleasant evenings. Hiking season is back."],
        ["birds", "Fall migration continues through the fall, and winter birds start to arrive."],
        ["wildlife", "Rattlesnakes are still active and often seen in the fall. Male tarantulas may wander across trails and roads looking for mates."],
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
        ["birds", "Winter visitors arrive, including sparrows in the desert and sandhill cranes in the grasslands to the southeast."],
        ["wildlife", "Snakes and lizards slow down and are seldom seen from now until spring."],
      ],
      safety: "It gets dark early and cools off quickly after sunset. Carry a light and a jacket, and remember Mount Lemmon is much colder than town.",
      sources: ["nwsNormals", "npsReptiles", "npsSafety"],
    },
    {
      name: "December", title: "Short days, snow on the peaks", hi: 66, lo: 41,
      tell: "Our winter: sunny days in the 60s, cold nights, and on some mornings snow on the Catalinas and Mount Lemmon.",
      items: [
        ["weather", "Cool days and cold nights; winter storms can bring gentle rain to town and snow to the mountains."],
        ["bloom", "Desert Christmas cholla is covered in red fruit, a holiday touch in the desert."],
        ["birds", "Winter birds are settled in, and the sandhill cranes at Whitewater Draw are a famous sight."],
        ["wildlife", "Reptiles are tucked away. Watch for coyotes and javelina at dawn and dusk."],
      ],
      safety: "Before driving up Mount Lemmon in winter, check the road status: snow and ice can close the highway. Dress in layers for much colder weather at the top.",
      sources: ["nwsNormals", "npsReptiles", "npsSafety"],
    },
  ];

  // Which card to open on a given date (the phone's own date).
  function monthIndex(date) { return (date || new Date()).getMonth(); }

  // Step through the year, wrapping December to January.
  function step(i, by) { return ((i + by) % 12 + 12) % 12; }

  // A short plain-text version of a card, to text or email to a visitor.
  function shareText(i) {
    const m = MONTHS[i];
    const lines = [
      "What's happening in the Sonoran Desert in " + m.name,
      m.title + ". Typical Tucson high " + m.hi + "°F, low " + m.lo + "°F.",
      "",
    ];
    m.items.forEach(([kind, text]) => lines.push("• " + text));
    lines.push("", "Safety tip: " + m.safety);
    return lines.join("\n");
  }

  const api = { VERSION, KINDS, SOURCES, MONTHS, monthIndex, step, shareText };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DSC = api;
})(typeof self !== "undefined" ? self : this);
