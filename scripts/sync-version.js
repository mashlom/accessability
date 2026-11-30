// Runs from `npm version` (the "version" lifecycle script): copies the new
// package.json version into src/mashlom-a11y.js so MashlomA11y.version and the
// banner comment always match the published package.
const fs = require('fs');
const path = require('path');

const { version } = require('../package.json');
const file = path.join(__dirname, '..', 'src', 'mashlom-a11y.js');
const src = fs.readFileSync(file, 'utf8');
const out = src
  .replace(/(\* mashlom-a11y v)\d+\.\d+\.\d+\S*/, `$1${version}`)
  .replace(/(var VERSION = ')[^']*(';)/, `$1${version}$2`);
if (!out.includes(`var VERSION = '${version}';`)) {
  console.error('sync-version: could not find VERSION in src/mashlom-a11y.js');
  process.exit(1);
}
fs.writeFileSync(file, out);
console.log(`sync-version: src/mashlom-a11y.js -> ${version}`);
