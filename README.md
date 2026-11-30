# UIAPP

Android WebView shell for an existing remote web console.

## Frozen v1.0 decisions

- Capacitor 8 Android project and build toolchain
- Native Android WebView Activity for production remote loading
- Minimum Android version: 8.0 (API 26)
- Remote HTTPS console URL configured per environment using a domain placeholder
- No login, push notifications, or offline mode
- Web-based image upload supported through Android system file picker
- Release APK is self-distributed; no app-store publishing

## Project documents

- [Interface specification v1.0](docs/interface-spec.md)
- [Android APK build guide](docs/build-guide.md)

## First setup

    npm install
    npx cap add android

After generating the Android project, apply native-template/MainActivity.java as described in docs/build-guide.md. The android/ directory is generated locally by Capacitor and should be committed after setup.
