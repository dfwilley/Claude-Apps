# Handoff note for Claude Code: Claude-Apps

Read this first, then `README.md`, which describes what each app does. This note covers how the owner works, how the repository is laid out, how changes reach his phone, and the traps.

## The owner and how to work with him

- The owner is not a programmer. Claude writes all the code. Explain things in plain language and define technical terms.
- He has a Windows PC and an iPhone. **There is no Mac.** Everything Apple-related is built on GitHub's cloud Macs (GitHub Actions). Never suggest opening Xcode.
- He has a paid Apple Developer account. Apps reach phones by TestFlight or by Sideloadly on the PC.
- When work is finished and its tests pass, merge it to `main` without asking (the owner's standing instruction, November 15, 2026). Still say what was released.
  - **Exception: The Job Jar!** While it is being developed, do not push its changes to `main` until the owner says to (his instruction, November 18, 2026). Work on a branch. To compile and test the iPhone/iPad app, start `job-jar-ios.yml` by hand on that branch; a branch build publishes its `.ipa` as the `job-jar-dev` release and leaves `job-jar-latest` alone.
- Lead with the result, then limitations. Make low-risk decisions without asking. Ask first before deleting files, publishing anything new, spending money, or any change that can't be undone.
- Keep changes focused on what was asked. Don't add dependencies unless the task needs them.
- Commit messages follow the existing pattern: `App name: what changed, in plain words` (see `git log`).

## Layout

Each app is a plain web app in its own top-level folder: HTML, CSS and JavaScript with **no build step and no package manager**. Third-party libraries are copied into the app's `vendor/` folder with their licenses. GitHub Pages serves the repository at https://dfwilley.github.io/Claude-Apps/.

| Folder | App | iPhone version |
|---|---|---|
| `knot-of-the-day/` | Knot of the Day | none |
| `wire-bender/` | Wire Bender | none |
| `ask-me-tomorrow/` | Ask Me Tomorrow | none |
| `who-was-here/` | Who Was Here | none |
| `gate-time-puzzles/` | Gate Time Puzzles | `native/gate-time-puzzles/`, web app inside a native shell (Sideloadly only, no TestFlight workflow) |
| `gear-bag-check/` | Gear Bag Check | none |
| `learn-one-thing/` | Learn One Thing Tonight | `native/learn-one-thing/`, web app inside a native shell (Sideloadly only, no TestFlight workflow); the shell adds a daily evening notification and the Share sheet for backups |
| `squadron-flashback/` | Squadron Flashback | none |
| `sketch-match/` | Sketch Match | none |
| `analemma-planner/` | Pico Analemma Planner | none (makes files for a Raspberry Pi Pico; `pico/main.py` is the MicroPython script) |
| `brick-pile/` | Brick Pile Builder (called Brick Pile in the code and workflows). **Shelved** November 21, 2026 | `native/brick-pile/`, web app inside a native shell; builds only when started by hand |
| `blue-book/` | Blue Book. **Shelved** November 23, 2026 | `native/blue-book/`, web app inside a native shell; builds only when started by hand |
| `hgvc-binder/` | HGVC Binder | `native/hgvc-binder/`, web app inside a native shell (TestFlight) |
| `bin-finder/` | Bin Finder | `native/bin-finder/`, separately written in SwiftUI |
| `job-jar/` | The Job Jar! | `native/job-jar/`, separately written in SwiftUI, iPhone and iPad (TestFlight) |
| `travel-map/` | Travel Map. **Shelved** December 2, 2026 | none; an **Apple TV** app instead: `native/travel-map-tv/`, SwiftUI + MapKit running `travel-map/core.js` in JavaScriptCore (TestFlight, `travel-map-tvos.yml`). Also a Fire TV Android shell, `native/travel-map/` (`travel-map-firetv.yml`, started by hand only) |
| `desert-bloom/` | Sonora Blooms (called Desert Bloom in the folders, code and workflow file names) | `native/desert-bloom/`, web app inside a native shell that keeps the log and photos as files and adds the phone's location (Sideloadly and TestFlight; App Store release being prepared) |
| `desert-season/` | Desert Season Cards | `native/desert-season/`, web app inside a native shell (Sideloadly only, no TestFlight workflow); the shell adds the phone's Share sheet for "Share this card" |

Two kinds of iPhone app live under `native/`:

- **Shells** (Blue Book, HGVC Binder, Brick Pile, Gate Time Puzzles, Sonora Blooms, Desert Season Cards): the app's `project.yml` bundles the web folder as-is and shows it in a web view, adding native extras such as Face ID or reminders. A change to the web folder changes the iPhone app too.
- **Separate native apps** (Bin Finder, The Job Jar!): the Swift code repeats the web app's rules. For example `native/job-jar/JobJar/Core.swift` must match `job-jar/core.js`, and Bin Finder's search tests use the same cases on both sides. **Change both sides together**, or the web and iPhone versions will behave differently.

Each native app is defined by a `project.yml` that XcodeGen turns into an Xcode project during the cloud build. Generated projects and `Info.plist` files are not checked in (see `.gitignore`).

## Tests

No install is needed. Run them with Node from the repository root:

```
node tests/analemma-planner.test.js
node tests/bin-finder.test.js
node tests/blue-book.test.js
node tests/brick-pile.test.js
node tests/desert-bloom.test.js
node tests/desert-season.test.js
node tests/gate-time-puzzles.test.js
node tests/gear-bag-check.test.js
node tests/hgvc-binder.test.js
node tests/job-jar.test.js
node tests/learn-one-thing.test.js
node tests/squadron-flashback.test.js
node tests/sketch-match.test.js
node tests/travel-map.test.js
node tests/who-was-here.test.js
```

All fifteen passed on December 8, 2026. Knot of the Day, Wire Bender and Ask Me Tomorrow have no automated tests. The Swift unit tests and screenshot tests under `native/*/` need a Mac, so they run only in GitHub Actions.

## How a change reaches the phone

**A push to `main` is a release.** There is no staging step.

- The web apps go live on GitHub Pages as soon as they are pushed.
- **Blue Book is shelved** (the owner's decision, November 23, 2026: MyFlightbook already has his military flight data). Its files and web page are kept, and its two iPhone workflows (`blue-book-ios.yml`, `blue-book-testflight.yml`) run only when started by hand (since November 16, 2026). Don't work on it or start its builds unless he asks.
- **Travel Map is shelved** (the owner's decision, December 2, 2026: it wasn't what he expected). Its web page, Apple TV app and Fire TV app are kept, and `travel-map-tvos.yml` and `travel-map-firetv.yml` run only when started by hand. Don't work on it or start its builds unless he asks.
- **Brick Pile Builder is shelved** (the owner's decision, November 21, 2026: an existing app already does the same job). Its files, web page and last Sideloadly build are kept, but its two workflows (`brick-pile-ios.yml`, `brick-pile-testflight.yml`) run only when started by hand. Don't work on it or start its builds unless he asks.
- Each other `...-ios.yml` workflow runs when its app's files change: it runs the tests, builds an unsigned `.ipa`, and replaces the `<app>-latest` release (for Sideloadly).
- Blue Book, HGVC Binder, The Job Jar! and Sonora Blooms also have `...-testflight.yml` workflows that sign and upload to TestFlight on every push that touches them. Blue Book's runs its Node tests first; the other three **do not run the tests**, so a change with failing tests can still be uploaded. Check the test run before calling work finished.
- Signing uses four repository secrets: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`, `APPLE_TEAM_ID`. Never print or log them. The shared helper scripts are in `.github/scripts/`.
- Some workflows push screenshots to branches named `ci-screenshots-...`. Those branches are overwritten on every run; don't build on them.

For anything larger than a small fix, work on a branch and merge to `main` only when it is ready.

## Things that are easy to get wrong

- **Offline caching.** Every web app has a service worker (`sw.js`) with a named cache (for example `jj-v2`) and a list of files to keep for offline use. When you add, rename or remove a file the app needs, update that list, and raise the cache version so phones drop the old copy.
- **Bin Finder's About screen.** Each Bin Finder release needs a new entry in `CHANGES` in `bin-finder/app.js` and in `native/bin-finder/BinFinder/AboutView.swift`, with `VERSION` and `BUILD` in `app.js` matching `MARKETING_VERSION` in `project.yml` and the cache number in `sw.js`. `tests/bin-finder.test.js` fails if they drift.
- **Personal data never goes in this repository.** It is public. HGVC Binder reads its data file from the owner's Dropbox (layout in `hgvc-binder/DATA-FORMAT.md`). Blue Book, Bin Finder, Ask Me Tomorrow, Squadron Flashback and The Job Jar! keep everything on the device. Test data must be made up.
- **Everything stays on the device** is a promise made in several apps' descriptions. Don't add analytics, accounts or cloud storage without the owner asking. The one exception the owner asked for (November 21, 2026) is Bin Finder's optional **Scan with AI**: it sends a bin's photos to Anthropic's API only when he taps that button, using his own API key typed into the app. The key is stored on the device only (browser storage on the web, Keychain on iPhone) and must never be put in this repository or in backups.
  - Blue Book has two exceptions the owner asked for (November 19, 2026), both off until he turns them on: the web app can keep the logbook in a folder he chooses, and it can send a picture of each page to the Claude API (`blue-book/js/ai.js`, his own key, kept in the browser only) because the in-browser reader cannot read handwriting. The page's Content-Security-Policy allows `api.anthropic.com` and nothing else. Keep the key out of the logbook file, backups and the repository.
  - Brick Pile works with nothing leaving the device: `brick-pile/finder.js` counts bricks by colour and rough size, and `brick-pile/builds.js` holds the built-in builds (the owner asked for a no-key mode on November 21, 2026). Only if the owner saves his own Anthropic key (kept in the browser only) do the picture of the bricks, and later the list of bricks, go to the Claude API (`brick-pile/core.js`). Same Content-Security-Policy rule as Blue Book. Both ways must keep working. The app's name and icon avoid the LEGO name and logo on purpose (trademark); keep it that way.
  - Sketch Match (the owner asked for it, November 22, 2026) sends the picture to copy and the photo of the drawing to the Claude API when "Check my drawing" is tapped. It never holds a key: it calls a Cloudflare worker script (`sketch-match/worker/sketch-match-worker.mjs`, set up by the owner per `worker/SETUP.md`) that keeps the key and a family code as Cloudflare secrets. The worker is deployed by hand in the Cloudflare dashboard, so **a change to the worker file does nothing until the owner pastes it in again**; tell him when that is needed. The page's Content-Security-Policy allows `*.workers.dev` and nothing else. The app is used by a 13-year-old: keep the coach's wording kind and honest, and keep the family code and key out of the repository.
- The Job Jar! is used by young children. It links a kid's device to a grown-up's over home Wi-Fi only, with no internet or cloud. Keep it that way.
- Sketch Match has a weekday time limit the owner asked for (November 23, 2026): 20 minutes a day Monday to Friday, counted while the app is on the screen, none on weekends, and a parent with the PIN can add time or lift it for the day. The rules are in `sketch-match/core.js` (`timeStatus` and friends). When time runs out the pictures are put away, but a photo of the drawing she just finished can still be checked. The PIN is a courtesy lock kept on the device, not strong security.
- Sketch Match's pictures (`DRAWINGS` in `sketch-match/core.js`) are line art drawn in code on a 200 x 200 square, each with a plain description for the coach and three starting steps. The worker and the app must agree on the feedback areas; `tests/sketch-match.test.js` checks that and runs the worker with a pretend Claude.
- Brick Pile's built-in builds (`BUILDS` in `brick-pile/builds.js`) are each written as a side view, one line of text per layer from the bottom up (`B24@0:a` is a 2 x 4 brick starting 0 studs from the left, in colour group a). The pieces needed, the picture and the steps all come from that. A new build needs every piece to rest on a piece below it; `tests/brick-pile.test.js` checks that.
- Squadron Flashback's questions (`squadron-flashback/questions.js`) get their ids from their place in a chapter, and saved answers point at those ids. Add new questions at the end of a chapter; don't reorder or remove old ones. The question of the day is picked from the date, so the same day always shows the same question.
- Pico Analemma Planner: `analemma-planner/core.js` and `pico/main.py` both hold the NOAA sun formulas; change both together (the test checks they agree). The Waveshare driver isn't in the repo: the owner copies Waveshare's 7.5 inch MicroPython file to the Pico as `epd.py`, and `main.py` looks for its class and buffer by name. It has run on the real Pico and panel since November 28, 2026. Raise `VERSION` in `core.js` and `pico/main.py` together for each change (the test checks they match); the page shows it beside the title and the Pico prints it in Thonny's Shell. `main.py` makes the panel object once and keeps it (a second one runs the Pico out of memory), and writes a short diary to `analemma_log.txt` on the Pico. Since 1.9 it uses `machine.lightsleep` between updates (`SAVE_POWER`), which cuts Thonny off while asleep; `nap()` checks the clock really moved and falls back to staying awake. The sleep is untested on the real Pico until the owner reports back.
- Travel Map (November 29, 2026) is made for the TV. It shows only each trip's track on an ordinary Leaflet map (CARTO or Esri pictures); the owner asked for a normal map, not LED-style dots, and for no individual points. The Fire TV shell (`native/travel-map/`) copies the `travel-map/` folder in as it is, shows it full screen, passes the remote's Back and Menu buttons to it, and runs a small web server on the home Wi-Fi (`PhoneServer.java`, port 8765, with a code in the address) that serves `travel-map/phone.html` so a phone can send KML/KMZ files. `sideload.keystore` signs that sideloaded app only, so updates install over the old version; it is not tied to any account. The owner's KML files are personal: test with made-up data. The owner's Fire TV Stick runs Vega OS, which can't install Android apps (found November 29, 2026), so the owner uses the **Apple TV app** (`native/travel-map-tv/`): `TravelMapTV/bridge.js` holds its rules on top of `core.js` (tested by `tests/travel-map.test.js`), Swift draws them with MapKit, and `PhoneServer.swift` serves the same `phone.html`. tvOS has no web view, so screen changes in `app.js` must be made in the Swift files too. On the Vega Fire Stick the web page runs in Amazon's browser and reads the trips from a Dropbox share link (`dropboxDirect` in `core.js`; the page's Content-Security-Policy allows `dl.dropboxusercontent.com`). `tv/index.html` is the short address that opens it. The owner plans an unlisted App Store release of the Apple TV app later: keep personal trips out of the app.
- Learn One Thing Tonight's topics (`TOPICS` in `learn-one-thing/topics.js`) are each a two-minute read with two questions: the first is asked the evening it is read, the second at its first check, then they take turns. Saved progress points at the topic ids, so never change or reuse an id. The review schedule (3, 7, 21, 60 days; a miss comes back in 2) and tonight's pick are in `learn-one-thing/core.js`; a day runs from 4 AM to 4 AM. The facts in the topics were written from general knowledge (December 4, 2026), so check any the owner questions.
- Sonora Blooms (December 4, 2026; first named Desert Bloom Tracker, renamed December 8, 2026 because that name was taken on the App Store; bundle ID `com.dfwilley.sonorablooms`). Only the name people see changed: the folder, web address, `desertbloom://` scheme, storage names, the backup file's `app: "desert-bloom"` mark and the `Desert-Bloom.ipa` download keep the old name so saved logs, old backups and shared QR codes still work. The rules are in `desert-bloom/core.js` (the year is cut into 36 slices, three per month; `seasons` joins slices into bloom seasons). The starter plants and their usual months (`GUIDE`) come from the Arizona-Sonora Desert Museum and Saguaro National Park pages listed in `SOURCES`; keep new entries to what those kinds of sources say, and keep the About screen's credit. Ids of starter plants are saved in sightings, so don't rename or remove them. `store.js` has two ways to keep the log: the browser's IndexedDB on the web, and files in the app's Documents folder on iPhone (`native/desert-bloom/DesertBloom/Library.swift`), reached through messages named in `BloomView.swift`; a new message needs both sides. Photos are shrunk to 1600 pixels with a 320 pixel copy named `<id>_t`. Sample sightings are marked `sample` and must stay out of backups and the spreadsheet. The **Finds** tab (the owner asked for it, December 8, 2026) saves single plants to go back to (`db.finds`): a category the owner types, a name, the spot, several photos (`photoIds`), notes, and `visits` (a dated note and one photo each). Finding one again is distance and compass direction from the phone's location (`awayText`, `listFinds` in `core.js`) plus links that open Apple Maps; the owner chose that over a map inside the app, which would need internet map pictures. A photo removed from a find or visit must have its file and its `_t` copy deleted, and backups carry every find photo (`findPhotoIds`). **Sharing by QR code** (the owner asked for it, December 8, 2026; Wi-Fi and Bluetooth transfer are not allowed, and the other person has no app): `shareLink` in `core.js` packs the ticked finds (no photos or visits) into the part of the web page's address after `#f=`, which a browser never sends to the server, and `readShare` checks it like any untrusted file before the "Plants shared with you" page shows it. The address in `SHARE_URL` is `https://sonorablooms.pages.dev/` (since version 1.3, December 8, 2026: the owner asked that strangers scanning a code not be pointed at his GitHub name). That is a Cloudflare Pages project the owner connected to this repository (output folder `desert-bloom`, branch `main`), so it updates on every push to `main`; it could not be reached from Claude's cloud session to check. Codes made by 1.2 point at the GitHub Pages address, so that page must stay too. The App Store listing's privacy and support links use the Cloudflare address. Each find also has a code holding a plain Apple Maps link. The codes are drawn by `vendor/qrcode-generator/` (MIT; credited on the About screen). Raise `VERSION` in `core.js` with `MARKETING_VERSION` in `project.yml` and the cache number in `sw.js`. Sighting and find locations are personal: nothing leaves the device, and test data is made up. **App Store** (the owner asked for it, December 8, 2026): the steps only he can do are in `native/desert-bloom/Claude - App Store and TestFlight steps.md`; the store page text is `.github/app-store/desert-bloom.json`, written to App Store Connect by `desert-bloom-app-store-page.yml` (started by hand; it never submits for review). `desert-bloom-testflight.yml` fails with instructions until he has created the app record. The screenshot test starts the app with made-up sightings and finds (`sampleFinds`, places named "Sample ..."); the store screenshots come from it, so keep its screenshot names in step with the listing file. Keep `desert-bloom/privacy.html` true when the app changes what it does with locations or photos.
- Desert Season Cards (December 8, 2026; the owner asked for it so Carolyn (the owner's wife) can answer visitors' "what can we see right now?"). The twelve cards are `MONTHS` in `desert-season/core.js`, each with things happening, a "Tell visitors" line, a safety tip and the ids of its `SOURCES`. Keep facts to what Saguaro National Park, the National Weather Service, the Desert Museum and the Tucson Bird Alliance say; the highs and lows are NWS 1991-2020 Tucson normals, rounded, and `tests/desert-season.test.js` checks them. Nothing is saved but the text size. In the iPhone app, "Share this card" posts the text to the `share` message handler in `CardsView.swift`.
- Who Was Here uses live Wikidata, Wikipedia and OpenStreetMap services. Be gentle with request volume and keep the attribution.
- New web apps go in a new top-level folder and get a line in `README.md`. A native version goes under `native/<app>/` with its own workflows copied from an existing app of the same kind.

## Background

Bin Finder and Ask Me Tomorrow were separate repositories until November 5, 2026; their history was brought over. The owner keeps a running list of app ideas in the Claude app. General-interest and family apps belong here; aircraft apps go in Aviation-Apps and cruise apps in Cruise-Apps.
