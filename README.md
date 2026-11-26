# Mzansi Escape (app folder)

The game lives in this directory. For the full project briefing (levels, architecture, current status), see the repo-root **[README.md](../README.md)** — attach that file in Cursor.

## Run

```bash
cd collab
npm install
npm run dev
```

## Mobile controls

Touch devices get an on-screen movement pad and level-specific action buttons. The renderer adapts to viewport changes and uses a lower-cost mobile setting.

## Android debug APK

With JDK 21 and the Android SDK installed, build a sideloadable debug APK from this directory:

```bash
npm install
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

The APK is written to `android\app\build\outputs\apk\debug\app-debug.apk`.
