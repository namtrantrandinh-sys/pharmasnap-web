/* THE RANKINGS' STAGE (rank.js, 31 Dec 2026). Each activity has its own ranking among friends, in
   Australia and in the world: the names and amounts add up, stay under what the app counts in a
   week, and the stage and the phone beside it always show the same one. */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');

/* 1. What is written. */
const KINDS = {steps: ['Steps', 'steps', 7 * 12000], running: ['Running', 'km', 7 * 10], cycling: ['Cycling', 'km', 7 * 25], swimming: ['Swimming', 'km', 7 * 2], points: ['All-round', 'points', 48]}, WHERE = ['friends', 'australia', 'world'];
const boards = [...html.matchAll(/<li data-board="([a-z]+)-([a-z]+)" data-looks="([^"]+)"(?: data-fourth="([^"]+)")?>([^<]+)\. You’re ((\d+)(?:st|nd|rd|th) of (\d+))\. ([^<]+)<\/li>/g)].map(([, kind, where, looks, fourth, three, you, place, people, after]) => ({kind, fourth, after, where, looks: looks.split(' '), you, place: +place, people: +people, rows: three.split(', ').map(x => x.split(' '))}));
assert.deepEqual(boards.map(b => `${b.kind}-${b.where}`).sort(), WHERE.flatMap(w => Object.keys(KINDS).map(k => `${k}-${w}`)).sort(), 'Every activity has its ranking in all three places');
const screens = new Map();
for (const {kind, where, looks, you, place, people, rows, fourth, after} of boards) {
  const name = `${kind}, ${where}`, amounts = rows.map(r => +r[1].replace(/,/g, '')), [, unit, most] = KINDS[kind];
  assert(rows.length === 3 && looks.length === 3 && rows.every(r => r.length === 3 && r[2] === unit), `${name}: three people, each with ${unit}`);
  assert(amounts[0] > amounts[1] && amounts[1] > amounts[2] && amounts[2] > 0, `${name}: from the most down`);
  assert(amounts[0] <= most, `${name}: no more than a week counts (${most} ${unit})`);
  assert(place <= people && (place > 3 || rows[place - 1][0] === 'You') && (place <= 3 || !rows.some(r => r[0] === 'You')), `${name}: you stand where it says: ${you}`);
  /* How far it is to the next place is what the amounts say, and nobody is told they are last or losing. */
  const at = rows.findIndex(r => r[0] === 'You'), [far, u, ...rest] = after.split(' ');
  if (at > 0) assert(Math.abs(+far.replace(/,/g, '') - (amounts[at - 1] - amounts[at])) < .001 && u === unit && rest.join(' ') === `to ${['1st', '2nd'][at - 1]}`, `${name}: ${after}`); else assert.equal(after, at ? `${far} ${u} so far` : 'Out in front', name);
  if (at < 0) assert(u === unit && +far.replace(/,/g, '') < amounts[2], `${name}: your own week: ${after}`);
  assert.equal(!!fourth, at === 2, name); if (fourth) { const f = fourth.split(' '); assert(f.length === 4 && f[3] === unit && +f[2].replace(/,/g, '') < amounts[2], `${name}: the one you pass has less`); }
  for (const look of looks) assert(fs.existsSync(path.join(root, `img/rank/${look}.webp`)), `${name}: ${look} is there`);
  const screen = fs.readFileSync(path.join(root, `img/show/friends-${kind}-${where}.webp`)), print = crypto.createHash('sha1').update(screen).digest('hex');
  assert(!screens.has(print), `${name}: the phone has its own screen for it, not that of ${screens.get(print)}`);
  screens.set(print, name);
}
for (const f of fs.readdirSync(path.join(root, 'img/rank'))) assert(html.includes(f.replace('.webp', '')), `No picture lies about unused: ${f}`);
const first = html.slice(html.indexOf('<div class="podium is-on"'), html.indexOf('<p class="kinds-more"')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
assert.equal(first, '2 QuietKoala18 33,150 steps 1 SunnyWombat27 38,420 steps 3 You 31,240 steps Steps You’re 3rd of 5 this week 1,910 steps to 2nd', 'Without the script the first ranking stands there');
assert.deepEqual(boards[0].rows.map(r => r.join(' ')), ['SunnyWombat27 38,420 steps', 'QuietKoala18 33,150 steps', 'You 31,240 steps'], 'and it is the same one');

/* 2. The page. */
const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  fs.readFile(file, (error, data) => { res.writeHead(error ? 404 : 200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'}); res.end(data); });
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch({channel: 'chrome', headless: true});
  const open = async (width, height, motion, more = {}) => {
    const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: motion, isMobile: width < 600, hasTouch: width < 600, ...more}), page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    await page.goto(base + '/', {waitUntil: 'load'});
    await page.locator('.podiums').evaluate(e => e.scrollIntoView({block: 'center', behavior: 'instant'}));
    const kind = k => page.locator(`.kinds li[data-kind="${k}"] button`).evaluate(b => b.click()), where = w => page.locator(`#friends-and-boards li[data-scene="${w}"] button`).evaluate(b => b.click());
    /* The stage has come to rest on this ranking, and the phone shows it too. */
    const shows = async b => {
      const want = [2, 1, 3].map(n => `${n} ${b.rows[n - 1].join(' ')}`).join(' ') + ` ${KINDS[b.kind][0]} You’re ${b.you} this week ${b.after}`;
      await page.waitForFunction(([want, screen]) => { const p = document.querySelector('.podium.is-on'), all = [...p.querySelectorAll('b, em, small, .podium-you span')].map(e => e.textContent).join(' '); return all === want && (document.querySelector('.show[data-show="friends"] .show-layer.is-front').getAttribute('src') || '').endsWith(screen); }, [want, `/friends-${b.kind}-${b.where}.webp`], {timeout: 9000}).catch(async () => assert.fail(`${b.kind}, ${b.where} at ${width}: ${await page.locator('.podium.is-on').innerText()}`));
      const now = await page.evaluate(() => ({on: document.querySelectorAll('.podium.is-on').length, pressed: [...document.querySelectorAll('.kinds [aria-pressed="true"]')].map(x => x.parentElement.dataset.kind), step: [...document.querySelectorAll('#friends-and-boards .show-steps [aria-current]')].map(x => x.parentElement.dataset.scene), looks: [...document.querySelectorAll('.podium.is-on img:not(.leaver)')].map(i => i.getAttribute('src').match(/rank\/(.+)\.webp/)[1]), sky: document.querySelector('.next-card--stage').dataset.scene, says: document.querySelector('#friends-and-boards .show-say').textContent}));
      assert.deepEqual([now.on, now.pressed, now.step, now.sky, now.looks], [1, [b.kind], [b.where], b.where, [1, 0, 2].map(i => b.looks[i])], `One ranking, its buttons and its companions: ${b.kind}, ${b.where}`);
      return now;
    };
    return {ctx, page, errors, kind, where, shows};
  };
  const of = (k, w) => boards.find(b => b.kind === k && b.where === w);
  try {
    const picks = async (width, height, motion, w) => {
      const {ctx, page, errors, kind, where, shows} = await open(width, height, motion);
      for (const [i, k] of Object.keys(KINDS).entries()) {
        await kind(k);
        if (!i) await where(w);                                               // the activity stays when the place changes
        const {says} = await shows(of(k, w));
        assert(says.startsWith(`${KINDS[k][0]}, `) && says.includes(of(k, w).rows[0].join(' ')) && says.endsWith(`You’re ${of(k, w).you}. ${of(k, w).after}.`), `It is said aloud too: ${says}`);
        if (motion === 'reduce') assert.equal(await page.evaluate(() => document.querySelector('.podiums').getAnimations({subtree: true}).length), 0, 'Reduce Motion: nothing moves');
        const bad = await page.evaluate(() => { const out = [], fits = document.documentElement.clientWidth; for (const b of document.querySelectorAll('.kinds button')) { const r = b.getBoundingClientRect(); if (r.height < 44 || r.width < 44 || r.right > fits || b.scrollWidth > b.clientWidth + 1) out.push(b.textContent); } for (const s of document.querySelectorAll('.podium.is-on .step, .podium.is-on .podium-you')) if (s.scrollWidth > s.clientWidth + 1 || s.scrollHeight > s.clientHeight + 1) out.push(s.textContent); const [name, line] = ['b', 'span'].map(q => document.querySelector(`.podium.is-on .podium-you > ${q}`).getBoundingClientRect()); if (Math.abs(name.bottom - line.bottom) > 4) out.push('two lines: ' + line.width); return out; });
        assert.deepEqual(bad, [], `Everything fits and is big enough to tap at ${width}: ${k}, ${w}`);
      }
      assert.deepEqual(errors, []); await ctx.close();
    };
    /* Among friends you begin one place lower and climb; the week itself ends the same. */
    const climbs = async (width, height, k, early, late) => {
      const {ctx, page, errors, kind, shows} = await open(width, height, 'no-preference');
      await kind(k);
      for (const you of [early, late]) await page.waitForFunction(you => document.querySelector('.podium.is-on .podium-you span').textContent === `You’re ${you} of 5 this week`, you, {timeout: 6000});
      await shows(of(k, 'friends')); await page.waitForTimeout(1200);
      assert.equal(await page.locator('.leaver').count(), 0, 'Three on the steps, nobody left over'); assert.deepEqual(errors, []); await ctx.close();
    };
    /* By itself it goes from one activity to the next; paused, it stands still with the whole amounts. */
    const plays = async (width, height) => {
      const {ctx, page, errors, shows} = await open(width, height, 'no-preference');
      await shows(of('running', 'friends')); await shows(of('running', 'australia')); await shows(of('cycling', 'australia'));
      await page.evaluate(() => document.querySelector('.hold-all--hero').click()); await page.waitForTimeout(150);
      const at = () => page.locator('.podium.is-on').evaluate(p => p.textContent + p.getAnimations({subtree: true}).filter(a => a.playState === 'running').length), was = await at();
      await page.waitForTimeout(1500); assert.equal(await at(), was, 'Paused, it stands still'); assert(was.endsWith('0') && /You’re 19th of 38/.test(was), was);
      assert.deepEqual(errors, []); await ctx.close();
    };
    /* On a laptop the whole stage is in sight when you come to it from the menu, with the bar that shows how far it is. */
    const seen = async (width, height) => {
      const {ctx, page} = await open(width, height, 'reduce');
      await page.evaluate(() => document.querySelector('.journey a[href="#friends-and-boards"]').click()); await page.waitForTimeout(900);
      const [top, foot] = await page.evaluate(() => ['.next-copy h4', '.podium.is-on .podium-you'].map((q, i) => document.querySelector('#friends-and-boards ' + q).getBoundingClientRect()[i ? 'bottom' : 'top']));
      assert(top > 60 && foot <= height, `The stage fits a window of ${width} by ${height}: ${Math.round(top)} to ${Math.round(foot)}`); await ctx.close();
    };
    const plain = async () => {
      const {ctx, page} = await open(1440, 900, 'no-preference', {javaScriptEnabled: false}).catch(e => ({e}));
      if (!page) return;
      assert.equal(await page.locator('.podium:visible').count(), 1); assert.equal(await page.locator('.kinds button').count(), 0); assert.equal(await page.locator('.ranks').isVisible(), false);
      await ctx.close();
    };
    await Promise.all([picks(1440, 900, 'no-preference', 'australia'), picks(390, 844, 'no-preference', 'world'), picks(375, 667, 'reduce', 'friends')]);
    await Promise.all([picks(320, 640, 'reduce', 'world'), picks(820, 1180, 'reduce', 'australia'), plays(1440, 900), plays(390, 844), plain()]);
    await Promise.all([climbs(1440, 900, 'steps', '4th', '3rd'), climbs(390, 844, 'running', '3rd', '2nd'), climbs(1440, 900, 'swimming', '2nd', '1st')]);
    await Promise.all([seen(1440, 900), seen(1440, 800), seen(1280, 800)]);
  } finally { await browser.close(); server.close(); }
  console.log('The rankings: every activity, in all three places, the same on the stage and on the phone.');
})().catch(error => { console.error(error); process.exit(1); });
