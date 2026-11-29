# Travel Map on a Fire TV Stick with Vega OS

Newer Fire TV Sticks run Amazon's Vega OS, which can't install outside apps. Travel Map runs there as a web page in the Stick's own browser, and reads your trips from one file in your Dropbox.

## 1. Put your trips in Dropbox (on the PC)

1. In Google Earth, make one folder (for example "Our Trips") and put each trip in it as its own folder: drag the Viking trip in, and any others. Each folder becomes its own trip on the TV, with its own color, and you can switch each one off or on.
2. Right-click "Our Trips" and choose **Save Place As**. Save it as a **KMZ** in your Dropbox folder, for example `Travel Map/Our Trips.kmz`.
3. In Dropbox, choose **Share**, then **Copy link** for that file. Keep that link handy.

To add a trip later, add it to the "Our Trips" folder in Google Earth and save over the same file in Dropbox. The link stays the same, and the TV picks up the change the next time the page opens.

## 2. Open Travel Map on the Fire Stick

1. On the Fire Stick, open the **Internet** (Silk) browser.
2. Type `dfwilley.github.io/Claude-Apps/tv` (capital C and A) and press Go.
3. Bookmark the page (Silk's menu, then **Add Bookmark**), so next time it's one click.

## 3. Give it the Dropbox link (once)

1. Click the middle of the map, or the ☰ button in the bottom corner, to open the menu.
2. Under **Trips from Dropbox**, select the box and type the Dropbox link. Typing a long link with the remote is slow; you only do it once.
   Shortcut: on the PC, make a short link to `https://dfwilley.github.io/Claude-Apps/tv/?src=` followed by your Dropbox link (for example with a link shortener), and type the short link into Silk instead.
3. Press **Load**. Your trips appear, and the page reads the file again every time it opens.

## Using it

- Click the left third of the screen, or press ◀, for the previous map; the right third, or ▶, for the next one. The middle opens the menu.
- In the menu, click a trip to switch it off or on. **All Our Travels** fits the map to the trips that are on.
- The map pictures and the Dropbox file come over the internet. The trips are kept in the Stick's browser too, so the map still shows the last ones if Dropbox can't be reached.
