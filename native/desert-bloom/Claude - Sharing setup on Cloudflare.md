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

## 6. Email when a plant is added or reported (optional, added December 10, 2026)

The sharing program can email you each time a new plant goes on the shared list, and each time one is reported.
Cloudflare cannot send email by itself from a `pages.dev` address, so it hands the message to Resend, a free
email-sending service. Resend's screens could not be checked from the session that wrote this, so a name
below may be worded a little differently.

**Read this first: which addresses can receive.** Until you prove to Resend that you own a web address (a
"domain"), it only delivers to the one email address the Resend account was created with. Mail to any other
address is turned away. So with a new, free account only one of the two addresses will get the emails. Two ways
to reach both:

- Simplest: create the Resend account with the address that should get the emails (for example the Outlook
  one), then in that mailbox make a rule that forwards messages whose subject starts with "Sonora Blooms:" to
  the other address.
- Or buy a web address (about $10 to $15 a year), verify it in Resend under **Domains**, and add a third
  Cloudflare variable named `NOTIFY_FROM` with a sender at that address, such as
  `Sonora Blooms <alerts@yourname.com>`. Then every address in `NOTIFY_TO` receives.

**Steps**

1. Go to resend.com and sign up with the address that should receive the emails. Confirm it from the email
   Resend sends.
2. In Resend open **API Keys**, choose **Create API Key**, name it `sonorablooms`, permission **Sending access**.
   Copy the key (it starts with `re_`). It is shown once.
3. In Cloudflare open the **sonorablooms** project, **Settings**, **Variables and Secrets**, and add two, under
   **Production**:
   - Type **Secret**, name `RESEND_API_KEY`, value: the key you copied.
   - Type **Text**, name `NOTIFY_TO`, value: the addresses separated by a comma, for example
     `first@example.com, second@example.com`.
4. Open **Deployments** and **Retry deployment** on the newest Production line, as in step 4 above.
5. Test it: share a new plant from the phone. An email titled "Sonora Blooms: new shared plant" should arrive
   within a minute (look in Junk the first time). If none comes, open Resend's **Emails** or **Logs** page: it
   lists each message and why one was refused. Tell Claude what it says.

The email addresses live only in Cloudflare. They are not in the app or in the public repository; keep it
that way. Editing a plant that is already shared does not send an email; a new plant and every report do.
To stop the emails, delete `NOTIFY_TO` and publish again.

## Looking after it

- Anyone can report a shared plant. A plant reported by two people is hidden until you clear or remove it on the
  clean-up page. Apple expects reports to be dealt with within 24 hours. With step 6 done you get an email for
  each report; without it, look at the clean-up page now and then.
- Cloudflare's free allowance is far more than this app should use. If the list ever grew to thousands of photos,
  the database page in Cloudflare shows how full it is (the free limit is about 5 GB).
- To switch sharing off for everyone, remove the `DB` connection and publish again. The app carries on working
  without it.
