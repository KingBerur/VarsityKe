# VarsityKe

VarsityKe is a campus community app for students in Kenya. It includes a Next.js web app and a Capacitor Android wrapper.

## Downloads

Get app downloads and release notes from [GitHub Releases](https://github.com/KingBerur/VarsityKe/releases).

The `VarsityKe-v0.2.0-web.zip` file is a static web export. It is not an installable phone app. The Capacitor projects for Android and iOS are in `android/` and `ios/`.

## Live accounts and data

VarsityKe uses Supabase for real accounts, profiles, posts, connections, message requests, and direct messages. Builds without a configured project show a setup screen instead of sample students or simulated replies.

1. Create a Supabase project.
2. In its SQL Editor, run the files in `supabase/migrations` in filename order.
3. Add the project URL as the `NEXT_PUBLIC_SUPABASE_URL` GitHub Actions secret.
4. Add its publishable key as the `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` GitHub Actions secret.
5. Rebuild the Android or Windows app from the Actions tab.

The publishable key is intended for client apps. Never put a Supabase service-role key in the app or these build secrets. Students create their own accounts and profiles; the app does not ship seeded student data.

## Android build

### Requirements

- Node.js 18.18 or newer
- Java Development Kit (JDK) 17 or newer
- Android SDK with Android platform 37 and Build Tools 36.1.0

### Build a debug APK

From the repository root:

```sh
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

On Windows, run `gradlew.bat assembleDebug` instead of `./gradlew assembleDebug`.

The debug APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`. It is for local development and is not the public release build.

### Prepare a signed release APK

Direct APK distribution requires a stable release keystore. Generate one locally and keep a secure backup; never commit the keystore or share its passwords:

```sh
keytool -genkeypair -v -keystore android/varsityke-release.jks -alias varsityke -keyalg RSA -keysize 2048 -validity 10000
```

On Windows, send the encoded keystore directly to the repository secret without printing it:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("android\varsityke-release.jks")) | gh secret set ANDROID_KEYSTORE_BASE64 --repo KingBerur/VarsityKe
```

In the repository's **Settings → Secrets and variables → Actions**, add `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD`. The Android workflow refuses to build a release without these secrets, verifies the APK signature, and uploads `app-release.apk`. Use the same keystore for every future release so users can install updates without uninstalling the app.

When the signing secrets are configured, create a GitHub release and run **Actions → Build Android APK** to attach the signed APK. A release signature does not guarantee Play Protect approval for sideloads; if Android continues to flag the app, submit it to Google for review rather than disabling device protection.

## One-tap mobile app updates

Android and iOS builds use Capgo to publish web-app changes over the air. When you tap **Check for updates** in **Settings → About → App Update**, VarsityKe checks for a newer bundle, downloads it, and restarts to apply it. OTA updates cover web content and cannot replace native code, permissions, or Capacitor plugins; those changes still require a new app build.

Before an existing installation can use OTA updates, install a new Android APK or iOS build that includes the Capgo updater plugin. Configure a Capgo app with the app ID `ke.varsity.app`, enable the `production` channel, and add its API token as the GitHub Actions secret `CAPGO_TOKEN`. Capgo publishing is currently manual: use **Actions → Publish mobile app updates → Run workflow** after the account and secrets are configured. The workflow also requires the Supabase secrets documented above.

## iPhone build

The iOS project is in `ios/App`. Building requires macOS with Xcode. Installing on a physical iPhone or distributing through TestFlight requires signing by an Apple Developer Program team. This repository does not contain signing credentials. Once signing access is available, configure the Xcode team and signing credentials in the build environment before distributing the app.

## Windows desktop app

The Electron desktop wrapper serves the static app locally and opens it in a standalone VarsityKe window. To build the Windows installer on a Windows computer:

```sh
npm install
npm run build
npm run desktop:package
```

The installer is written to `dist-pc/VarsityKe-Setup-0.2.5.exe`. To build it on GitHub, open **Actions → Build Windows installer → Run workflow** and select the release tag. The workflow uploads the installer to that release.

### Configure the live backend

For a local build, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your Supabase project values. Rebuild and sync Capacitor after changing these values. GitHub Actions builds read the matching repository secrets described above.

## Development

```sh
npm install
npm run dev
```

The app uses the VarsityKe design system in `app/globals.css` and shared component styles in `app/components.css`.
