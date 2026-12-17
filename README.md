# VarsityKe

VarsityKe is a campus community app for students in Kenya. It includes a Next.js web app and a Capacitor Android wrapper.

## Downloads

Get the latest web export and release notes from [GitHub Releases](https://github.com/KingBerur/VarsityKe/releases).

The `VarsityKe-v0.1.0-web.zip` file is a static web export. It is not an Android APK. An APK can be built from the Android project using the steps below.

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

### Configure the live backend

Before building, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to your Supabase project values. Rebuild and sync Capacitor after changing these values.

## Development

```sh
npm install
npm run dev
```

The app uses the VarsityKe design system in `app/globals.css` and shared component styles in `app/components.css`.
