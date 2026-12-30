/* THE APP PLAYING IN THE CARDS (show.js, 29 Dec 2026). Every screen it asks for is there; the first is
   in the page as a picture; the steps are buttons that show what they say; a visitor who taps is
   in charge; one phone at a time, twice through and then still; none while the movement is
   paused or under Reduce Motion, where a step simply shows its screen. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), js = fs.readFileSync(path.join(root, 'show.js'), 'utf8');
const SHOWS = new Function(js.slice(js.indexOf('const tap ='), js.indexOf('const STOP =')) + 'return SHOWS;')();

/* 1. The files and the words. */
const phones = [...html.matchAll(/<div class="calm-phone show" data-show="([^"]+)"(?: data-from="([^"]+)")?><img src="([^"]+)"[^>]*? alt="([^"]+)"/g)].map(([, name, from = '/img/show/', img, alt]) => ({name, from, img, alt}));
assert.equal(phones.length, (html.match(/data-show="/g) || []).length, 'Every phone that plays is found');
const used = new Set();
for (const {name, from, img, alt} of phones) {
  const show = SHOWS[name]; assert(show, `${name} has a story`); const of = show.of || name;
  const at = html.indexOf(`data-show="${name}"`), [from0, end] = [['<article', '</article>'], ['<li class="next-card', '</li>\n        <li class="next-card'], ['<li class="whole-tile', '\n        </li>']].map(([a, z]) => [html.lastIndexOf(a, at), z]).sort((a, b) => b[0] - a[0])[0];
  const card = html.slice(from0), steps = [...card.slice(0, card.indexOf(end) + 1 || undefined).matchAll(/<li data-say="([^"]{20,})">([^<]{4,})<\/li>/g)].slice(0, 3);
  assert.equal(steps.length, show.steps.length, `${name}: a line for each step, and what its screen shows`);
  assert(alt.length > 40, `${name}: its first picture is described`);
  const frames = [show.first, ...show.steps.flat().filter(a => a.to).map(a => a.to)];
  for (const frame of frames) {
    const file = path.join(root, from, `${of}-${frame}.webp`); used.add(file);
    assert(fs.existsSync(file), `${name}: its screen is there: ${frame}`);
    assert(fs.statSync(file).size < 130e3, `${name}: ${frame} is small enough to load on the way: ${fs.statSync(file).size}`);
  }
  if (name !== 'journal') assert.equal(img, `${from}${of}-${show.first}.webp`, `${name}: the picture in the page is the first screen`);
  for (const a of show.steps.flat()) if (a.do === 'tap') assert(a.x - a.w / 2 >= 0 && a.x + a.w / 2 <= 402 && a.y - a.h / 2 >= 50 && a.y + a.h / 2 <= 874, `${name}: the finger taps on the screen`);
}
for (const f of fs.existsSync(path.join(root, 'img/show')) ? fs.readdirSync(path.join(root, 'img/show')) : []) assert(used.has(path.join(root, 'img/show', f)) || html.includes(`/img/show/${f}`), `No screen lies about unused: ${f}`);

/* 2. The page. */
const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
  fs.readFile(file, (error, data) => { res.writeHead(error ? 404 : 200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'}); res.end(data); });
});
const pics = name => SHOWS[name].of || name, row = ['keep', 'sync', 'wins'], goals = phones.filter(p => p.name !== 'journal' && !row.includes(p.name)).map(p => p.name), ends = name => { let at = SHOWS[name].first; return SHOWS[name].steps.map(s => at = s.reduce((f, a) => a.to || f, at)); };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch({channel: 'chrome', headless: true});
  const open = async (width, height, motion, more = {}) => {
    const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: motion, isMobile: width < 600, hasTouch: width < 600, ...more}), page = await ctx.newPage(), errors = [], asked = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    page.on('request', r => { if (/\/img\/show\/|companions\/(?:unlock|friends|reminder)-/.test(r.url())) asked.push(r.url()); });
    await page.goto(base + '/', {waitUntil: 'load'});
    const at = `at ${width}, ${motion === 'reduce' ? 'Reduce Motion' : 'motion'}`;
    const phone = name => `.show[data-show="${name}"]`;
    const see = async name => { await page.locator(phone(name)).evaluate(e => e.scrollIntoView({block: 'center', behavior: 'instant'})); };
    const shown = async name => { await page.waitForSelector(phone(name) + ' .show-layer.is-front[src]', {state: 'attached'}); return page.locator(phone(name) + ' .show-layer.is-front').getAttribute('src'); };
    const step = (name, n) => page.locator(phone(name)).evaluate((e, i) => e.closest('li, article').querySelectorAll('.show-steps button')[i].click(), n);
    const now = name => page.locator(phone(name)).evaluate(e => { const c = e.closest('li, article'), b = [...c.querySelectorAll('.show-steps button')]; return {at: b.findIndex(x => x.getAttribute('aria-current') === 'step'), marked: b.filter(x => x.hasAttribute('aria-current')).length, says: c.querySelector('.show-say').textContent, said: b.map(x => x.parentElement.dataset.say), ring: getComputedStyle(e.querySelector('.show-ring')).opacity !== '0' && e.querySelector('.show-ring').classList.contains('is-on'), hint: !!c.querySelector('.show-how') && c.querySelector('.show-how').offsetHeight > 0}; });
    const is = (name, frame, ms) => page.waitForFunction(([q, f]) => (document.querySelector(q + ' .show-layer.is-front').getAttribute('src') || '').endsWith(f), [phone(name), `/${pics(name)}-${frame}.webp`], {timeout: ms});
    return {ctx, page, errors, asked, at, phone, see, shown, step, now, is};
  };
  const moving = page => page.evaluate(() => [...document.querySelectorAll('.show')].filter(s => s.getAnimations({subtree: true}).some(a => a.playState === 'running' && !a.animationName)).map(s => s.dataset.show));
  /* Everything that moved in the cards within so many milliseconds. */
  const moved = (page, ms) => page.evaluate(ms => new Promise(done => {
    const out = new Set(), from = performance.now();
    const look = () => { for (const s of document.querySelectorAll('.show')) if (s.getAnimations({subtree: true}).some(a => a.playState === 'running' && !a.animationName)) out.add(s.dataset.show); performance.now() - from < ms ? setTimeout(look, 60) : done([...out]); };
    look();
  }), ms);
  try {
    const plays = async ([width, height]) => {
      const {ctx, page, errors, asked, at, see, shown, step, now, is, phone} = await open(width, height, 'no-preference');
      assert.deepEqual(asked, [], `No screen loads at the top of the page ${at}`);
      const name = goals[0], first = SHOWS[name].first, last = ends(name);
      await see(name);
      await is(name, last[0], 9000);                                          // it plays by itself
      assert((await moving(page)).length <= 1, `One phone at a time ${at}`);
      assert((await now(name)).hint, `It says that you can tap ${at}`);
      /* A tap on a step: that step, its words, and then it waits. */
      await step(name, 1); await is(name, last[1], 15000);
      let n = await now(name);
      assert.deepEqual([n.at, n.marked, n.says], [1, 1, n.said[1]], `The step you tap is the one that shows ${at}`);
      await page.waitForFunction(q => document.querySelector(q + ' .show-ring').classList.contains('is-on'), phone(name), {timeout: 9000});
      const was = await shown(name); await page.waitForTimeout(1500);
      assert.equal(await shown(name), was, `and it waits for you ${at}`);
      /* A tap on the phone: the next step. */
      await page.locator(phone(name)).click(); await is(name, last[2], 15000);
      assert.equal((await now(name)).at, 2, `A tap on the phone goes on ${at}`);
      /* Another one takes over when it comes into view, and the pause button stops it. */
      const other = goals[goals.indexOf('carer')]; await see(other); await is(other, ends(other)[1], 15000);
      assert((await moving(page)).every(s => s === other), `Only the one you look at moves ${at}`);
      await page.evaluate(() => document.querySelector('.hold-all--hero').click()); await page.waitForTimeout(120);
      const held = await shown(other);
      assert.deepEqual(await moved(page, 3400), [], `Paused, it stands still ${at}`); assert.equal(await shown(other), held, `and stays so ${at}`);
      await page.evaluate(() => document.querySelector('.hold-all--hero').click());
      await page.waitForFunction(([q, f]) => document.querySelector(q + ' .show-layer.is-front').getAttribute('src') !== f, [phone(other), held], {timeout: 15000});
      const third = goals[goals.length - 1]; await see(third); await page.waitForTimeout(150);
      assert.deepEqual((await moved(page, 3400)).filter(n => n !== third), [], `The one you leave stops ${at}`);
      assert.deepEqual(errors, [], `No errors ${at}`); await ctx.close();
    };
    /* The three beside each other near the top: they take turns, the one you point at goes first,
       and one that you tapped waits for you. One above the other: the one you look at. */
    const turns = async ([width, height]) => {
      const {ctx, page, errors, at, see, shown, step, is, phone} = await open(width, height, 'no-preference'), wide = width > 1068;
      await see('keep');
      if (!wide) { for (const name of row) { await see(name); await is(name, ends(name)[0], 20000); assert.deepEqual((await moved(page, 900)).filter(n => n !== name), [], `Only ${name} moves ${at}`); } }
      else {
        await page.mouse.move(4, 4); await is('keep', ends('keep')[0], 20000);
        for (const name of ['sync', 'wins']) assert((await shown(name)).endsWith(`${pics(name)}-${SHOWS[name].first}.webp`), `${name} waits for its turn ${at}`);
        await is('sync', ends('sync')[0], 45000); assert((await moving(page)).length <= 1, `One at a time ${at}`);
        const box = await page.locator(phone('wins')).evaluate(e => { const r = e.closest('li').getBoundingClientRect(); return [r.x + r.width / 2, Math.min(innerHeight - 20, r.y + r.height / 2)]; });
        await page.mouse.move(...box); await is('wins', ends('wins')[0], 20000);
        assert.deepEqual((await moved(page, 900)).filter(n => n !== 'wins'), [], `The one you point at plays, the others wait ${at}`);
        await page.mouse.move(4, 4); await step('keep', 1); await is('keep', ends('keep')[1], 20000); await page.waitForTimeout(2200);
        assert.deepEqual(await moved(page, 2600), [], `After a tap the row waits for you ${at}`);
      }
      assert.deepEqual(errors, [], `No errors ${at}`); await ctx.close();
    };
    const stands = async ([width, height]) => {
      const {ctx, page, errors, at, see, shown, step, now, phone} = await open(width, height, 'reduce');
      for (const {name} of phones) {
        await see(name); await page.waitForTimeout(name === 'carer' ? 2600 : 250);
        const before = await shown(name); assert(before.endsWith(name === 'journal' ? '.webp' : `${pics(name)}-${SHOWS[name].first}.webp`), `${name} stands still ${at}: ${before}`);
        for (const [i, end] of ends(name).entries()) {
          await step(name, i); await page.waitForFunction(([q, f]) => document.querySelector(q + ' .show-layer.is-front').getAttribute('src').endsWith(f), [phone(name), `/${pics(name)}-${end}.webp`], {timeout: 5000});
          const n = await now(name); assert.deepEqual([n.at, n.says], [i, n.said[i]], `${name}: step ${i + 1} shows its screen at once ${at}`);
          assert.equal(await page.locator(phone(name)).evaluate(e => e.getAnimations({subtree: true}).length), 0, `${name}: nothing moves ${at}`);
        }
        assert(await page.locator(phone(name) + ' img').evaluateAll(l => l.every(i => !i.getAttribute('src') || i.naturalWidth > 0)), `${name}: no broken screen ${at}`);
        const small = await page.locator(phone(name)).evaluate(e => [...e.closest('li, article').querySelectorAll('.show-steps button')].map(b => b.getBoundingClientRect()).filter(r => r.height < 44 || r.right > innerWidth).length);
        assert.equal(small, 0, `${name}: every step is big enough to tap ${at}`);
      }
      assert.deepEqual(errors, [], `No errors ${at}`); await ctx.close();
    };
    const plain = async () => {                                                // without the script
      const {ctx, page, at} = await open(1440, 900, 'no-preference', {javaScriptEnabled: false});
      const steps = await page.locator('.show-steps li').allInnerTexts(), list = page.locator('#carer-mode');
      assert(steps.length === phones.reduce((n, p) => n + SHOWS[p.name].steps.length, 0) && steps.every(Boolean) && await page.locator('.show-steps button').count() === 0, `Without the script the steps are a plain list ${at}`);
      assert.equal(await page.locator('.show-how:visible').count(), 0, 'and nobody is told to tap');
      assert((await list.boundingBox()).height > 500 && await page.locator('#carer-mode .calm-phone > img').isVisible(), 'and the first screen stands there');
      await ctx.close();
    };
    await Promise.all([turns([1440, 900]), turns([390, 844]), plays([1440, 900]), plays([390, 844]), stands([1440, 900]), stands([390, 844]), stands([320, 640]), plain()]);
  } finally { await browser.close(); server.close(); }
  console.log('The app in the cards: its screens, steps, taps, pause and Reduce Motion are as they should be.');
})().catch(error => { console.error(error); process.exit(1); });
