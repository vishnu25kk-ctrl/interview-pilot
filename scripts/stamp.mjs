// Stamps index.html with a content hash, so browsers never mix old and new files after a release.
// Run "npm run stamp" after changing anything in css/, js/ or data/. A test fails if it is stale.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');

export function stamped() {
  const modules = ['js', 'data'].flatMap(dir => readdirSync(new URL(dir, root)).filter(f => f.endsWith('.js')).sort().map(f => `./${dir}/${f}`));
  const hash = createHash('sha256');
  for (const file of ['./css/app.css', ...modules]) hash.update(file + '\n' + read(file));
  const v = hash.digest('hex').slice(0, 10);
  const map = JSON.stringify({imports:Object.fromEntries(modules.map(m => [m, `${m}?v=${v}`]))});
  return read('index.html')
    .replace(/\n  <script type="importmap">.*?<\/script>/s, '')
    .replace(/\.\/css\/app\.css(\?v=\w+)?"/, `./css/app.css?v=${v}"`)
    .replace(/\n  <script type="module" src="\.\/js\/app\.js(\?v=\w+)?"/, `\n  <script type="importmap">${map}</script>\n  <script type="module" src="./js/app.js?v=${v}"`);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(new URL('index.html', root), stamped());
