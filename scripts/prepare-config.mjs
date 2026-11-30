import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const environment = process.env.UIAPP_ENV ?? 'development';
if (!['development', 'testing', 'production'].includes(environment)) {
  throw new Error(`Unsupported UIAPP_ENV: ${environment}`);
}

const sourcePath = resolve('config', `${environment}.json`);
const outputPath = resolve('www', 'remote-config.json');
const config = JSON.parse(readFileSync(sourcePath, 'utf8'));

let url;
try {
  url = new URL(config.startUrl);
} catch {
  throw new Error('startUrl must be a valid absolute URL.');
}

if (url.protocol !== 'https:') {
  throw new Error('The remote console URL must use HTTPS.');
}

if (!Array.isArray(config.allowedHosts)
    || !config.allowedHosts.every((host) => typeof host === 'string' && host.trim().length > 0)) {
  throw new Error('allowedHosts must be an array of non-empty host strings.');
}

const placeholderHost = 'YOUR-CONSOLE-DOMAIN';
const isPlaceholder = url.hostname.toLowerCase() === placeholderHost.toLowerCase();
const normalizedAllowedHosts = config.allowedHosts.map((host) => host.toLowerCase());

if (environment === 'production'
    && (isPlaceholder || normalizedAllowedHosts.includes(placeholderHost.toLowerCase()))) {
  throw new Error('Production console URL has not been configured.');
}

if (isPlaceholder) {
  if (!normalizedAllowedHosts.includes(placeholderHost.toLowerCase())) {
    throw new Error('Placeholder startUrl requires the matching placeholder in allowedHosts.');
  }
  console.warn(
    'WARNING: startUrl is still YOUR-CONSOLE-DOMAIN. The APK will show the configuration '
    + ' 안내 page until a real HTTPS console URL is configured.'
  );
} else if (!normalizedAllowedHosts.includes(url.host.toLowerCase())) {
  throw new Error('startUrl host must be included in allowedHosts.');
}

mkdirSync(resolve('www'), { recursive: true });
writeFileSync(outputPath, JSON.stringify({
  environment,
  startUrl: config.startUrl,
  allowedHosts: config.allowedHosts
}, null, 2) + '\n');

console.log(`Prepared ${environment} remote console configuration.`);
