# UIAPP

Android WebView shell for an existing remote web console.

## Frozen v1.0 decisions

- Capacitor 8
- Minimum Android version: 8.0 (API 26)
- Remote HTTPS console URL is configured per environment using a domain placeholder
- No login, push notifications, or offline mode
- Web-based image upload is required
- Release APK is self-distributed; no app-store publishing

## Project documents

- [Interface specification v1.0](docs/interface-spec.md)
- [Android APK build guide](docs/build-guide.md)

## First setup

    npm install
    npx cap add android

See the build guide for environment configuration, Capacitor sync, Android Studio, signing, and APK distribution.
