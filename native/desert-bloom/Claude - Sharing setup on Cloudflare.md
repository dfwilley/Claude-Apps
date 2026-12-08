# Sonora Blooms: switching on sharing in Cloudflare

Version 1.4 lets people share plants through the Sonora Blooms web page on Cloudflare. The app and the page already
contain everything; sharing stays switched off ("Sharing is not set up yet") until the page is given a place to keep
the shared plants. That is a free Cloudflare database, and only the owner of the Cloudflare account can create it.

Cloudflare's menus change from time to time and could not be checked from the session that wrote this, so a name
below may be worded a little differently on screen.

## 1. Create the database (about two minutes)

1. Sign in at dash.cloudflare.com.
2. In the left menu open **Storage & Databases**, then **D1 SQL Database**.
3. Choose **Create Database**. Name it `sonorablooms`. Leave the location on automatic. Create it.

Nothing else needs doing inside the database: the page makes its own tables the first time it is used.

## 2. Connect it to the Sonora Blooms page

1. In the left menu open **Workers & Pages** (it may be under **Compute**) and choose the **sonorablooms** project.
2. Open **Settings**, then **Bindings**, and choose **Add**, then **D1 database**.
3. Variable name: `DB` (capital letters, exactly). Database: `sonorablooms`. Save.
4. If Settings has a Production and a Preview choice at the top, do this under **Production**.

## 3. Set the key for the clean-up page

This lets you, and nobody else, remove a shared plant or block someone.

1. Still in the project's **Settings**, open **Variables and Secrets** and choose **Add**.
2. Type: **Secret**. Name: `ADMIN_KEY`. Value: a long password of your own, at least 12 characters. Keep it somewhere safe. Save.

## 4. Publish the page again

A connection only takes effect on the next publish.

1. Open the project's **Deployments** tab.
2. On the newest Production line, open the **...** menu and choose **Retry deployment**.

## 5. Check it

- Open https://sonorablooms.pages.dev/api/status . It should show `{"ok":true,"ready":true}`.
  `"ready":false` means the database is not connected under the name `DB`, or the page was not published again.
  If the address shows the Sonora Blooms page itself, or "Not found", the page has not picked up the new program; tell Claude.
- In the app: Finds, open a plant, **Share with everyone**. Then Finds, **Shared by everyone** should list it.
- Clean-up page: https://sonorablooms.pages.dev/admin.html . Paste the admin key and choose Show the shared plants.

## Looking after it

- Anyone can report a shared plant. A plant reported by two people is hidden until you clear or remove it on the
  clean-up page. Apple expects reports to be dealt with within 24 hours, so look at the clean-up page now and then;
  nothing emails you when a report comes in.
- Cloudflare's free allowance is far more than this app should use. If the list ever grew to thousands of photos,
  the database page in Cloudflare shows how full it is (the free limit is about 5 GB).
- To switch sharing off for everyone, remove the `DB` connection and publish again. The app carries on working
  without it.
