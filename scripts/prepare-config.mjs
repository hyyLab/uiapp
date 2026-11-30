import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const environment = process.env.UIAPP_ENV ?? 'development';
if (!['development', 'testing', 'production'].includes(environment)) {
  throw new Error(`Unsupported UIAPP_ENV: ${environment}`);
}

const sourcePath = resolve('config', `${environment}.json`);
const outputPath = resolve('www', 'remote-config.json');
const config = JSON.parse(readFileSync(sourcePath, 'utf8'));
const url = new URL(config.startUrl);

if (url.protocol !== 'https:') {
  throw new Error('The remote console URL must use HTTPS.');
}
if (!Array.isArray(config.allowedHosts) || !config.allowedHosts.includes(url.host)) {
  throw new Error('startUrl host must be included in allowedHosts.');
}
if (environment === 'production' && config.startUrl.includes('YOUR-CONSOLE-DOMAIN')) {
  throw new Error('Production console URL has not been configured.');
}

mkdirSync(resolve('www'), { recursive: true });
writeFileSync(outputPath, JSON.stringify({
  environment,
  startUrl: config.startUrl,
  allowedHosts: config.allowedHosts
}, null, 2) + '\n');

console.log(`Prepared ${environment} remote console configuration.`);
