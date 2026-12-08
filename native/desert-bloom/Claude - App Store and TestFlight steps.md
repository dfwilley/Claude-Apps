# Sonora Blooms: getting it onto TestFlight and the App Store

Written December 8, 2026. The app was first called Desert Bloom Tracker; that name was taken on the App Store, so it is now Sonora Blooms. Everything here is done in a web browser on your PC at
https://appstoreconnect.apple.com (sign in with your Apple Developer account). No Mac is needed.

## What is already done

- Bundle ID `com.dfwilley.sonorablooms` (the app's unique name with Apple), version 1.2, iPhone only.
- App icon in the size Apple requires (1024 x 1024, no transparency).
- The "does this app use encryption" question is answered in the app (no), so Apple won't ask on each upload.
- The messages Apple shows when the app first asks for location, the camera or your photos.
- A privacy file inside the app saying it does no tracking and collects no data.
- A privacy policy page: https://dfwilley.github.io/Claude-Apps/desert-bloom/privacy.html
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

- **App Privacy** section: choose **"No, we do not collect data from this app."** That is true: the app has
  no accounts and no analytics, and your log, photos and locations stay on the phone. (Apple counts data as
  "collected" only when it is sent off the device to you or someone else.)
- **Privacy Policy URL:** already filled in by the cloud job.

## Step 4. Price, age rating, copyright

- **Price:** Free (under Pricing and Availability).
- **Age rating questions:** answer **None** / **No** to every content question. The result should be 4+.
- **Copyright:** `2026` followed by your name as you want it shown.

## Step 5. Send it to Apple

1. On the app's page, check the text, screenshots and build that the cloud job filled in.
2. Fill in **App Review Information**: your name, phone and email (only Apple sees these). The notes for
   the reviewer are already filled in.
3. Choose how it is released: on the normal App Store, or ask Apple for an **unlisted** app (only people
   with the link can find it; requested at https://developer.apple.com/support/unlisted-app-distribution/).
4. Press **Add for Review**, then **Submit**. Apple usually answers within a day or two.

## Before submitting: things not yet proven

- Saving a find with the phone's real location and camera, and one phone scanning a QR code off another's
  screen, have only been tried in test browsers and the cloud simulator. Try both from TestFlight first.
- Apple sometimes refuses apps whose screens are web pages inside an app ("minimum functionality").
  This one uses the phone's location, camera, files and share sheet and works with no connection, and the
  reviewer notes say so, but a refusal for that reason is possible. If it happens, tell Claude what Apple
  wrote.
- Scanning a shared QR code opens the web page in Safari, not this app, even on a phone that has the app.
