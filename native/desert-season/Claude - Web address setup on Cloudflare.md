# Desert Season Cards: giving the QR codes a web address on Cloudflare

Since version 1.1, "Share this card" shows a QR code. A visitor's phone reads the code and opens that month's card
as a web page at **https://desertseasoncards.pages.dev/**, an address that does not show your GitHub name. That
address does not exist until you create it, and only the owner of the Cloudflare account can. It is free and takes
about five minutes. It is the same kind of project as sonorablooms.pages.dev.

Until this is done, a scanned code opens an error page. Everything else in the app works.

Cloudflare's menus change from time to time and could not be checked from the session that wrote this, so a name
below may be worded a little differently on screen.

## 1. Create the project

1. Sign in at dash.cloudflare.com.
2. In the left menu open **Workers & Pages** (it may be under **Compute**) and choose **Create**.
3. Choose the **Pages** tab, then **Connect to Git** (it may say "Import an existing Git repository").
4. Pick the GitHub account **dfwilley** and the repository **Claude-Apps**, then **Begin setup**.
5. Project name: `desertseasoncards` (all lower case, no spaces or hyphens). The name decides the address.
6. Production branch: `main`.
7. Framework preset: **None**. Build command: leave empty.
8. Build output directory: `desert-season`
9. Choose **Save and Deploy** and wait for it to finish (about a minute).

## 2. Check it

1. Open https://desertseasoncards.pages.dev/ in a browser. The cards should appear, opened on this month.
2. Open https://desertseasoncards.pages.dev/#may. The May card should appear.
3. In the app, tap **Share this card** and point another phone's camera at the code. That month's card should open.

## If the address comes out different

If someone else already has the name, Cloudflare adds a few letters to the address (for example
`desertseasoncards-a1b.pages.dev`). The page shows the real address at the end of step 1. Tell Claude what it is,
and Claude will put it into the app so the codes point to the right place.

From then on the page updates by itself every time the app is changed.
