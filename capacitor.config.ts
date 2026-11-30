import type { CapacitorConfig } from '@capacitor/cli';

// Production remote navigation is handled by the native WebView Activity.
// Do not use server.url / allowNavigation here: Capacitor documents those
// options as development/live-reload features, not production configuration.
const config: CapacitorConfig = {
  appId: 'com.hyylab.uiapp',
  appName: 'UIAPP',
  webDir: 'www',
  android: {
    allowMixedContent: false,
  },
};

export default config;
