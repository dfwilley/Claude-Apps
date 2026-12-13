# Desert Season Cards: getting it onto TestFlight and the App Store

Written December 13, 2026. Everything here is done in a web browser on your PC at
https://appstoreconnect.apple.com (sign in with your Apple Developer account). No Mac is needed.

## What is already done

- Bundle ID `com.dfwilley.desertseasoncards` (the app's unique name with Apple), version 1.3, iPhone only.
- App icon in the size Apple requires (1024 x 1024, no transparency).
- The "does this app use encryption" question is answered in the app (no), so Apple won't ask on each upload.
- A privacy file inside the app saying it does no tracking and collects nothing.
- A privacy policy page: https://desertseasoncards.pages.dev/privacy.html
- A support page: https://desertseasoncards.pages.dev/support.html
- A cloud job ("Desert Season Cards - upload to TestFlight") that runs the tests, then signs and uploads the
  app by itself once the app record exists (step 1). It runs on every change to the app.
- Cloud screenshots taken on the largest iPhone, the size the App Store asks for.

## What Claude fills in for you

The "Desert Season Cards - fill in the App Store page" cloud job writes these into App Store Connect:
subtitle, description, keywords, promotional text, support link, privacy policy link, categories, notes for
Apple's reviewer, the screenshots, and the newest build. Its text lives in
`.github/app-store/desert-season.json`. Ask Claude to change that file and run the job again.

It never does these, so they are yours: price, age rating answers (step 4), privacy answers (step 3),
copyright, your contact details for Apple's reviewer, and pressing Submit (step 5).

## Step 1. Create the app record (about 5 minutes, only you can do this)

1. Go to **Apps**, press the blue **+**, choose **New App**.
2. Fill in:
   - **Platforms:** iOS
   - **Name:** `Desert Season Cards` (if Apple says the name is taken, try `Desert Season Cards: Tucson`
     and tell Claude which name you used)
   - **Primary Language:** English (U.S.)
   - **Bundle ID:** choose `com.dfwilley.desertseasoncards` from the list
   - **SKU:** `desertseasoncards`
   - **User Access:** Full Access
3. Press **Create**.

Then tell Claude it's done. Claude starts the upload and watches it, then runs the job that fills in the
page. About 5 to 30 minutes after an upload finishes, the build appears under the **TestFlight** tab.

## Step 2. Try it from TestFlight first

1. In App Store Connect open the app, then the **TestFlight** tab.
2. Under **Internal Testing** press **+**, pick your existing group or name a new one, and add yourself.
3. On the iPhone, open the **TestFlight** app and install Desert Season Cards from there.

The TestFlight copy replaces the Sideloadly copy only if both were signed the same way, which they are not, so
delete the Sideloadly "Season Cards" first. Nothing is lost: the app keeps only your text size.

A TestFlight build stops opening 90 days after it was uploaded. A new upload resets that.

## Step 3. Privacy answers

- **App Privacy** section: choose **"No, we do not collect data from this app"**. That is true: the app
  sends nothing anywhere.
- **Privacy Policy URL:** already filled in by the cloud job.

## Step 4. Price, age rating, copyright

- **Price:** Free (under Pricing and Availability).
- **Age rating questions:** answer **None** / **No** to every question. It should come out as 4+.
- **Copyright:** `2026` followed by your name as you want it shown.

## Step 5. Send it to Apple

1. On the app's page, check the text, screenshots and build that the cloud job filled in.
2. Fill in **App Review Information**: your name, phone and email (only Apple sees these). The notes for
   the reviewer are already filled in.
3. Choose how it is released: on the normal App Store, or ask Apple for an **unlisted** app (only people
   with the link can find it; requested at https://developer.apple.com/support/unlisted-app-distribution/).
4. Press **Add for Review**, then **Submit**. Apple usually answers within a day or two.

## Before submitting: things to know

- **Apple may refuse it.** Apple sometimes turns down apps whose screens are web pages inside an app, or
  that it thinks are too simple ("minimum functionality", guideline 4.2). This app is twelve cards of
  reading, so that risk is real, and higher than it was for Sonora Blooms. Hangar Log was refused once. If
  it happens, tell Claude what Apple wrote; the usual answers are to explain what the app adds, or to add a
  feature that only an app can do.
- The park guide and the extra detail behind the More lines were written from web-search summaries of the source pages, because
  the pages themselves could not be opened from Claude's session. Read through the cards once before the
  whole world can.
- The contact link on the privacy and support pages is the project's page on GitHub, which shows your
  GitHub name. Tell Claude if you want a different contact there.
