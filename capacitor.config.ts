import type { CapacitorConfig } from '@capacitor/cli';
import { loadAppConfig } from './src/config/app-config';

const app = loadAppConfig();

const config: CapacitorConfig = {
  appId: 'com.hyylab.uiapp',
  appName: 'UIAPP',
  webDir: 'www',
  server: {
    url: app.startUrl,
    cleartext: false,
    allowNavigation: app.allowedHosts,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
