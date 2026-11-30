import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const environment = process.env.UIAPP_ENV ?? 'development';
if (!['development', 'testing', 'production'].includes(environment)) {
  throw new Error('Unsupported UIAPP_ENV: ' + environment);
}

const sourcePath = resolve('config', environment + '.json');
const outputPath = resolve('www', 'remote-config.json');
const config = JSON.parse(readFileSync(sourcePath, 'utf8'));

const startUrl = typeof config.startUrl === 'string' ? config.startUrl.trim() : '';
const allowedHosts = Array.isArray(config.allowedHosts)
  ? config.allowedHosts.map((host) => typeof host === 'string' ? host.trim() : '')
  : [];

const hasStartUrl = startUrl.length > 0 && !startUrl.includes('YOUR-CONSOLE-DOMAIN');
const hasAllowedHosts = allowedHosts.length > 0
  && allowedHosts.every((host) => host.length > 0 && !host.includes('YOUR-CONSOLE-DOMAIN'));
const isUnconfigured = !hasStartUrl && !hasAllowedHosts;

if (environment === 'production' && isUnconfigured) {
  throw new Error(
    'Production console URL is not configured. Set startUrl and allowedHosts in config/production.json.'
  );
}
if (!isUnconfigured && (!hasStartUrl || !hasAllowedHosts)) {
  throw new Error('Remote console configuration is incomplete: set both startUrl and allowedHosts.');
}

function isTailscaleIPv4(hostname) {
  const parts = hostname.split('.');
  const octets = parts.map(Number);
  return parts.length === 4
    && parts.every((part, index) => /^[0-9]{1,3}$/.test(part)
      && octets[index] >= 0 && octets[index] <= 255)
    && octets[0] === 100
    && octets[1] >= 64 && octets[1] <= 127;
}

if (!isUnconfigured) {
  let url;
  try {
    url = new URL(startUrl);
  } catch {
    throw new Error('startUrl must be a valid absolute URL.');
  }

  const isHttps = url.protocol === 'https:';
  const isTailscaleHttp = environment !== 'production'
    && url.protocol === 'http:' && isTailscaleIPv4(url.hostname);
  if (!isHttps && !isTailscaleHttp) {
    throw new Error('The remote console URL must use HTTPS, or HTTP on a Tailscale IPv4 address (100.64.0.0/10).');
  }
  if (url.username || url.password) {
    throw new Error('Do not put credentials in startUrl.');
  }

  const normalizedAllowedHosts = allowedHosts.map((host) => host.toLowerCase());
  if (!normalizedAllowedHosts.includes(url.hostname.toLowerCase())) {
    throw new Error('startUrl hostname must be included in allowedHosts.');
  }
} else {
  console.warn(
    'WARNING: ' + environment + ' remote console is not configured. The APK will show setup instructions '
    + 'instead of opening a website. Set startUrl and allowedHosts, then sync and rebuild.'
  );
}

mkdirSync(resolve('www'), { recursive: true });
writeFileSync(outputPath, JSON.stringify({
  environment,
  startUrl,
  allowedHosts
}, null, 2) + '\n');

console.log('Prepared ' + environment + ' remote console configuration.');
