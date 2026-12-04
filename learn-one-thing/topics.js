// Learn One Thing Tonight: the topic library. Each topic is a two-minute read with a key idea and two questions:
// the first is asked the evening it is read, the second when it comes back a few days later (then they take turns).
// Saved progress points at the topic ids, so never change or reuse an id. New topics can go anywhere.
// In each question, "c" is the place (counted from 0) of the right answer in "a"; the app shuffles the answers.
(function (root) {
  "use strict";

  const CATS = [
    { k: "flying", n: "Flying", icon: "✈️" },
    { k: "road", n: "Truck and trailer", icon: "🚚" },
    { k: "sea", n: "Ships and the sea", icon: "⚓" },
    { k: "sky", n: "Sky and space", icon: "🌌" },
    { k: "shop", n: "Shop, home and electronics", icon: "🔧" },
    { k: "desert", n: "Tucson desert", icon: "🌵" },
    { k: "travel", n: "Norway and the rivers", icon: "🧭" },
  ];

  const TOPICS = [
    // ---------------- Truck and trailer ----------------
    {
      id: "diesel-turbo", cat: "road", title: "How a diesel turbo works",
      tie: "The diesel that pulls the fifth wheel",
      body: [
        "A turbocharger is two little fans on one shaft. One sits in the exhaust, the other in the intake. The hot exhaust leaving the engine spins the first fan, the turbine, at well over 100,000 rpm, and the shaft turns the second fan, the compressor, which crams extra air into the engine.",
        "More air means the engine can burn more fuel on each stroke, and that is more power from the same size engine. Squeezing air heats it, and hot air is thin, so on its way in the air passes through an intercooler, a radiator for intake air. The boost gauge shows how far above outside pressure the intake air is; a big diesel pickup runs around 30 psi when pulling hard.",
        "Diesels and turbos are a natural pair. A diesel has no throttle plate choking its intake, so it always moves lots of air, and its exhaust carries plenty of energy to spin the turbine. The turbo also makes up for some of the missing air on a mountain pass, which is why a turbo diesel loses less power up high than an engine without one.",
        "The catch is turbo lag: at low rpm there isn't enough exhaust to spin the turbine fast, so boost arrives a moment late. Many modern diesels, including the 6.7 liter Cummins, use a variable geometry turbo. Movable vanes around the turbine narrow the opening at low speed so the gas hits the blades faster, then open up at high speed. Those same vanes can nearly close to make an exhaust brake.",
      ],
      key: "Exhaust energy that would be wasted spins a turbine, which drives a compressor that packs more air, and so more fuel and power, into each cylinder.",
      try: "Next tow, watch the boost gauge climb as you start up a grade.",
      qs: [
        { q: "What spins a turbocharger's compressor?", a: ["Exhaust gas spinning a turbine on the same shaft", "A belt from the crankshaft", "An electric motor", "The radiator fan"], c: 0, why: "It runs on energy the exhaust would otherwise throw away. A compressor driven by a belt is a supercharger." },
        { q: "Why does the intake air go through an intercooler?", a: ["Squeezing air heats it, and cooler air is denser", "To clean dust out of the air", "To warm the engine on cold mornings", "To quiet the turbo's whistle"], c: 0, why: "Cooler air packs more oxygen into each cylinder, so the engine can burn more fuel." },
      ],
    },
    {
      id: "diesel-no-spark", cat: "road", title: "Why a diesel needs no spark plugs",
      tie: "Cold mornings at the campground",
      body: [
        "A gasoline engine mixes fuel and air, squeezes the mix moderately, and fires it with a spark. A diesel squeezes only air, and much harder: about 16 or 17 to 1 in a modern pickup engine, compared with about 10 to 1 in a gas engine.",
        "Squeezing air that hard heats it, the way a bicycle pump gets warm, only far more. By the top of the stroke the air is around 1,000°F, well above the temperature at which diesel fuel lights on its own. The injector sprays a fine mist of fuel into that hot air at tens of thousands of psi, and it starts burning almost at once. No spark needed.",
        "That's also why a diesel controls its power differently. A gas engine uses a throttle to limit the air. A diesel lets the air in freely and simply decides how much fuel to inject: less fuel, less power. It's part of why diesels sip fuel at idle and pull so well at low rpm.",
        "Cold is the diesel's weak spot. On a freezing morning the cold metal soaks heat out of the squeezed air, so it may not get hot enough to light the fuel. Many diesels have a glow plug in each cylinder; the Cummins uses a grid heater in the intake that warms the incoming air instead. The wait-to-start light is that heater doing its job. Diesel fuel itself can also thicken with wax in deep cold, which is why winter blends exist.",
      ],
      key: "A diesel squeezes air so hard that it gets hot enough to light the fuel the moment it's sprayed in.",
      try: "On a cold morning, notice how long the wait-to-start light stays on.",
      qs: [
        { q: "What lights the fuel in a diesel engine?", a: ["Air heated by being squeezed very hard", "A spark plug", "A glow plug firing on every stroke", "Hot exhaust fed back in"], c: 0, why: "Compression heats the air past the point where diesel fuel ignites by itself. Glow plugs and grid heaters only help with cold starts." },
        { q: "How does a diesel make less power when you ease off the pedal?", a: ["It injects less fuel", "It closes a throttle to let in less air", "It shuts off some cylinders", "It weakens the spark"], c: 0, why: "A diesel lets air in freely and sets its power by the amount of fuel it injects." },
      ],
    },
    {
      id: "exhaust-brake", cat: "road", title: "What an exhaust brake does",
      tie: "Long downgrades with the fifth wheel",
      body: [
        "Going downhill, a heavy truck and trailer want to speed up, and the service brakes turn that energy into heat. On a long grade the pads and rotors can get so hot that they stop gripping well, which is called brake fade. An exhaust brake gives the engine a way to soak up some of that energy instead.",
        "With your foot off the pedal, the wheels are turning the engine. Normally a diesel turns over fairly easily, because nothing chokes the air going in. An exhaust brake makes it hard work: it partly blocks the exhaust, so on every exhaust stroke the pistons have to push against built-up pressure. That back pressure slows the engine, and the engine slows the truck through the transmission.",
        "Older exhaust brakes used a butterfly valve in the exhaust pipe. On the 6.7 liter Cummins, the turbo's own movable vanes close down to make the restriction, so there's no separate valve. The transmission helps by holding a lower gear, keeping the engine at higher rpm, where the brake works best.",
        "It isn't the same as the jake brake on big rigs. A jake brake, an engine compression brake, opens the exhaust valves right at the top of the compression stroke, dumping the squeezed air before it can push the piston back down. That's the loud stutter you hear from semis. An exhaust brake is quieter and gentler, but on a pickup with a trailer it can hold speed on a moderate grade with hardly a touch of the pedal.",
      ],
      key: "An exhaust brake restricts the exhaust so the engine has to work to turn over, slowing the truck and saving the service brakes.",
      try: "On the next long downhill, note how much the exhaust brake holds before you need the pedal.",
      qs: [
        { q: "How does an exhaust brake slow the truck?", a: ["The pistons have to push against blocked exhaust", "It squeezes the brake pads harder", "It shifts the transmission to neutral", "It cuts the fuel to half the cylinders"], c: 0, why: "The back pressure makes the engine hard to turn, and the engine holds back the wheels." },
        { q: "What danger does an exhaust brake help you avoid on long grades?", a: ["Brake fade from overheated brakes", "Running out of fuel", "Turbo lag", "Overcharging the battery"], c: 0, why: "The engine takes some of the work, so the service brakes stay cool enough to grip when you need them." },
      ],
    },
    {
      id: "pin-weight", cat: "road", title: "Why pin weight matters on a fifth wheel",
      tie: "Hitching up the fifth wheel",
      body: [
        "A trailer doesn't just roll behind the truck; part of its weight presses down on the hitch. On a fifth wheel that's the pin weight, usually about 15 to 25 percent of the trailer's total weight. On a bumper-pull travel trailer the same idea is called tongue weight, typically 10 to 15 percent.",
        "That downward weight keeps the trailer stable. With too little of it, the trailer's center of gravity sits too far back, and a gust or a passing semi can start it swinging side to side, each swing feeding the next. Weight on the hitch acts like a hand holding the trailer's nose steady.",
        "A fifth wheel's big advantage is where that weight lands: in the truck bed, just ahead of the rear axle, instead of out behind the bumper. Weight hanging behind the axle acts like a lever that lifts the front wheels and lightens the steering. Over the axle, it loads the truck evenly, and the short distance from axle to pivot is why fifth wheels feel so planted and rarely sway.",
        "The flip side is that pin weight counts against the truck's payload, the weight it can carry in the cab and bed. A 12,000 lb fifth wheel might put 2,500 lb on the pin, plus the hitch itself, plus people and gear. Loading heavy things toward the front of the trailer raises pin weight; loading the back lowers it. A trip across a truck scale with and without the trailer gives the real numbers.",
      ],
      key: "Weight pressing down on the hitch keeps a trailer from swaying, and a fifth wheel puts that weight over the truck's rear axle where it does the most good.",
      try: "Next time you pass a truck scale, weigh the rig and see where the pin weight really falls.",
      qs: [
        { q: "Why does a trailer need some of its weight on the hitch?", a: ["It keeps the trailer stable and less likely to sway", "It makes the trailer brakes work", "It saves fuel", "It's only needed when parked"], c: 0, why: "With too little hitch weight the trailer's center of gravity sits too far back and it can start to sway." },
        { q: "What does loading heavy gear at the front of a fifth wheel do?", a: ["Raises the pin weight", "Lowers the pin weight", "Makes no difference", "Lightens the truck's rear axle"], c: 0, why: "Weight ahead of the trailer's axles shifts more of the load onto the pin." },
      ],
    },
    {
      id: "def", cat: "road", title: "What DEF does in a diesel",
      tie: "The blue-cap tank next to the fuel filler",
      body: [
        "Diesel engines run hot and lean, with lots of extra air. That's great for mileage but makes nitrogen oxides, called NOx, which help form smog and acid rain. Since the early 2010s, most diesel pickups in the US clean it up with selective catalytic reduction, SCR for short. DEF, diesel exhaust fluid, is what feeds it.",
        "DEF is plain stuff: urea, a simple nitrogen compound also used as fertilizer, dissolved in very pure water. The exact mix is 32.5 percent urea. A small pump sprays it into the hot exhaust ahead of a catalyst, and the heat breaks the urea down into ammonia.",
        "In the catalyst, the ammonia reacts with the NOx and turns it into plain nitrogen and water vapor, the two biggest things in the air we already breathe. The truck uses roughly 2 to 3 gallons of DEF for every 100 gallons of diesel, a bit more when towing hard.",
        "A few quirks follow from the chemistry. DEF freezes at about 12°F, so the tank has a heater and the system is built to cope with ice. It slowly breaks down when stored hot, so a jug left in a Tucson shed all summer won't keep as long as one stored cool. And if the tank runs dry, the truck limits its speed until you refill it, because the law requires the engine to stay clean.",
      ],
      key: "DEF turns into ammonia in the hot exhaust, and a catalyst uses it to change smog-making NOx into nitrogen and water.",
      try: "On the next long tow, compare how much DEF you add with how much fuel you buy.",
      qs: [
        { q: "What does the SCR system turn NOx into?", a: ["Nitrogen and water", "Carbon dioxide and soot", "Pure ammonia", "Sulfur"], c: 0, why: "Ammonia from the DEF reacts with the NOx in the catalyst, leaving nitrogen and water vapor." },
        { q: "About what temperature does DEF freeze?", a: ["12°F", "32°F", "-40°F", "It never freezes"], c: 0, why: "The urea lowers its freezing point below plain water's, to about 12°F, and the tank has a heater for colder days." },
      ],
    },

    // ---------------- Ships and the sea ----------------
    {
      id: "shanty-rhythm", cat: "sea", title: "How a shanty's rhythm matches the rope work",
      tie: "The sailors' songs behind the knots",
      body: [
        "On a big sailing ship, jobs like hoisting a heavy sail took a dozen or more men pulling on one rope. Pulling at random wastes strength; pulling together, at the same instant, moves the load. A shanty was a tool for timing that pull, led by a shantyman who sang the verses while the crew roared back the chorus.",
        "Different jobs got different shanties. Short-drag shanties were for a few quick, heavy pulls, like the last bit of tightening a sheet. In \"Haul Away Joe\" everyone hauled once, hard, on the last word: \"Way, haul away, we'll haul away, JOE!\" Halyard shanties were for hoisting sails, a longer job, with two pulls in each chorus. In \"Blow the Man Down\" the crew heaved on the strong beats, rested while the shantyman sang the next line, then heaved again.",
        "Capstan shanties were different again. The capstan was a big drum turned by men walking in a circle, pushing on bars, to raise the anchor. That's a steady march, not a jerk, so capstan songs had a long, even, walking rhythm, like \"Shenandoah\" or \"Rolling Home.\"",
        "The pause mattered as much as the pull. The rest while the shantyman sang let the men reset their grip and breathe, and a good shantyman stretched or shortened his verses to match how the work was going. Shanties were working equipment first and entertainment second; the songs sailors sang for fun in their off hours were a different kind, called forebitters.",
      ],
      key: "Shanties timed the crew's pulls: the beat said when to heave together, and each kind of job got a rhythm to match.",
      try: "Listen to \"Haul Away Joe\" and pick out the one beat where the crew would pull.",
      qs: [
        { q: "Which kind of shanty had a long, steady, walking rhythm?", a: ["A capstan shanty, for raising the anchor", "A short-drag shanty", "A halyard shanty", "A forebitter"], c: 0, why: "Men walked steadily around the capstan, so the song had to march, not jerk." },
        { q: "Why did the crew pull on particular words?", a: ["So everyone heaved at the same instant", "Because those words were the rudest", "So the mate could spot the lazy ones", "To keep bad weather away"], c: 0, why: "A dozen men pulling at once moves a load that the same men pulling at random can't." },
      ],
    },
    {
      id: "bowline", cat: "sea", title: "Why the bowline holds and still unties",
      tie: "Knots on the boat, the trailer and the tie-downs",
      body: [
        "A knot holds by friction. Wherever rope presses against rope, it resists sliding, and a good knot arranges those pressure points so that pulling harder makes them grip harder. The bowline, called the king of knots, does that with remarkably little rope.",
        "Its heart is a small loop in the standing part, the long end that takes the load, with the working end passing up through it, around the standing part, and back down through the small loop. When you load the big loop, the standing part pulls that small loop tight and pinches the working end in a nip. The harder the pull, the tighter the pinch.",
        "The clever part is that the nip never crushes itself into a jam. After a heavy load you can break the bowline's back: push the collar, the bend wrapped around the standing part, toward the loop, and the knot loosens and comes apart. Many knots jam so hard under load that they have to be cut. That's why sailors tie the bowline in mooring lines.",
        "It does have a weakness. A bowline that isn't under load, or that gets shaken and flipped around, can loosen and slip out, especially in stiff or slippery modern rope. A stopper knot on the tail, or tucking the tail back through the knot, is cheap insurance. And like any knot, it weakens the rope where it bends sharply: a rope with a bowline breaks at roughly two thirds of its full strength.",
      ],
      key: "The bowline's small loop pinches the working end tighter as the load grows, yet it never jams, so it unties after a heavy load.",
      try: "Tie a bowline, hang something heavy on it, then break its back and watch it open.",
      qs: [
        { q: "What makes a bowline easy to untie after a heavy load?", a: ["It doesn't jam; pushing the collar loosens it", "It's tied with a slip loop", "The rope stretches back", "It only ever holds light loads"], c: 0, why: "The nip grips under load but never crushes itself tight, so the knot opens once the load is off." },
        { q: "When is a bowline most likely to come undone by itself?", a: ["When it's unloaded and shaken around", "Under a very heavy steady load", "When the rope is wet", "Never"], c: 0, why: "Without a load holding the nip shut, flapping and flipping can work the knot loose. A stopper knot on the tail helps." },
      ],
    },
    {
      id: "chip-log", cat: "sea", title: "Why speed at sea is counted in knots",
      tie: "Knots on the airspeed indicator and on the ship",
      body: [
        "Before GPS, a sailor measured speed with a chip log: a flat wooden board, weighted to float upright, tied to a long line wound on a reel. Tossed over the stern, the board stayed nearly still in the water while the ship sailed away from it, pulling line off the reel.",
        "The line had knots tied in it at even spacing. One sailor let it run while another turned a small sandglass, often 28 seconds. When the sand ran out they grabbed the line and counted how many knots had gone over the rail. That count was the ship's speed in knots, and it's where the word comes from.",
        "The spacing was the clever bit. A nautical mile is about 6,076 feet and an hour is 3,600 seconds, so in 28 seconds a ship making one nautical mile per hour moves about 47 feet. The knots were tied 47 feet 3 inches apart. One knot through the hands in 28 seconds meant one nautical mile per hour; five knots meant five.",
        "That's why a knot is a speed, not a distance, and \"knots per hour\" counts the hour twice. The nautical mile itself comes from the shape of the Earth: it's about one minute of latitude. That's why navigators and pilots still use it: a distance on a chart can be measured straight off the latitude scale along the side.",
      ],
      key: "Sailors counted how many evenly spaced knots on a log line ran out in a timed half minute, and that count was the speed in nautical miles per hour.",
      try: "On a chart, measure a leg with the latitude scale: one minute of latitude is one nautical mile.",
      qs: [
        { q: "What does a speed of one knot mean?", a: ["One nautical mile per hour", "One statute mile per hour", "One knot of line per minute", "About 47 feet per second"], c: 0, why: "A knot is already a speed, so \"knots per hour\" counts the hour twice." },
        { q: "Why is the nautical mile handy for navigators?", a: ["It's about one minute of latitude, so charts measure it directly", "It's exactly 5,000 feet", "It was picked to make the math hard", "It's the same as a kilometer"], c: 0, why: "Measure a distance against the latitude scale on the chart's side and you have it in nautical miles." },
      ],
    },
    {
      id: "viking-ships", cat: "sea", title: "Why Viking longships were so fast",
      tie: "Norway, and the ships that first sailed its fjords",
      body: [
        "Viking longships were built from the outside in. Shipwrights first raised the shell, overlapping long oak planks like the boards of a clapboard house and fastening them with iron rivets, and only then fitted the ribs inside. That overlapping style is called clinker building.",
        "The result was a hull that was light, thin and flexible. Planks were often split from logs along the grain rather than sawn, which kept them strong for their thickness. In waves the whole hull could twist and give a little instead of fighting the sea and cracking, and some ribs were lashed to the planks rather than nailed, adding to the give.",
        "A long, narrow shape and a strong keel let a longship slice along under its big square sail at well over 10 knots in a good wind. Replicas built from the ships dug up at Gokstad and Skuldelev have proven that at sea. With the sail down, the crew could row in a calm or against the wind.",
        "The shallow draft was the other secret. A big warship needed only about a meter of water, so it could sail up rivers, slip into shallow bays, and run right up onto a beach. That's how raiders appeared far inland, at Paris and along the rivers of Russia, and how traders reached Constantinople. Where rivers didn't connect, a crew could even drag a smaller ship over land to the next one.",
      ],
      key: "Overlapping, riveted planks made a light, flexible hull, and a shallow draft let longships cross the sea and then sail far up rivers.",
      try: "In a photo of a Viking ship, look for the overlapping edges of the hull planks.",
      qs: [
        { q: "What is clinker building?", a: ["Overlapping the hull planks and riveting them together", "Building the frame first and nailing planks edge to edge", "Carving the hull from one log", "Covering a frame with hides"], c: 0, why: "The overlapping, riveted planks made the shell itself strong, light and flexible." },
        { q: "What let longships reach far inland?", a: ["A shallow draft that let them sail up rivers", "Wheels fitted under the hull", "Teams of horses towing them the whole way", "Deep canals the Vikings dug"], c: 0, why: "Needing only about a meter of water, a longship could go wherever a river did." },
      ],
    },

    // ---------------- Sky and space ----------------
    {
      id: "aurora", cat: "sky", title: "Why the northern lights glow",
      tie: "The Norway voyage in January",
      body: [
        "The sun constantly blows out a thin wind of charged particles, the solar wind. Earth's magnetic field turns most of it aside, but it funnels some of the particles down into the regions around the magnetic poles. Where they plunge into the upper atmosphere, the air glows. That's the aurora.",
        "The glow works like a neon sign. Fast electrons slam into oxygen and nitrogen 60 to 200 miles up and give them extra energy, and a moment later the atoms let it go as light, each kind with its own colors. The common green comes from oxygen about 60 to 150 miles up. Rare deep red comes from oxygen higher still, where the air is so thin that an atom has time to give off red light before it's bumped. Purples and blues along the bottom edge come from nitrogen.",
        "The light forms a ring around each magnetic pole called the auroral oval, at roughly 65 to 70 degrees north. Northern Norway sits right under it, which is why Tromsø is such a famous place to watch. When the sun throws out a big burst, called a coronal mass ejection, the oval brightens and swells toward the equator, and aurora can be seen much farther south, even in Arizona on rare nights.",
        "Forecasts use the Kp index, from 0 to 9, for how stirred up Earth's magnetic field is. Under the oval in Norway, even a Kp of 2 or 3 can give a good show if the sky is clear and dark. Clouds are the real enemy. The best viewing is usually from about 9 PM to 2 AM, looking north, away from lights.",
      ],
      key: "Charged particles from the sun, funneled by Earth's magnetic field, make the air high overhead glow: green and red from oxygen, purple and blue from nitrogen.",
      try: "Check tonight's Kp forecast and see how far south the auroral oval reaches.",
      qs: [
        { q: "Where does the common green aurora color come from?", a: ["Oxygen, about 60 to 150 miles up", "Nitrogen near the ground", "Sunlight reflecting off sea ice", "Ozone"], c: 0, why: "Oxygen struck by electrons gives off green light at those heights; higher up it gives red." },
        { q: "Why is northern Norway a great place to see the aurora?", a: ["It sits under the auroral oval", "It's closer to the sun", "The air there is warmer", "Its mountains reflect the light"], c: 0, why: "The oval rings the magnetic pole at about 65 to 70 degrees north, right over northern Norway." },
      ],
    },
    {
      id: "analemma", cat: "sky", title: "Why the sun traces a figure eight",
      tie: "The analemma on the e-paper display",
      body: [
        "Take a photo of the sun at exactly the same clock time every day for a year and it won't stay put. It wanders up and down and a little side to side, tracing a lopsided figure eight called the analemma.",
        "The up-and-down part is the seasons. Earth's axis is tilted about 23.4 degrees, so the noon sun is high in June and low in December. In Tucson, at about 32 degrees north, the noon sun stands about 81 degrees above the horizon at the June solstice and only about 34 degrees at the December solstice.",
        "The side-to-side part is the equation of time: sundial time and clock time drift apart during the year, for two reasons. Earth's orbit is an ellipse, and in early January, when we're closest to the sun, Earth moves fastest, so the sun seems to fall behind the clock. And because of the tilt, the sun's yearly path is slanted against the equator, so its daily eastward drift counts for less near the equinoxes and more near the solstices. Added together, they make a sundial run up to about 16 minutes fast in early November and about 14 minutes slow in mid-February.",
        "The fast-moving January stretch is also why the figure eight is lopsided: its winter loop is bigger than its summer loop. And it's why the earliest sunset of the year comes in early December, about two weeks before the shortest day, while the latest sunrise waits until early January.",
      ],
      key: "The tilt of Earth's axis moves the sun up and down through the year, and the equation of time pushes it ahead of or behind the clock; together they draw a figure eight.",
      try: "Note tonight's sunset time and again in a week: in early December sunsets are at their earliest, even though the shortest day comes later.",
      qs: [
        { q: "What makes the up-and-down part of the analemma?", a: ["The tilt of Earth's axis, which makes the seasons", "The Moon's pull", "Daylight saving time", "A wobble in the sun itself"], c: 0, why: "The tilt raises the noon sun in summer and lowers it in winter." },
        { q: "Why does the earliest sunset come before the shortest day?", a: ["The equation of time shifts sun time against clock time", "The clocks change in November", "The air bends light more in winter", "It doesn't; they fall on the same day"], c: 0, why: "In December, solar noon is moving later each day by the clock, so sunsets bottom out early while sunrises keep getting later." },
      ],
    },
    {
      id: "contrails", cat: "sky", title: "Why contrails form some days and not others",
      tie: "Looking up from the ramp",
      body: [
        "A contrail is a cloud an airplane makes. Burning jet fuel produces a lot of water vapor, about a pound and a quarter of water for every pound of fuel. Out the back of the engine, that hot, wet exhaust mixes with frigid air at cruising altitude, often colder than -40°, and the water condenses and freezes almost instantly into ice crystals. Soot in the exhaust gives the crystals something to form on.",
        "Whether you see one depends on the air the plane flies through, not on the plane. The air has to be cold enough, usually colder than about -40°, for the mix of exhaust and air to reach saturation. That's why contrails form high up, and almost never at the altitudes a light airplane flies.",
        "How long it lasts depends on humidity. If the air up there is dry, the ice crystals turn back into vapor within seconds and the trail stays short, only a few wingspans long. If the air is already near saturation with respect to ice, the crystals keep growing, and the trail can spread for an hour or more into sheets of cirrus. A sky crisscrossed with long trails is a hint that moisture is moving in up high, sometimes ahead of a weather system.",
        "Forecasters predict contrails with a rule called the Schmidt–Appleman criterion, which compares the temperature and humidity at altitude with what the engine puts out. Militaries cared because a contrail gives away a plane's position. Climate scientists care because long-lived contrails trap heat, especially at night.",
      ],
      key: "Contrails are ice clouds made from engine water vapor in very cold air, and they last only when the air at that height is already humid.",
      try: "Next clear day, compare short trails with long ones; long, spreading trails mean moist air aloft.",
      qs: [
        { q: "Where does most of the water in a contrail come from?", a: ["The engine burning fuel", "Clouds the plane flew through", "Ice coming off the wings", "The airplane's water tanks"], c: 0, why: "Burning a pound of jet fuel makes about a pound and a quarter of water vapor." },
        { q: "Why do some contrails last an hour while others vanish in seconds?", a: ["It depends on how humid the air is at that height", "Newer engines make longer trails", "Bigger planes always make longer trails", "It depends only on the time of day"], c: 0, why: "In dry air the ice crystals vaporize at once; in moist air they keep growing and spread." },
      ],
    },
    {
      id: "blue-sky", cat: "sky", title: "Why the sky is blue and sunsets are red",
      tie: "Desert sunsets",
      body: [
        "Sunlight looks white but carries every color. On its way through the air it bumps into nitrogen and oxygen molecules, which are far smaller than a wavelength of light. Particles that tiny scatter short wavelengths much more than long ones: blue light gets scattered several times more strongly than red.",
        "So as sunlight crosses the sky, blue is bounced around in every direction, and wherever you look away from the sun you see that scattered blue. This is called Rayleigh scattering, after the British physicist who worked it out in the 1870s. Violet scatters even more than blue, but sunlight has less of it and our eyes are less sensitive to it, so the sky looks blue rather than purple.",
        "At sunrise and sunset the light reaches you at a low angle, crossing many times more air than at noon. By the time it arrives, most of the blue has been scattered out along the way, and what's left is orange and red. Dust and smoke add to the effect, which is why sunsets after a dust storm or a wildfire can glow deep red.",
        "Clouds are white for the opposite reason. Their water droplets are much bigger than a wavelength, and big particles scatter all colors about equally. Higher up, the sky turns darker blue and then black, because there's less and less air to scatter anything. Astronauts on the Moon stood under a black sky at midday.",
      ],
      key: "Air molecules scatter blue light much more than red, so the sky looks blue; at sunset the long path through the air scatters the blue away and leaves the reds.",
      try: "At sunset, look at the sky opposite the sun: it's often pink, lit by the reddened light.",
      qs: [
        { q: "Why is the sky blue?", a: ["Air molecules scatter blue light more than red", "It reflects the oceans", "Ozone is blue", "Sunlight is mostly blue"], c: 0, why: "Tiny molecules scatter short wavelengths far more strongly, so scattered blue fills the sky." },
        { q: "Why are clouds white instead of blue?", a: ["Their droplets are big and scatter all colors about equally", "They contain salt", "They're colder than the air around them", "They reflect the ground"], c: 0, why: "Particles much bigger than a wavelength don't favor any color, so the scattered light stays white." },
      ],
    },
    {
      id: "moon-face", cat: "sky", title: "Why we always see the same side of the Moon",
      tie: "Moonlit nights on the deck or at the campsite",
      body: [
        "The Moon turns on its axis exactly once for each trip around Earth, about every 27.3 days. Because the two match, the same side always faces us. People sometimes say the Moon doesn't spin, but it does: walk around a chair while always facing it, and by the time you're back where you started you've turned all the way around once.",
        "The match is no coincidence. Earth's gravity pulls a little harder on the Moon's near side than its far side, stretching it into a slight football shape. Long ago, when the Moon spun faster, those bulges kept getting dragged out of line, and Earth's pull on them acted like a brake. The spin slowed until the bulges stayed pointed at Earth. This is called tidal locking, and most big moons in the solar system are locked to their planets.",
        "It works both ways. The Moon raises tides on Earth and slowly brakes Earth's spin too, lengthening our day by roughly two thousandths of a second per century. The spin Earth loses pushes the Moon outward about an inch and a half a year, measured by bouncing lasers off reflectors the Apollo astronauts left behind.",
        "We actually see a bit more than half. The Moon's orbit is slightly oval and tilted, so over a month it seems to rock and nod a little, called libration, letting us peek around the edges; over time we see about 59 percent of its surface. The far side isn't dark, by the way. It gets as much sunlight as the near side. It was simply unseen until a Soviet probe photographed it in 1959.",
      ],
      key: "The Moon spins once per orbit because Earth's gravity braked it into a tidal lock, so one face always points at us.",
      try: "Find the dark patch of the Sea of Tranquility; it sits in the same place every time you look.",
      qs: [
        { q: "Why do we always see the same side of the Moon?", a: ["It spins once per orbit, locked by Earth's gravity", "It doesn't spin at all", "Earth blocks our view of the far side", "The far side is always dark"], c: 0, why: "Earth's pull on the Moon's tidal bulges slowed its spin until it matched its orbit." },
        { q: "About how much of the Moon's surface can we see over time?", a: ["About 59 percent", "Exactly 50 percent", "About 25 percent", "All of it"], c: 0, why: "Libration, the Moon's slight rocking and nodding, lets us see a little around the edges." },
      ],
    },

    // ---------------- Flying ----------------
    {
      id: "lift", cat: "flying", title: "How a wing really makes lift",
      tie: "Every takeoff in the RV",
      body: [
        "A popular explanation says air over the curved top of a wing travels farther, so it must go faster to meet the air underneath at the trailing edge. But the air doesn't have to meet up again, and it doesn't: air over the top reaches the trailing edge well before the air underneath. The equal-transit story is a myth, even though it shows up in old textbooks.",
        "The real picture has two halves that are the same physics seen two ways. A wing meets the air at a slight angle, the angle of attack, and its shape and angle turn the passing air downward. Pushing air down means the air pushes the wing up, Newton's third law. Behind every airplane in flight is a big, steady stream of air moving down, the downwash.",
        "The other half is pressure. To bend the airflow around the curved top, the pressure above the wing must be lower than the surrounding air, and the air there speeds up, which is what Bernoulli's equation describes. Below the wing the pressure is slightly higher. That difference across the whole wing area adds up to lift. Turning the air down and lowering the pressure on top aren't rival theories; they're the same event.",
        "That's why angle of attack matters so much. More angle turns more air and makes more lift, up to a point. Past the critical angle, roughly 15 to 18 degrees for a typical light airplane wing, the air can no longer follow the curved top. It breaks away into turbulence, lift drops sharply, and the wing stalls, at any airspeed. Flaps let a wing turn more air at a lower speed, which is why they shorten landings.",
      ],
      key: "A wing makes lift by turning air downward, which shows up as lower pressure on top and higher pressure below.",
      try: "On your next flight, notice how much more nose-up attitude slow flight needs: more angle of attack for the same lift.",
      qs: [
        { q: "What's wrong with the \"equal transit time\" explanation of lift?", a: ["The air over the top doesn't meet the bottom air; it gets there first", "Air over the top is actually slower", "Wings are flat on top", "Lift comes only from the engine"], c: 0, why: "Nothing requires the two flows to meet again, and measurements show the top flow arrives well ahead." },
        { q: "What happens when a wing passes its critical angle of attack?", a: ["The airflow breaks away and the wing stalls", "Lift doubles", "The wing makes more lift at any speed", "The engine quits"], c: 0, why: "Past the critical angle the air can't follow the top surface, so lift falls off sharply, at any airspeed." },
      ],
    },
    {
      id: "density-altitude", cat: "flying", title: "Why a hot day makes the runway shorter",
      tie: "Summer departures from Tucson",
      body: [
        "An airplane doesn't care about the altitude on the chart; it cares how thick the air is. Density altitude is the height in the standard atmosphere where the air would be as thin as the air you actually have. Hot air is thinner than cool air, so on a hot day the airplane behaves as if the airport were much higher.",
        "Tucson's airport sits at about 2,600 feet, where a standard day would be about 50°F. On a 105°F July afternoon the density altitude is roughly 6,300 feet. The airplane takes off and climbs as if it were at a mountain airport, without having moved an inch.",
        "Thin air hits performance three ways at once. The wing needs a higher true airspeed to make the same lift, so the takeoff roll is longer, even though the airspeed indicator, measuring the same thin air, reads normal. An engine without a turbo breathes less air and makes less power, roughly 3 percent less for every 1,000 feet. And the propeller bites thinner air, so it makes less thrust. Together, the takeoff can take half again as much runway, and the climb is much weaker.",
        "Humidity makes it a little worse, because water vapor is lighter than the dry air it replaces. That's why desert pilots like to fly early in the morning in summer, before the heat builds, and why the POH gives takeoff distances for a range of temperatures, not just one.",
      ],
      key: "Heat makes air thinner, so on a hot day the airplane performs as if the field were thousands of feet higher: a longer roll, less power and a weaker climb.",
      try: "Work out today's density altitude: add about 120 feet for every degree Celsius above standard.",
      qs: [
        { q: "What does a high density altitude do to a takeoff?", a: ["A longer takeoff roll and a weaker climb", "A shorter takeoff roll", "More engine power", "Nothing, if the runway is long"], c: 0, why: "Thin air means less lift at a given true airspeed, less engine power and less prop thrust." },
        { q: "Why does humidity raise density altitude a little?", a: ["Water vapor is lighter than the dry air it replaces", "Water droplets add drag", "Humid air is colder", "It doesn't"], c: 0, why: "A water molecule weighs less than the nitrogen and oxygen it pushes aside, so humid air is less dense." },
      ],
    },
    {
      id: "harrier-hover", cat: "flying", title: "How a Harrier hovers",
      tie: "Explaining the Harrier to the grandkids",
      body: [
        "Most jets point all their thrust straight back. The Harrier's Pegasus engine sends its thrust out through four swiveling nozzles, two on each side of the fuselage. The front pair blow cool air from the engine's big fan; the rear pair blow the hot exhaust from the core. A lever beside the throttle rotates all four together, from straight back for normal flight to straight down, and even a little forward to slow down.",
        "To hover, the nozzles point down and the engine has to push harder than the airplane weighs: more than 20,000 pounds of thrust in the later versions. With the four nozzles spaced around the center of gravity, the jet balances like a table on four legs. Near the ground, hot exhaust can circle back into the intakes and rob power, and every pound of fuel and degree of heat counts against what it can lift.",
        "In a hover the wings and tail make no lift, and the control surfaces have no airflow to work with. So the Harrier has reaction controls: small nozzles in the nose, the tail and each wingtip, fed with high-pressure air bled from the engine. Moving the stick and rudder pedals opens these puffers, nudging the nose up or down, rolling the wings or swinging the tail, just as the normal controls would in flight.",
        "The trickiest part is the transition between hover and wingborne flight, when the wings carry only part of the load. Pilots also learned to swivel the nozzles in forward flight, called viffing, to slow down suddenly or tighten a turn. And a short rolling takeoff, with the nozzles partly down, lets the wings add lift, so the jet can carry far more than in a pure vertical takeoff. That's why it usually launched that way from ships.",
      ],
      key: "Four swiveling nozzles point the engine's thrust down to hover, and puffers of engine air steer the jet when the wings can't.",
      try: "Watch a slow-motion video of a Harrier hover and look for the reaction controls working.",
      qs: [
        { q: "How is a Harrier steered in a hover?", a: ["Small nozzles in the nose, tail and wingtips puff engine air", "With its normal ailerons and elevator", "With gyroscopes in the wings", "With a small tail rotor"], c: 0, why: "With no airflow over the controls, bleed air from the engine does the steering." },
        { q: "Why did Harriers usually make a short rolling takeoff instead of a vertical one?", a: ["Wing lift plus thrust lets it carry much more weight", "Vertical takeoffs weren't allowed at sea", "The nozzles couldn't point straight down", "It saved the tires"], c: 0, why: "Even a short roll gives the wings airspeed, and their lift adds to the engine's thrust." },
      ],
    },
    {
      id: "constant-speed-prop", cat: "flying", title: "How a constant-speed prop holds its rpm",
      tie: "The blue knob",
      body: [
        "A fixed-pitch prop is like a car stuck in one gear: its blade angle is a compromise between climbing and cruising. A constant-speed prop changes its blade angle in flight, so the engine can run at the rpm you choose while the prop takes a bigger or smaller bite of air.",
        "The brain is the governor, mounted on the engine. Inside it, two small flyweights spin with the engine. If rpm rises, they fling outward; if rpm drops, they sag in. They move a small valve that sends engine oil into or out of the propeller hub, and in the hub that oil moves a piston that twists the blades.",
        "Say you're in cruise and lower the nose. Speed builds, the prop starts to spin faster, the flyweights move out, and the governor coarsens the pitch, a bigger bite, until rpm is back where you set it. Pull up into a climb and the reverse happens. The blue knob sets the target rpm by changing the spring pressure on the flyweights, and the throttle now sets manifold pressure, which, with rpm, sets the engine's power.",
        "For takeoff you want the knob full forward: fine pitch and high rpm, like first gear, so the engine can make full power. In cruise you pull it back to a lower rpm for a quieter, more efficient prop. The old rule was to reduce manifold pressure before rpm, and raise rpm before manifold pressure, to avoid a big throttle setting at low rpm. Engine makers are less strict today; the POH has the settings.",
      ],
      key: "A governor's spinning flyweights sense rpm and send oil to the hub to twist the blades, keeping the rpm where you set it.",
      try: "In cruise, watch the rpm hold steady as you lower the nose and speed builds.",
      qs: [
        { q: "What senses rpm in a propeller governor?", a: ["Spinning flyweights", "An electric sensor in the panel", "The pilot's ear", "The pitot tube"], c: 0, why: "The flyweights fling out or sag in with rpm and move the valve that sends oil to the hub." },
        { q: "With a constant-speed prop, which control mainly sets manifold pressure?", a: ["The throttle", "The prop knob", "The mixture", "The trim wheel"], c: 0, why: "The prop knob sets rpm; the throttle sets manifold pressure." },
      ],
    },
    {
      id: "carrier-wire", cat: "flying", title: "Why carrier pilots add full power to land",
      tie: "The view from the LSO platform",
      body: [
        "On a carrier, a jet lands at roughly 130 to 150 knots and stops in about 300 feet. It does it by snagging a steel cable, an arresting wire, with a hook on its tail. Most carriers today have three wires across the landing area, about 40 feet apart; older ships had four.",
        "Here's the part that surprises people: the moment the wheels touch, the pilot pushes the throttles to full power. If the hook misses every wire, called a bolter, the jet needs flying speed right away to get airborne again before it runs off the end of the angled deck. If the hook catches, the arresting gear absorbs the energy and stops the jet anyway, full power and all.",
        "Pilots aim for the target wire, the 3 on a four-wire ship and the 2 on a three-wire ship, by flying a steady glide slope of about 3.5 degrees right to the deck. They don't flare like a land pilot, which would float the jet past the wires. The meatball, a light on the left side of the deck, shows whether they're high or low, and the Landing Signal Officer watches every pass, talks to the pilot and grades it.",
        "The arresting engines below deck are giant shock absorbers. As the wire pays out, fluid is forced through an adjustable opening that brakes it smoothly, and the setting is changed for each aircraft's weight so the wire neither breaks nor stops the jet too hard. The newest carriers use electric motors instead. Either way, the stop is violent: the crew is thrown forward into their straps.",
      ],
      key: "Carrier jets go to full power at touchdown so they can fly away if the hook misses; if it catches, the arresting gear stops them anyway.",
      try: "Watch a carrier landing video and listen for the engines winding up right at touchdown.",
      qs: [
        { q: "Why do carrier pilots go to full power at touchdown?", a: ["So they can fly off again if the hook misses", "To dig the hook into the deck", "To stretch the wire", "To stop faster"], c: 0, why: "A bolter needs flying speed at once; if the hook catches, the arresting gear wins anyway." },
        { q: "Why don't carrier pilots flare before touchdown?", a: ["A flare would float the jet past the wires", "The deck is too short to see", "Flaring breaks the hook", "The LSO forbids it only at night"], c: 0, why: "Flying the glide slope all the way to the deck puts the hook among the wires." },
      ],
    },
    {
      id: "compass-errors", cat: "flying", title: "Why the magnetic compass fibs in turns",
      tie: "The whiskey compass on the panel",
      body: [
        "The whiskey compass is a magnet floating in fluid, free to swing, and it lines up with Earth's magnetic field. But that field doesn't run level. Over most of the US it dips steeply toward the ground, about 60 degrees in Arizona and steeper farther north. The compass card is weighted to stay level, but the dip still tugs at it.",
        "In a turn the card banks with the airplane, and the downward pull of the field swings it off. The Northern Hemisphere memory aid is UNOS: Undershoot North, Overshoot South. Turning to a northerly heading, roll out before the compass reaches it; turning to a southerly heading, let it go past. Turns through east and west show little error.",
        "Speed changes fool it too, because the card's weight sits below its pivot and swings like a pendulum. The aid is ANDS: Accelerate North, Decelerate South. On an east or west heading, speeding up makes the compass show a turn toward north, and slowing down, toward south. That's why you read it only in steady, level, unaccelerated flight.",
        "On top of that there's variation, the angle between true north and magnetic north, about 9 or 10 degrees east around Tucson, and deviation, the error from the airplane's own magnetic fields: steel, wiring and radios. Deviation is measured and written on the card beside the compass. With all that, it's no wonder pilots fly by the heading indicator and use the compass only to check it in straight and level flight.",
      ],
      key: "Because Earth's magnetic field dips toward the ground, the compass leads or lags in turns (Undershoot North, Overshoot South) and swings when you speed up or slow down (Accelerate North, Decelerate South).",
      try: "In level flight heading east, add power and watch the compass swing toward north.",
      qs: [
        { q: "Turning to a heading of north in the Northern Hemisphere, when do you roll out by the compass?", a: ["Before it reaches north (undershoot)", "After it passes north (overshoot)", "Exactly at north", "It doesn't matter"], c: 0, why: "UNOS: Undershoot North, Overshoot South." },
        { q: "What does the compass show when you accelerate on an easterly heading?", a: ["A turn toward north", "A turn toward south", "No change", "It spins in circles"], c: 0, why: "ANDS: Accelerate North, Decelerate South." },
      ],
    },
    {
      id: "magnetos", cat: "flying", title: "Why an airplane engine has two magnetos",
      tie: "The mag check at runup",
      body: [
        "A magneto is a small generator and ignition coil in one box, turned by the engine. A spinning magnet inside builds current in a coil, and at just the right moment a set of points breaks the circuit; the collapsing field makes a high-voltage spark that goes to the spark plugs. The key point: it makes its own electricity. Switch off the master and lose the alternator, and a magneto keeps firing.",
        "That's the safety idea behind aircraft piston engines. Engines like the Lycomings in many RVs have two independent ignitions and two spark plugs in every cylinder, one plug fed by each. If one fails, the other still fires every cylinder. Many homebuilders replace one or both mags with electronic ignition, which needs electrical power but gives a hotter, better-timed spark.",
        "Two plugs also help the engine run better. Aircraft cylinders are big, and a flame lit from two sides burns through the charge faster and more evenly. On one plug, the burn takes longer, peak pressure comes later, and the engine makes a little less power. That's exactly what the mag check at runup looks for.",
        "At runup rpm, switching to one ignition should drop the rpm a little: for a Lycoming, no more than 175 rpm, with the two drops within about 50 rpm of each other. No drop at all can mean the switch isn't grounding that mag, which means it's live even with the key off. That's why you treat every propeller as if it could start.",
      ],
      key: "Magnetos make their own spark power, and two ignitions, each firing its own plug in every cylinder, give a backup and a faster, more even burn.",
      try: "At the next runup, note how much rpm each side drops, and how close the two drops are.",
      qs: [
        { q: "Why does a magneto keep working if the airplane's electrical system fails?", a: ["It makes its own electricity from a spinning magnet", "It has its own battery", "It runs on fuel pressure", "It doesn't; the engine stops"], c: 0, why: "The magnet and coil inside generate the spark with no help from the battery or alternator." },
        { q: "What can no rpm drop at all on the mag check mean?", a: ["The switch isn't grounding that mag, so the prop could be live", "The engine is perfectly healthy", "The prop governor is broken", "The mixture is too rich"], c: 0, why: "Switching to one mag should drop rpm a little; none means the other may never really switch off." },
      ],
    },
    {
      id: "gps", cat: "flying", title: "How GPS knows where you are",
      tie: "The moving map in the panel",
      body: [
        "Each GPS satellite carries extremely accurate atomic clocks and constantly broadcasts its position and the exact time. Your receiver, in the phone or the panel, sends nothing; it just listens. The signal travels at the speed of light, so if the receiver knows when a signal left and when it arrived, it knows how far away that satellite is.",
        "One distance puts you somewhere on a huge sphere around one satellite. Distances from three narrow it to a point. But a receiver's clock is far too cheap to time things to a few billionths of a second, and at light speed, one millionth of a second of clock error is about 1,000 feet of position error. So the receiver uses a fourth satellite and solves for its own clock error along with latitude, longitude and altitude. That's why it needs at least four in view.",
        "Einstein matters too. The satellites move fast, which slows their clocks a little, and they sit higher in Earth's gravity, which speeds them up more. The net effect is about 38 millionths of a second a day fast. Left alone, that would add up to about 6 miles of error per day, so the satellite clocks are set to tick slightly slow before launch.",
        "Plain GPS is good to a few meters. Aviation receivers add WAAS: ground stations at surveyed spots measure the errors caused by the atmosphere and the satellites, and other satellites broadcast corrections, bringing accuracy to a meter or two, good enough for approaches with vertical guidance like LPV.",
      ],
      key: "GPS works out its distance to each satellite from how long the signal takes to arrive, and a fourth satellite lets it correct its own clock.",
      try: "On the GPS status page, count how many satellites are in use.",
      qs: [
        { q: "Why does a GPS receiver need at least four satellites?", a: ["The fourth lets it solve for its own clock error", "One for each point of the compass", "Three are always spares", "The fourth gives the time zone"], c: 0, why: "Three distances fix a point only if the receiver's clock is perfect; the fourth fixes the clock." },
        { q: "How do GPS satellite clocks compare with clocks on the ground?", a: ["They'd gain about 38 microseconds a day, so they're set slow", "They run exactly the same", "They lose an hour a year", "Satellites don't carry clocks"], c: 0, why: "Relativity makes them run fast, so they're adjusted before launch." },
      ],
    },

    // ---------------- Shop, home and electronics ----------------
    {
      id: "epaper", cat: "shop", title: "How e-paper keeps a picture with no power",
      tie: "The 7.5 inch panel on the Pico",
      body: [
        "An e-paper panel, like the one in an e-reader or the Waveshare boards, doesn't glow. It's made of millions of microscopic capsules, each narrower than a hair, filled with clear fluid and tiny particles: white ones carrying one electric charge and black ones carrying the opposite charge.",
        "Electrodes above and below each capsule set the picture. Put a voltage one way and the white particles rush to the top, so you see white; reverse it and the black come up. The trick is that once moved, the particles stay put. With the power off, the picture just sits there. That's called being bistable, and it's why an e-paper sign can run for months on a battery.",
        "The downsides come from the same physics. Moving particles through fluid takes time, so a full refresh takes a second or more, with that black-and-white flashing as the driver shakes the particles loose to clear ghosts of the last picture. Cold slows them further, and most panels aren't meant to update below freezing. Three-color panels with red particles refresh even more slowly, often 15 seconds or more.",
        "Because the panel reflects light like paper instead of shining, it's easy to read in bright sun and needs a lamp at night. And because the panel, not the microcontroller, holds the picture, the Pico can sleep between updates. The makers do suggest putting the panel to sleep after each update and refreshing it at least once a day, so no image sits too long.",
      ],
      key: "E-paper moves charged black and white particles inside tiny capsules, and they stay where they're put, so the picture lasts with no power at all.",
      try: "Unplug the Pico and notice that the picture stays on the panel.",
      qs: [
        { q: "Why does an e-paper picture stay when the power is off?", a: ["The charged particles stay where they were moved", "A small battery in the panel keeps it lit", "The microcontroller keeps redrawing it", "It's printed with real ink"], c: 0, why: "E-paper is bistable: the particles need power to move, not to stay." },
        { q: "Why does e-paper flash black and white during a full refresh?", a: ["The driver shakes the particles to clear ghosts of the old picture", "It's testing for dead pixels", "A backlight is warming up", "It's a low-battery warning"], c: 0, why: "Driving the particles back and forth wipes the old image so it doesn't leave a faint ghost." },
      ],
    },
    {
      id: "copper-anneal", cat: "shop", title: "Why copper wire stiffens as you bend it",
      tie: "Copper wire art",
      body: [
        "Bend a copper wire back and forth and it gets noticeably stiffer, then eventually cracks. That's work hardening. A metal is made of tiny crystals, and inside them, rows of atoms can slip past each other along flaws called dislocations. That slipping is what lets copper bend instead of snapping.",
        "Every bend creates more dislocations, and they tangle with each other like a traffic jam. Tangled dislocations can't move easily, so the metal resists further bending: it's harder and springier. Keep going and the metal runs out of ways to stretch, and a crack starts, usually right at the sharpest bend.",
        "Annealing resets it. Heat copper to a dull red glow, roughly 700 to 1,200°F, and the atoms get enough energy to rearrange into fresh crystals with few dislocations. The wire becomes soft again. Unlike steel, copper doesn't harden when it's quenched, so you can cool it in water right away, which also helps knock off some of the black scale.",
        "For wire art, that means you can choose. Dead-soft wire is easy to shape but sags; a few deliberate bends, or stretching it a little, make a finished piece hold its shape better. If a long, complicated piece starts fighting you, anneal it and carry on. Wire sold as half hard bends more predictably for crisp corners.",
      ],
      key: "Bending tangles up the defects in copper's crystals and makes it stiffer; heating it to a dull red lets fresh crystals grow and softens it again.",
      try: "Bend a scrap of wire back and forth a few times and feel how much stiffer it gets.",
      qs: [
        { q: "Why does copper wire stiffen as you work it?", a: ["Tangled defects in its crystals stop them from slipping", "It cools down", "It picks up oxygen", "The wire gets thinner"], c: 0, why: "Each bend adds dislocations, and once they tangle, the crystals can't slip easily." },
        { q: "After heating copper to anneal it, what happens if you quench it in water?", a: ["It stays soft", "It turns brittle like hardened steel", "It turns gold", "It shrinks a lot"], c: 0, why: "Copper isn't hardened by quenching the way steel is, so quick cooling is fine." },
      ],
    },
    {
      id: "pwm", cat: "shop", title: "How a microcontroller dims an LED",
      tie: "The ESP32 and Pico LED projects",
      body: [
        "A pin on a microcontroller like an ESP32 or a Pico can really do only two things: switch fully on, at 3.3 volts, or fully off. So how does an LED fade smoothly? It's switched on and off very fast, hundreds or thousands of times a second, and the share of time it spends on sets the brightness. That's called pulse width modulation, or PWM.",
        "The share of time on is the duty cycle. A 50 percent duty cycle means on half the time; 10 percent means a short blip on and off for the rest. Your eye can't follow flicker that fast, so it averages it, and the LED looks dimmer. Motors and heaters average it too, which is why PWM also controls fan speed and soldering iron heat, with almost no energy wasted in the switch.",
        "There's a twist: your eye isn't linear. Going from 10 to 20 percent looks like a big jump, while 80 to 90 percent barely changes. So smooth fades use a curve, called gamma correction, that spends more of the steps at the dim end. Addressable LEDs such as WS2812 strips have a tiny PWM controller built into each LED for red, green and blue, set by the data sent down the strip.",
        "Speed matters too. Too slow, say under 100 times a second, and you'll see flicker, especially out of the corner of your eye or in a phone video. The ESP32 has dedicated LED PWM hardware that runs on its own at a chosen frequency and resolution, so the processor just sets a number and gets on with its work.",
      ],
      key: "PWM dims an LED by switching it fully on and off very fast; the share of time spent on, the duty cycle, sets how bright it looks.",
      try: "Film a dimmed LED in slow motion with the phone and you may catch it flickering.",
      qs: [
        { q: "How does PWM make an LED look half as bright?", a: ["It switches it fully on and off very fast", "It lowers the voltage to half", "It turns off half of the LED", "It adds a resistor"], c: 0, why: "On half the time, off half the time, too fast to see: the eye averages it." },
        { q: "Why do smooth LED fades use a curve (gamma correction)?", a: ["The eye notices changes much more at the dim end", "LEDs get hot at full power", "It saves memory", "The chip can't count past 50"], c: 0, why: "Our sense of brightness isn't linear, so the steps are crowded toward the dim end." },
      ],
    },
    {
      id: "print-layers", cat: "shop", title: "Why a 3D print breaks along its layers",
      tie: "Printing brackets and parts",
      body: [
        "A filament printer builds a part from hot plastic laid down one line at a time, each layer on top of the last. Each new line melts into its neighbors and into the cooling layer below. But the bond between layers is never quite as strong as the plastic within a layer, so printed parts are strongest along the layers and weakest across them.",
        "The weak spot is timing. When a new layer lands, the one below has already cooled. The hot plastic has only a moment to warm the surface below enough for its long molecules to wiggle across the boundary and tangle together. Where they tangle well the bond is strong; where they don't, there's a seam. Pulled across the layers, a part can be half as strong as when pulled along them, or worse.",
        "That's why print orientation is a design decision. A hook printed standing up will snap at a layer line under load; the same hook printed lying on its side has layers running along its curve and is much stronger. Lay the layers along the direction of the main force.",
        "Settings help too. A hotter nozzle and less cooling fan give layers more time to fuse, especially with tougher materials like PETG and ABS. More perimeters and thicker walls add strength more effectively than more infill. And materials differ: PLA is stiff and easy to print but starts to soften at around 140°F, so it's a poor choice for anything left in a hot car or a summer hangar.",
      ],
      key: "Printed layers bond to each other less strongly than the plastic within a layer, so parts are weakest across layer lines; orient them so the load runs along the layers.",
      try: "Snap a scrap print and look at where it broke: almost always between layers.",
      qs: [
        { q: "Where is a 3D printed part usually weakest?", a: ["Between layers", "In the middle of a layer", "In the infill", "Only in the first layer"], c: 0, why: "Each layer lands on plastic that has already cooled, so the bond between them is the weak link." },
        { q: "Why is PLA a poor choice for parts in a hot hangar?", a: ["It softens at around 140°F", "It soaks up too much water", "It's too heavy", "It conducts electricity"], c: 0, why: "A summer hangar or a parked car can easily pass PLA's softening point." },
      ],
    },
    {
      id: "rivets", cat: "shop", title: "How a solid rivet holds",
      tie: "Building the RV",
      body: [
        "A solid aircraft rivet starts as a soft aluminum pin with a factory head on one end. You push it through a drilled hole in two or more sheets, then hammer the plain end with a rivet gun against a bucking bar, or squeeze it, until it mushrooms into a second head, the shop head.",
        "Two things happen as it's driven. The shank swells to fill the hole snugly, so there's no slop for the sheets to slide around. And the two heads clamp the sheets together. In an airplane most rivets carry their load in shear: the sheets try to slide past each other, and the rivet's shank resists being cut sideways.",
        "The shop head has a recipe. For the common AN470 and AN426 rivets, a good shop head is about 1.5 times the rivet's diameter across and about half a diameter tall. Rivet length is chosen so that about 1.5 diameters of shank stick out before driving. Too short and the shop head is skimpy; too long and it bends over, or clinches.",
        "The alloy matters. The common 2117-T4 \"AD\" rivets, marked with a dimple on the head, can be driven straight from the box. Stronger 2017 and 2024 rivets, the D and DD, harden at room temperature so quickly after heat treatment that they used to be kept in a freezer to stay soft enough to drive: the famous icebox rivets. A rivet gauge checks each shop head, and one that's too flat, tilted or cracked gets drilled out and redone.",
      ],
      key: "A driven rivet swells to fill its hole and clamps the sheets between its heads, carrying the load in shear; a good shop head is 1.5 diameters wide and half a diameter tall.",
      try: "Measure a shop head with calipers: is it about 1.5 times the rivet's diameter across?",
      qs: [
        { q: "What size should a good shop head be?", a: ["About 1.5 diameters wide and half a diameter tall", "The same as the factory head", "2 diameters wide and 1 diameter tall", "As flat as possible"], c: 0, why: "That's the standard check for AN470 and AN426 rivets, done with a rivet gauge." },
        { q: "How do most rivets in an airplane carry their load?", a: ["In shear, resisting the sheets sliding past each other", "In tension, holding the heads apart", "With glue under the heads", "By friction alone"], c: 0, why: "Rivets are strongest sideways, so joints are designed to load them in shear." },
      ],
    },
    {
      id: "heat-pump", cat: "shop", title: "How a heat pump gets heat from cold air",
      tie: "The house and the RV's air conditioner",
      body: [
        "A heat pump doesn't make heat; it moves it, the same way a refrigerator moves heat out of the food and into your kitchen. An air conditioner is a heat pump running one way. A home heat pump can run either way: cooling the house in summer and heating it in winter.",
        "The trick is a refrigerant that boils at very low temperatures. Running through the outdoor coil at low pressure, it's colder than even winter air, so it soaks up heat from that air and boils into a gas. The compressor then squeezes the gas, which makes it much hotter, hot enough that in the indoor coil it gives its heat to the house air and condenses back into liquid. An expansion valve drops its pressure, and the cycle starts again.",
        "Even 30°F air has plenty of heat to give: anything above absolute zero holds some. A heat pump typically moves 2 to 4 units of heat into the house for each unit of electricity it uses, where an electric heater manages only 1 for 1. Efficiency falls as it gets colder outside, because the compressor has to lift the heat across a bigger temperature gap, but newer cold-climate models still work well below 0°F.",
        "In winter the outdoor coil can get cold enough to frost over, so the unit runs in reverse for a few minutes now and then to melt it, which is why you may see steam rising from it on a cold morning. RV air conditioners with a heat pump mode work the same way: fine for chilly desert mornings, though most switch over to the furnace near freezing.",
      ],
      key: "A heat pump moves heat instead of making it: refrigerant soaks heat up outside, the compressor squeezes it hotter, and it gives the heat off inside.",
      try: "Feel the air blowing from an air conditioner's outdoor unit: that's heat taken out of the house.",
      qs: [
        { q: "How can a heat pump pull heat out of cold winter air?", a: ["Its refrigerant outdoors is even colder, so heat flows into it", "It burns a little gas outdoors", "It uses sunlight", "It can't; it just uses electric coils"], c: 0, why: "Heat always flows from warmer to colder, and the refrigerant is colder than the winter air." },
        { q: "Why does a heat pump's outdoor unit sometimes steam on cold mornings?", a: ["It runs in reverse briefly to melt frost off its coil", "It's leaking refrigerant", "It's burning off dust", "It's broken"], c: 0, why: "The defrost cycle warms the outdoor coil, and the melting frost steams." },
      ],
    },

    // ---------------- Tucson desert ----------------
    {
      id: "saguaro", cat: "desert", title: "How a saguaro stores water",
      tie: "The saguaros around Tucson",
      body: [
        "A saguaro is a giant water tank with pleats. The ridges running up its trunk work like an accordion: after a summer storm the pleats swell outward as the cactus soaks up water, and through the dry months they fold back in as it uses the water up. A big saguaro can take up hundreds of gallons after one good rain and weigh more than two tons, most of it water.",
        "The roots are built to catch rain fast. Most are shallow, only a few inches deep, spreading out about as far as the cactus is tall, so they grab water from even a light shower before it evaporates. One deeper taproot helps anchor it. Inside, a ring of woody ribs makes a skeleton; those ribs are what's left standing when an old saguaro dies.",
        "It saves water as carefully as it collects it. Like many desert plants, it opens its pores to take in carbon dioxide only at night, when it's cool, and stores it to use for photosynthesis during the day with its pores shut. The waxy skin and spines cut water loss further; the spines also shade the surface a little and break up drying winds.",
        "Saguaros grow very slowly, especially at first: one might be only an inch or two tall after ten years, often sheltered under a nurse tree such as a palo verde. Arms usually don't appear until it's 50 to 75 years old or more, and the biggest live 150 to 200 years. They grow naturally only in the Sonoran Desert, which is why they're Tucson's emblem.",
      ],
      key: "Pleats let a saguaro swell with water after rain, wide shallow roots catch it fast, and opening its pores only at night keeps it from drying out.",
      try: "Look at a saguaro's pleats after a rain and again in a dry spell: they're visibly fuller after the rain.",
      qs: [
        { q: "What do a saguaro's pleats do?", a: ["Expand and fold as it stores and uses water", "Catch insects", "Channel rain up to its arms", "Only hold up the spines"], c: 0, why: "Like an accordion, the pleats let the trunk swell after rain without splitting." },
        { q: "Why does a saguaro open its pores only at night?", a: ["It loses far less water when it's cool", "It can't sense sunlight", "Birds sleep on it during the day", "It rests in the daytime"], c: 0, why: "Taking in carbon dioxide in the cool night air saves most of the water it would lose by day." },
      ],
    },
    {
      id: "rain-smell", cat: "desert", title: "Why the desert smells like rain",
      tie: "Monsoon evenings in Tucson",
      body: [
        "In Tucson you can often smell rain before it arrives: a sharp, resinous, clean smell. Much of it comes from one plant, the creosote bush, which covers huge stretches of the Sonoran Desert. Its small leaves are coated with oily resins that help it hold on to water and discourage animals from eating it.",
        "When humid air from an approaching storm, or the first drops, reach those leaves, the moisture helps release the resins' aromatic oils into the air, and the storm's gusts push the smell out ahead of the rain. Locals simply call it the smell of rain. The plant's scent is so strong that one of its Spanish names is hediondilla, \"little stinker.\"",
        "Rain on dry ground anywhere has a second smell, called petrichor. During dry spells, oils from plants collect in soil and on rocks, and soil bacteria make a compound called geosmin, which gives the earthy part of the smell. When raindrops hit dusty ground they trap tiny air bubbles, which rise and burst and fling a fine mist of these compounds into the air, like the fizz above a soda.",
        "Our noses are astonishingly sensitive to geosmin: people can notice it at just a few parts per trillion. It's also the earthy taste sometimes found in beets and in tap water. Some scientists think we're tuned to it because, for our ancestors, it meant water was near.",
      ],
      key: "The desert's smell of rain is mostly creosote bush oils released by humid air, plus petrichor: plant oils and soil-made geosmin flung into the air by raindrops.",
      try: "Crush a few creosote leaves between wet fingers and smell them.",
      qs: [
        { q: "Which plant gives the Sonoran Desert much of its smell of rain?", a: ["Creosote bush", "Saguaro", "Palo verde", "Prickly pear"], c: 0, why: "Moisture releases the oils from the creosote bush's resin-coated leaves." },
        { q: "What is geosmin?", a: ["An earthy-smelling compound made by soil bacteria", "A kind of desert rock", "A flower that blooms after rain", "A kind of lightning"], c: 0, why: "Raindrops fling it into the air from dry soil, and our noses pick up tiny amounts." },
      ],
    },
    {
      id: "monsoon", cat: "desert", title: "Why monsoon storms build in the afternoon",
      tie: "Summer flying around Tucson",
      body: [
        "For most of the year Tucson's winds come from the west and the air is bone dry. Around late June or early July the pattern flips. A big area of high pressure settles over the Four Corners, and its clockwise flow pulls moist air up from the south and southeast, from the Gulf of California and the Gulf of Mexico. Dew points jump, and the monsoon has arrived.",
        "Moist air alone doesn't make a storm; it needs a push upward, and that's the sun's job. By late morning the desert is baking, heating the air above it. The warm air rises in invisible bubbles, especially over mountains like the Catalinas and the Rincons, which heat up early and steer air upward. As it rises it cools, and once it cools to its dew point the moisture condenses into puffy cumulus over the peaks.",
        "Condensing water releases heat, which makes the rising air warmer than its surroundings, so it keeps climbing. By midafternoon the towers can top 40,000 feet as thunderstorms, with lightning, downpours, hail, and cold downdrafts that slam outward as gust fronts and dust storms. Those outflows often push into the valley in the evening and set off new storms there.",
        "Late at night, without the sun's heating, most storms die out, and the next morning starts clear. That daily rhythm repeats until about late September, when the high slides away and the dry west winds return. For pilots it means flying in the morning and caution in the afternoon: a storm can grow from a fair-weather cumulus to a cell with severe turbulence in well under an hour.",
      ],
      key: "Monsoon moisture plus the sun's heating sends air rising over the mountains every afternoon, building thunderstorms that fade after dark.",
      try: "On a monsoon morning, watch the first cumulus form over the Catalinas and time how long they take to tower.",
      qs: [
        { q: "What usually gets monsoon storms building each day?", a: ["The sun heating the ground, sending moist air rising", "Cold fronts from Canada", "Tides in the Gulf", "Ocean winds at night"], c: 0, why: "Daytime heating lifts the moist air until it condenses and towers into storms." },
        { q: "Why do monsoon storms often form first over the mountains?", a: ["Mountains heat up early and push air upward", "Mountains are closer to the clouds", "Rain is drawn to rock", "The air there is drier"], c: 0, why: "Sun-warmed slopes and the terrain itself lift the air, so clouds start there." },
      ],
    },

    // ---------------- Norway and the rivers ----------------
    {
      id: "fjords", cat: "travel", title: "How Norway got its fjords",
      tie: "Sailing the Norwegian coast",
      body: [
        "A fjord is a long, narrow arm of the sea with steep walls, often much deeper than the open ocean just outside its mouth. Norway has more than a thousand of them, and they're the work of ice.",
        "During the ice ages, thick glaciers flowed from the mountains toward the sea, following old river valleys. A river cuts a V-shaped valley, but a glacier, hundreds or thousands of feet thick and dragging rock frozen into its base, grinds the whole floor and walls into a deep U. Where the ice was thickest, it scoured the bottom far below sea level.",
        "When the ice melted, starting roughly 15,000 years ago, the sea rose and flooded the carved valleys. Near the coast the glacier was thinner and dug less, so many fjords have a shallow rock sill at the entrance and great depths inside. The Sognefjord, Norway's longest, reaches about 205 kilometers, some 127 miles, inland and is about 1,300 meters, over 4,000 feet, deep.",
        "Waterfalls pour over the walls because side valleys, cut by smaller glaciers, were left hanging high above the main one. The land is still rising, too: freed from the weight of the ice, Norway is springing back a few millimeters a year. And the deep, sheltered water lets big ships sail far into the mountains, which is why fjord cruising works at all.",
      ],
      key: "Glaciers carved river valleys into deep U shapes below sea level, and when the ice melted the sea flooded in, making fjords.",
      try: "In a photo of a fjord, look for the U-shaped valley and a waterfall dropping from a hanging valley.",
      qs: [
        { q: "What carved Norway's fjords?", a: ["Glaciers grinding valleys below sea level", "Rivers alone", "Earthquakes splitting the coast", "Waves over millions of years"], c: 0, why: "Thick ice deepened river valleys into U shapes, and the sea flooded them after it melted." },
        { q: "Why do waterfalls drop from high up a fjord's walls?", a: ["Smaller side glaciers left hanging valleys", "They're pipes from hydroelectric dams", "Rain falls only on the mountaintops", "The rock is softer at the bottom"], c: 0, why: "Side glaciers didn't cut as deep as the main one, so their valleys end high on the wall." },
      ],
    },
    {
      id: "stave-church", cat: "travel", title: "How Norway's stave churches lasted 800 years",
      tie: "Norway's oldest wooden buildings",
      body: [
        "A stave church is named for its staves: big upright posts, whole tree trunks, that carry the roof. Medieval Norway had perhaps a thousand or more of these wooden churches; 28 survive today. The oldest, Urnes, was built around 1130 and is a UNESCO World Heritage Site.",
        "Earlier wooden churches had their posts set straight into the ground, and they rotted within a century or so. Stave church builders stood the whole frame on sills, heavy timbers laid on a stone footing, which kept the wood off the damp soil. The walls are upright planks slotted into grooves, so the building could shrink and swell with the seasons without splitting.",
        "The builders chose and prepared their wood with great care. Tradition holds that pines were sometimes left standing for years after their tops and branches were cut, so they filled with resin, making the heartwood far more resistant to rot. Pine tar, brushed on the outside again and again over the centuries, darkened the churches and sealed them against rain.",
        "The steep, layered roofs shed snow, and the wide eaves keep water off the walls. Many are carved with dragons and twisting animals, the same style seen on Viking ships, a sign of how close they are in time to the Viking Age: the first stave churches went up only a few generations after Norway became Christian.",
      ],
      key: "Stave churches survived because their frames stand on sills above stone footings instead of in the soil, built of carefully chosen, resin-rich wood kept sealed with tar.",
      try: "In a photo of a stave church, look for the dragon heads on the roof ridges.",
      qs: [
        { q: "What kept stave church timbers from rotting like the earlier wooden churches?", a: ["The frames sat on sills above stone, not in the ground", "They were painted white every year", "They had stone walls inside", "They were roofed with copper"], c: 0, why: "Keeping the wood off the damp soil was the big step forward." },
        { q: "About how many medieval stave churches survive in Norway?", a: ["28", "About 1,000", "Only 1", "About 300"], c: 0, why: "Out of perhaps a thousand or more, 28 remain; Urnes is the oldest." },
      ],
    },
    {
      id: "polar-night", cat: "travel", title: "Why the sun doesn't rise in Tromsø in winter",
      tie: "The Norway voyage in January",
      body: [
        "Earth's axis is tilted about 23.4 degrees. Around the December solstice the North Pole is tipped away from the sun, and everywhere north of the Arctic Circle, at about 66.6 degrees north, has at least one day when the sun never comes up. That's the polar night. In summer the same tilt gives the midnight sun.",
        "The farther north you go, the longer it lasts. Tromsø, at about 69.6 degrees north, has polar night from about late November until mid-January, when the sun first peeks back over the horizon. Because the town sits among mountains, people there often wait a few days more to see it, and they celebrate its return as Sun Day.",
        "Polar night isn't pitch dark. At midday the sun is only a few degrees below the horizon, so for a few hours there's a long blue twilight, with pink and orange along the southern sky. Norwegians call the season mørketid, \"the dark time,\" and its soft blue light is famous among photographers. It also means long nights for watching the aurora.",
        "The atmosphere bends sunlight over the horizon by about half a degree, which shortens the polar night a little compared with the pure geometry. In summer it works the other way, and Tromsø has the midnight sun from about May 20 to July 22.",
      ],
      key: "The tilted axis keeps the Arctic turned away from the sun in winter, so north of the Arctic Circle there are days with no sunrise; in Tromsø they run from late November to mid-January.",
      try: "Look up Tromsø's sunrise times for the days you'll be there in January.",
      qs: [
        { q: "Why does the polar night happen?", a: ["Earth's tilt keeps the Arctic turned away from the sun in winter", "The sun is farther away in winter", "Mountains block the sun", "The Moon passes in front of the sun"], c: 0, why: "Near the December solstice, everywhere north of the Arctic Circle stays tipped away from the sun." },
        { q: "What is midday like in Tromsø during the polar night?", a: ["A long blue twilight with color to the south", "Total darkness all day", "Bright sun low in the north", "Constant aurora in daylight"], c: 0, why: "The sun is only a few degrees below the horizon, so the sky still glows." },
      ],
    },
    {
      id: "river-lock", cat: "travel", title: "How a river lock lifts a ship",
      tie: "The Rhine and Main river cruise",
      body: [
        "A lock is a stair step for boats: a long concrete chamber with watertight gates at each end, built where a river or canal drops from one level to another. Remarkably, it lifts a ship weighing thousands of tons without a single pump. Gravity does the work.",
        "Going up, the ship sails into the chamber through the open lower gates, which close behind it. Valves open at the upper end, and water from the higher level flows in through tunnels in the floor or walls. The water rises and the ship floats up with it. When the chamber is level with the upper river, the upper gates swing open and the ship sails on. Going down is the same in reverse: valves let the chamber drain into the lower river.",
        "Filling has to be gentle. Water poured in too fast would toss a ship around, so big locks spread the inflow through many openings along the floor. A river cruise from Amsterdam to Budapest passes through about 68 locks, and the river ships are built to fit the chambers with only about a foot to spare on each side.",
        "The biggest steps on that route are on the Main–Danube Canal, where single locks lift ships about 25 meters, over 80 feet. The canal climbs across the divide between the Rhine and Danube basins to about 406 meters above sea level, the highest point on Earth that a ship can reach from the sea.",
      ],
      key: "A lock lifts a ship by letting water from the higher level flow into its chamber, no pumps needed, then opening the upper gates.",
      try: "On the river cruise, time a lock from the gates closing to the gates opening.",
      qs: [
        { q: "What raises the water in a lock?", a: ["Water from the higher level flowing in by gravity", "Big pumps", "The ship's own engines", "Rainwater stored in tanks"], c: 0, why: "Opening the upper valves lets the higher water run in until the levels match." },
        { q: "Why is a lock filled through many openings in the floor?", a: ["So the water doesn't toss the ship around", "To save electricity", "Because the gates leak", "To let fish through"], c: 0, why: "Spreading the inflow keeps the water calm as it rises." },
      ],
    },
  ];

  const api = { CATS, TOPICS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LOT_TOPICS = api;
})(this);
