/* THE PAGE WITHOUT THE COMPANIONS (28 Dec 2026).

   node tools/without-companions.cjs            changes this folder
   node tools/without-companions.cjs <folder>   makes a copy without them there, to look at

   For a page that shows only the orange orb. This takes out every companion but that
   one: the words and pictures between the COMPANIONS ON marks in index.html , and their own files (GONE
   below), so nothing of them is on the server either. What stands in COMPANIONS OFF
   takes their place. To have them back: git checkout. */
const fs = require('node:fs'), path = require('node:path');
let root = path.resolve(__dirname, '..');
if (process.argv[2]) {
  const to = path.resolve(process.argv[2]);
  if (fs.existsSync(to)) { console.error(`${to} is already there`); process.exit(1); }
  fs.cpSync(root, to, {recursive: true, filter: from => !/\/(\.git|node_modules)$/.test(from)}); root = to;
}
const page = path.join(root, 'index.html');
const html = fs.readFileSync(page, 'utf8')
  .replace(/[ \t]*<!-- COMPANIONS ON[\s\S]*?<!-- \/COMPANIONS ON -->\n?/g, m => /\n$/.test(m) && !/^\s*<!-- COMPANIONS ON -->\S/.test(m) ? '' : m.match(/^[ \t]*/)[0])
  .replace(/<!-- COMPANIONS OFF ([\s\S]*?) \/COMPANIONS OFF -->/g, '$1');
fs.writeFileSync(page, html);
const GONE = ['img/pals', 'img/cast', 'img/next/companions', 'img/app/01-home-pal-330.webp', 'img/app/01-home-pal-660.webp', 'img/app/01-home-pal-1206.webp', 'pals.js', 'cast.js', 'dive.js', '_cast.css', '_pals.css'];
for (const one of GONE) fs.rmSync(path.join(root, one), {recursive: true, force: true});
fs.renameSync(path.join(root, 'img/og-orb.jpg'), path.join(root, 'img/og.jpg')); // the picture a shared link shows: the orb alone
console.log(`Without the companions: ${root}`);
