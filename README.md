# VarsityKe

VarsityKe is a campus community app for students in Kenya. It includes a Next.js web app and a Capacitor Android wrapper.

## Downloads

Get app downloads and release notes from [GitHub Releases](https://github.com/KingBerur/VarsityKe/releases).

The `VarsityKe-v0.1.0-web.zip` file is a static web export. It is not an installable phone app. The Capacitor projects for Android and iOS are in `android/` and `ios/`.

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

The debug APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`. Install it on a device with Android 8.0 (API 26) or newer. Android may ask you to allow installation from the app you use to open the APK.

To build and attach the APK to a GitHub release, open **Actions → Build Android APK → Run workflow** and select the release tag. The workflow builds the app on GitHub's Android runner and uploads `app-debug.apk` to that release.

## iPhone build

The iOS project is in `ios/App`. Building requires macOS with Xcode. Installing on a physical iPhone or distributing through TestFlight requires signing by an Apple Developer Program team. This repository does not contain signing credentials. Once signing access is available, configure the Xcode team and signing credentials in the build environment before distributing the app.

## Windows desktop app

The Electron desktop wrapper serves the static app locally and opens it in a standalone VarsityKe window. To build the Windows installer on a Windows computer:

```sh
npm install
npm run build
npm run desktop:package
```

The installer is written to `dist-pc/VarsityKe-Setup-0.1.0.exe`. To build it on GitHub, open **Actions → Build Windows installer → Run workflow** and select the release tag. The workflow uploads the installer to that release.

### Configure the live backend

Before building, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your Supabase project values. Rebuild and sync Capacitor after changing these values.

## Development

```sh
npm install
npm run dev
```

The app uses the VarsityKe design system in `app/globals.css` and shared component styles in `app/components.css`.
