import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Keep the portable page at site/index.html. The Worker serves the copy under /effort-map/.
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, 'dist');
const outputs = new Map([
  ['_headers', 'deploy/_headers'],
  ['effort-map/index.html', 'site/index.html'],
  ['effort-map/effort-map.png', 'deploy/effort-map.png'],
]);

function stop() {
  throw new Error('Unexpected package contents. Inspect the files and package from a clean checkout.');
}

// Repeated builds can replace the three generated files. Never delete or ship leftovers.
function checkDirectory(dir, prefix = '') {
  const stat = fs.lstatSync(dir, {throwIfNoEntry: false});
  if (!stat) return;
  if (!stat.isDirectory()) stop();
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name);
    const key = prefix + name;
    if (key === 'effort-map') {
      checkDirectory(file, 'effort-map/');
      continue;
    }
    const entry = fs.lstatSync(file);
    if (!outputs.has(key) || !entry.isFile() || entry.nlink !== 1) stop();
  }
}

checkDirectory(dist);
for (const source of outputs.values()) {
  const file = path.join(root, source);
  if (!fs.lstatSync(file, {throwIfNoEntry: false})?.isFile() || fs.realpathSync(file) !== file) stop();
}
fs.mkdirSync(path.join(dist, 'effort-map'), {recursive: true});
for (const [target, source] of outputs) {
  fs.copyFileSync(path.join(root, source), path.join(dist, target));
}
checkDirectory(dist);
console.log('Packaged the Effort Map page, preview and response headers.');
