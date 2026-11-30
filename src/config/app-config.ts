import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AppConfig, AppEnvironment } from '../types/app-config';

const ENVIRONMENTS: AppEnvironment[] = ['development', 'testing', 'production'];

export function loadAppConfig(): AppConfig {
  const rawEnvironment = process.env.UIAPP_ENV ?? 'development';
  if (!ENVIRONMENTS.includes(rawEnvironment as AppEnvironment)) {
    throw new Error(`Unsupported UIAPP_ENV: ${rawEnvironment}`);
  }

  const environment = rawEnvironment as AppEnvironment;
  const configPath = resolve(process.cwd(), 'config', `${environment}.json`);
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as AppConfig;

  const parsedUrl = new URL(config.startUrl);
  if (parsedUrl.protocol !== 'https:') {
    throw new Error('The remote console URL must use HTTPS.');
  }

  if (!config.allowedHosts.includes(parsedUrl.host)) {
    throw new Error('startUrl host must be included in allowedHosts.');
  }

  if (environment === 'production' && config.startUrl.includes('YOUR-CONSOLE-DOMAIN')) {
    throw new Error('Production console URL has not been configured.');
  }

  return config;
}
