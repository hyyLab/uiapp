import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const projectRoot = process.cwd();
const androidRoot = resolve(projectRoot, 'android');
const appRoot = resolve(androidRoot, 'app');
const javaTarget = resolve(
  appRoot,
  'src/main/java/com/hyylab/uiapp/MainActivity.java'
);
const manifestTarget = resolve(appRoot, 'src/main/AndroidManifest.xml');
const networkConfigTarget = resolve(
  appRoot,
  'src/main/res/xml/network_security_config.xml'
);

const mappings = [
  ['native-template/MainActivity.java', javaTarget],
  ['native-template/AndroidManifest.xml', manifestTarget],
  ['native-template/res/xml/network_security_config.xml', networkConfigTarget]
];

if (!existsSync(resolve(androidRoot, 'settings.gradle'))
    && !existsSync(resolve(androidRoot, 'settings.gradle.kts'))) {
  throw new Error(
    'Android project not found. Run "npm run cap:add:android" once before applying the native template.'
  );
}

for (const [source, target] of mappings) {
  const sourcePath = resolve(projectRoot, source);
  if (!existsSync(sourcePath)) {
    throw new Error(`Native template file is missing: ${source}`);
  }
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(sourcePath, target);
  console.log(`Applied ${source} -> ${target.slice(projectRoot.length + 1)}`);
}

console.log('Native UIAPP template applied. Re-run this command after regenerating android/.');
