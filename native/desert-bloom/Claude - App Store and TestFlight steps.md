# Sonora Blooms: getting it onto TestFlight and the App Store

Written December 8, 2026. The app was first called Desert Bloom Tracker; that name was taken on the App Store, so it is now Sonora Blooms. Everything here is done in a web browser on your PC at
https://appstoreconnect.apple.com (sign in with your Apple Developer account). No Mac is needed.

## What is already done

- Bundle ID `com.dfwilley.sonorablooms` (the app's unique name with Apple), version 1.9, iPhone and iPad since December 13, 2026 (the owner asked for it to fill an iPad screen; the App Store will want iPad screenshots before the next submission, and once an iPad version is on the App Store Apple does not let it be taken away again) (1.4 was approved by Apple on December 10, 2026, 1.5 by December 12, and 1.8 by December 16).
- App icon in the size Apple requires (1024 x 1024, no transparency).
- The "does this app use encryption" question is answered in the app (no), so Apple won't ask on each upload.
- The messages Apple shows when the app first asks for location, the camera or your photos.
- A privacy file inside the app saying it does no tracking, and that location, photos and notes are collected
  only for plants the user shares (one at a time, or every find if they switch that on).
- A privacy policy page: https://sonorablooms.pages.dev/privacy.html
- A cloud job ("Sonora Blooms - upload to TestFlight") that signs and uploads the app by itself once
  the app record exists (step 1). It runs on every change to the app.
- Cloud screenshots taken on the largest iPhone, the size the App Store asks for, using made-up plants.

An earlier ID, `com.dfwilley.desertbloom`, was registered with Apple before the rename and is not used.
It does no harm. You can remove it at https://developer.apple.com/account/resources/identifiers/list if
you want a tidy list.

## What Claude fills in for you

The "Sonora Blooms - fill in the App Store page" cloud job writes these into App Store Connect:
subtitle, description, keywords, promotional text, support link, privacy policy link, categories, notes for
Apple's reviewer, the screenshots, and the newest build. Its text lives in
`.github/app-store/desert-bloom.json`. Ask Claude to change that file and run the job again.

It never does these, so they are yours: price, age rating answers (step 4), privacy answers (step 3),
copyright, your contact details for Apple's reviewer, and pressing Submit (step 5).

## Step 1. Create the app record (about 5 minutes, only you can do this)

1. Go to **Apps**, press the blue **+**, choose **New App**.
2. Fill in:
   - **Platforms:** iOS
   - **Name:** `Sonora Blooms` (if Apple says the name is taken, try `Sonora Blooms: Desert Log`)
   - **Primary Language:** English (U.S.)
   - **Bundle ID:** choose `com.dfwilley.sonorablooms` from the list
   - **SKU:** `sonorablooms`
   - **User Access:** Full Access
3. Press **Create**.

Then tell Claude it's done. Claude starts the upload and watches it, then runs the job that fills in the
page. About 5 to 30 minutes after an upload finishes, the build appears under the **TestFlight** tab.

## Step 2. Try it from TestFlight first

1. In App Store Connect open the app, then the **TestFlight** tab.
2. Under **Internal Testing** press **+**, name the group, and add yourself.
3. On the iPhone, install the free **TestFlight** app from the App Store, sign in with the same Apple ID,
   and install Sonora Blooms from there.

Things to know:

- **Your Sideloadly copy and its log.** The TestFlight copy installs as a separate app beside the old
  "Desert Bloom" one, and starts empty. Before installing, open the old copy and use More > Save a backup
  file. In the new app use More > Restore from a backup, check the log is there, then delete the old app.
- A TestFlight build stops opening 90 days after it was uploaded. A new upload resets that.

## Step 3. Privacy answers

Version 1.4 added sharing, so the answer is no longer "we do not collect data". Apple counts data as
"collected" when it is sent off the device to you, and shared plants are kept on your Cloudflare page.
If you already answered "No" for version 1.3, change it before you submit.

- **App Privacy** section: choose **"Yes, we collect data from this app"**, then tick these three:
  - **Location > Precise Location**
  - **User Content > Photos or Videos**
  - **User Content > Other User Content** (the plant names and notes)
- For each of the three, answer the follow-up questions the same way:
  - Used for: **App Functionality** only.
  - Linked to the user's identity: **No** (there are no accounts; a device only has a made-up random id).
  - Used for tracking: **No**.
- **Privacy Policy URL:** already filled in by the cloud job.

## Step 4. Price, age rating, copyright

- **Price:** Free (under Pricing and Availability).
- **Age rating questions:** answer **None** / **No** to the content questions. Where it asks about
  **user-generated content** (content that users can post and other users can see), answer **Yes**: shared
  plants are exactly that. Apple may then give a rating higher than 4+; accept what it gives.
- **Copyright:** `2026` followed by your name as you want it shown.

## Step 5. Send it to Apple

1. On the app's page, check the text, screenshots and build that the cloud job filled in.
2. Fill in **App Review Information**: your name, phone and email (only Apple sees these). The notes for
   the reviewer are already filled in.
3. Choose how it is released: on the normal App Store, or ask Apple for an **unlisted** app (only people
   with the link can find it; requested at https://developer.apple.com/support/unlisted-app-distribution/).
4. Press **Add for Review**, then **Submit**. Apple usually answers within a day or two.

## Before submitting: things not yet proven

- Sharing (version 1.4) needs the Cloudflare database switched on first: see
  `Claude - Sharing setup on Cloudflare.md` in this folder. Apple's reviewer will try the share buttons, so
  do that and share one real plant before you submit. Sharing has only been tested against a stand-in
  database, never against Cloudflare itself.
- Because other people can see what users share, Apple applies its rules for user content: the app must
  have rules to agree to, a way to report a plant, a way to block a person, and you must deal with reports
  within 24 hours. The first three are built in. The fourth is yours: check the clean-up page
  (https://sonorablooms.pages.dev/admin.html) regularly once the app is public.

- Saving a find with the phone's real location and camera, and one phone scanning a QR code off another's
  screen, have only been tried in test browsers and the cloud simulator. Try both from TestFlight first.
- Apple sometimes refuses apps whose screens are web pages inside an app ("minimum functionality").
  This one uses the phone's location, camera, files and share sheet and works with no connection, and the
  reviewer notes say so, but a refusal for that reason is possible. If it happens, tell Claude what Apple
  wrote.
- Scanning a shared QR code opens the web page in Safari, not this app, even on a phone that has the app.
