/* THE COMPANIONS, HEALTH SYNC AND SLEEP, GOALS AND FRIENDS (#companions, #health, #goals;
   28 Dec 2026). The words: none of them makes a claim the page may not make, and nothing
   says it is coming. The page: a companion can be picked, dressed and turned; a device and
   a night can be chosen; pictures load only when near; it stands still under Reduce Motion
   and never scrolls sideways. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const section = id => (html.match(new RegExp(`<section class="[a-z]+" id="${id}"[\\s\\S]*?<\\/section>`)) || [])[0];
const pals = section('companions'), health = section('health'), goals = section('goals');
assert(health && goals, 'The health part and the goals part are on the page');
const part = (pals || '') + health + goals, withThem = !!pals;

/* 1. The words, alt texts included. */
const words = (part.replace(/<[^>]*?\salt="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const banned = [
  [/[\u2014\u2013]/, 'a long dash'],
  [/\b(?:identif\w*|diagnos\w*|analys\w*|analyz\w*|verif\w*|confirm\w*)\b/i, 'a word the page may not use'],
  [/\b(?:monitor\w*|detect\w*|prevent\w*|treats?|treating|treatment|cures?|heal(?:s|ed|ing)?|improv\w*|healthier|clinical\w*)\b/i, 'a health claim'],
  [/\bsprites?\b/i, 'the old name for companions'],
  [/\b(?:openai|chatgpt|anthropic|claude|google|samsung|oura|whoop|garmin|fitbit|spotify|strava|apple watch|fitness\+)\b/i, "another company's name"],
  [/\b(?:prizes?|win|winner|cash|reward\w*|streaks?|hurry|don't miss|limited time)\b/i, 'a prize or pressure'],
  [/\b(?:depress\w*|anxiety)\b/i, 'a condition'],
  [/\bultra rare\b/i, 'a companion that is not built'],
  [/\bcrowns?\b/i, 'crown: no companion wears one'],
  [/points?[^.]{0,60}\b(?:doses?|medicines?|tablets?|pills?)\b|\b(?:doses?|medicines?|tablets?|pills?)\b[^.]{0,60}points?/i, 'points beside medicines'],
];
for (const [re, what] of banned) assert(!re.test(words), `No ${what}: “${(words.match(re) || [])[0]}”`);
const spoken = html.replace(/<[^>]*\salt="([^"]*)"[^>]*>/g, ' $1 ');
assert(!/coming soon|next version/i.test(spoken), 'No label says "Coming soon"');
/* The app is not out: one plain line says so, at the head of the first of these parts. */
const line = 'Everything you see here is on its way. It is not in the App Store yet.';
assert(spoken.split(line).length === 2 && (spoken.match(/on its way|not in the App Store yet/g) || []).length === 2 && (pals || health).includes(`<p class="part-note">${line}</p>`), 'One line, once, says that the app is not in the App Store yet');
const cards = [...goals.matchAll(/<(li|article) class="next-card[^"]*"[^>]*id="([^"]+)"[\s\S]*?<\/\1>/g)];
assert(cards.length >= 9, `All the cards are there (${cards.length})`);
for (const [card, , id] of cards) assert(/<img [^>]*alt="[^"]{12,}"/.test(card), `${id} has a described picture`);
if (withThem) {
  const all = [...pals.matchAll(/<button type="button" data-pal="([^"]+)" data-line="([^"]+)"(?: data-tier="(\d)")? data-glow="[0-9A-F]{6}"(?: data-secret="([^"]+)")?><img src="\/([^"]+)"[^>]*><span>([^<]+)<\/span>/g)].map(m => ({key: m[1], line: m[2], tier: +m[3] || 0, secret: m[4], src: m[5], said: m[6], name: m[4] || m[6]}));
  assert.equal(all.length, 48, 'All 48 of them, the orange orb first'); assert.equal(all[0].key, 'orb');
  assert.equal(new Set(all.map(p => p.name)).size, 48, 'Each with a name of its own');
  assert.deepEqual([1, 2, 3].map(n => all.filter(p => p.tier === n).map(p => p.name).sort()), [['Cloud', 'Smoky Shadow'], ['Moon Rabbit', 'Peacock', 'Phoenix', 'Sky Guardian', 'Spirit Fox', 'Thunder', 'Tide Koi'], ['Monkey King', 'Nine-Tailed Fox']], 'The eleven that goals unlock, each at the level the app gives it');
  assert(all.every(p => !!p.tier === !!p.secret) && all.filter(p => p.secret).every(p => /^Mystery companion, (?:rare|legendary|super rare)$/.test(p.said) && p.src.endsWith('-qs.webp')), 'Those eleven stand in the dark, without their names');
  for (const p of all) {
    assert(fs.existsSync(path.join(root, p.src)), `Its small picture is there: ${p.src}`);
    if (p.key !== 'orb') for (const end of p.secret ? ['', '-m', '-f', '-q', '-qf'] : ['', '-m', '-f', '-t']) assert(fs.existsSync(path.join(root, `img/pals/${p.key}${end}.webp`)), `${p.name} has its picture ${end}`);
  }
  for (const p of all) if (!p.secret && p.key !== 'orb') assert(fs.existsSync(path.join(root, `img/pals/${p.key}-r.webp`)), `${p.name} can run and lie down`);
  assert((html.match(/class="hero-pal /g) || []).length === 1 && !/hero-mate|hero-crowd/.test(html), 'One companion in the opening, on the phone\'s screen, and nobody beside the phone');
  assert(/<div class="mascot" aria-hidden="true"><div class="mascot-body"><img src="\/img\/orb-mascot\.png"/.test(html), 'The corner keeps the orange orb');
  assert(/which one comes is a surprise, and never one you already have/.test(words), 'Nobody is told they can pick which one they unlock');
  assert(/It changes how your AI looks, never what it says\./.test(words) && /Safety and emergency replies always show the plain orange orb\./.test(words), 'What a companion does not change');
}
assert(/The numbers here are made up, and the devices are drawings\./.test(words) && (words.match(/numbers here are made up/g) || []).length === 2, 'Made-up numbers are called made up, by day and by night');
assert(/What shows depends on your device and what it adds to Apple Health\./.test(words), 'No promise about what a device can do');
assert(/No scores and no warnings\./.test(words) && /it marks the date only/.test(words), 'Readings only: no score, no warning, no cause');
assert(!/\b(?:good|bad|better|poor|deep|light|REM) (?:sleep|night)\b|\bbedtime\b/i.test(words), 'Nothing about a good or a bad night, or stages of sleep');
assert(!/\b\d+ points?\b/i.test(words), 'No number of points');
/* Made without the companions, nothing of them is left: no picture, no film, no name. */
{
  const to = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'site-')), 'without');
  require('node:child_process').execFileSync(process.execPath, [path.join(root, 'tools/without-companions.cjs'), to]);
  const bare = fs.readFileSync(path.join(to, 'index.html'), 'utf8');
  assert.equal(bare.split(line).length, 2, 'The page without them says it too, once');
  assert(!/COMPANIONS O(?:N|FF)|\/next\/companions\/|\/img\/pals|01-home-pal|_pals\.css|pals\.js"|is-pal|Monkey King|Smoky Shadow|surprise companion|AI companion/.test(bare), 'Nothing of the companions is left in the page made without them');
  for (const gone of ['img/pals', 'img/next/companions', 'img/app/01-home-pal-660.webp', 'pals.js', '_pals.css']) assert(!fs.existsSync(path.join(to, gone)), `Nor is ${gone}`);
  for (const [, src] of bare.matchAll(/(?:src|href)="\/([^"]+)"/g)) if (/\.\w+$/.test(src.split('?')[0])) assert(fs.existsSync(path.join(to, src.split('?')[0])), `The page without them asks for nothing that is gone: ${src}`);
  for (const tag of ['div', 'section', 'li', 'ul', 'ol', 'p']) for (const [name, text] of [['with', html], ['without', bare.replace(/<!--[\s\S]*?-->/g, '')]])
    assert.equal((text.match(new RegExp(`<${tag}[ >]`, 'g')) || []).length, (text.match(new RegExp(`</${tag}>`, 'g')) || []).length, `Every <${tag}> is closed, ${name} them`);
  fs.rmSync(path.dirname(to), {recursive: true, force: true});
}
assert(/Everything is off until you choose who sees it\./.test(words), 'The approved sentence about sharing, word for word');
for (const [, src] of part.matchAll(/(?:src|href)="\/([^"]+)"/g)) if (/\.\w+$/.test(src)) assert(fs.existsSync(path.join(root, src)), `File is there: ${src}`);

/* 2. The page. */
const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => {
  const name = new URL(req.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
  fs.stat(file, (error, st) => {
    if (error || !st.isFile()) { res.writeHead(404); return res.end(); }
    const head = {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes'};
    const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
    if (!range) { res.writeHead(200, {...head, 'Content-Length': st.size}); return fs.createReadStream(file).pipe(res); }
    const start = +range[1], end = range[2] ? +range[2] : st.size - 1;
    res.writeHead(206, {...head, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1});
    fs.createReadStream(file, {start, end}).pipe(res);
  });
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    for (const [width, height, motion, scheme] of [[390, 844, 'no-preference', 'light'], [390, 844, 'reduce', 'dark'], [320, 640, 'reduce', 'light'], [1440, 900, 'no-preference', 'dark'], [1440, 900, 'reduce', 'light'], [820, 1180, 'reduce', 'light']]) {
      const at = `at ${width}, ${motion === 'reduce' ? 'Reduce Motion' : 'motion'}, ${scheme}`;
      const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: motion, colorScheme: scheme, isMobile: width < 600, hasTouch: width < 600});
      const page = await ctx.newPage(), errors = [], asked = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
      page.on('request', r => { if (/\/img\/(next|health)\/|\/img\/pals\/(phone|\w+-t\.)/.test(r.url())) asked.push(r.url()); });
      await page.goto(base + '/', {waitUntil: 'load'});
      if (withThem && motion !== 'reduce') {
        const is = (...names) => page.waitForFunction(n => n.every(c => document.querySelector('.hero-pal').classList.contains(c)), names, {timeout: 15000, polling: 'raf'});
        await is('is-acting');
        const sides = [];
        for (const side of ['98%', '2%', '98%', '2%']) { await page.waitForFunction(s => { const h = document.querySelector('.hero-hit'); return h && h.style.left === s; }, side, {timeout: 6000, polling: 'raf'}); sides.push(side); }
        await is('is-lying');
        assert.equal(sides.length, 4, `It runs from side to side and bumps into the phone four times ${at}`);
        await page.waitForTimeout(900);
        const lies = await page.locator('.hero-screen').evaluate(s => { const g = s.getBoundingClientRect(), r = s.querySelector('.run-in').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return {in: x > g.left + g.width * .3 && x < g.left + g.width * .7 && y > g.top && y < g.top + g.height * .5, moving: s.querySelector('.run-in').getAnimations().length}; });
        assert.deepEqual(lies, {in: true, moving: 2}, `Then it lies there on the screen, breathing ${at}`);
      }
      await page.waitForTimeout(500);
      if (withThem) {
        if (motion === 'reduce') assert.deepEqual(await page.locator('.hero-pal').evaluate(h => [h.classList.contains('is-acting'), h.querySelector('.pal').style.transform]), [false, ''], `It simply stands there ${at}`);
        const orb = await page.locator('.mascot').boundingBox();
        assert(orb.x < 20 && orb.x + orb.width < width / 2, `The orange orb is at the top left ${at}: ${JSON.stringify(orb)}`);
      }
      assert.equal(asked.length, 0, `At the top of the page no screen, device or turning picture of these parts has loaded ${at}: ${asked[0]}`);
      const top = await page.locator('#goals').evaluate(e => e.getBoundingClientRect().top + scrollY), tall = await page.locator('#goals').evaluate(e => e.offsetHeight);
      for (let y = top - height; y < top + tall; y += height * .5) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(140); }
      await page.waitForTimeout(900);
      const seen = await page.locator('#goals').evaluate(sec => ({
        dim: [...sec.querySelectorAll('.next-card')].filter(c => getComputedStyle(c).opacity !== '1').map(c => c.id),
        broken: [...sec.querySelectorAll('img')].filter(i => !i.complete || !i.naturalWidth).map(i => i.currentSrc || i.src),
        wide: [...sec.querySelectorAll('.next-card, .next-card h3, .next-card p')].filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).length,
      }));
      assert.deepEqual(seen, {dim: [], broken: [], wide: 0}, `Every card is in, whole and lit ${at}`);
      // The whole page, top to bottom: pushed sideways at every stop, it must not move. (A rounding of 1px is let through.)
      const pageTall = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < pageTall; y += height * .45) {
        await page.evaluate(v => scrollTo({top: v, left: 0, behavior: 'instant'}), y); await page.waitForTimeout(70);
        const moved = await page.evaluate(() => { scrollTo({top: scrollY, left: 60, behavior: 'instant'}); const x = scrollX; scrollTo({top: scrollY, left: 0, behavior: 'instant'}); return x; });
        assert(moved <= 1, `No sideways scroll ${at}: ${moved}px at ${Math.round(y)}`);
      }
      assert.equal(await page.locator('#goals').evaluate(e => e.classList.contains('is-moving')), motion !== 'reduce', `Moves only when motion is welcome ${at}`);
      /* Used like a visitor would. */
      const show = sel => page.evaluate(q => { const e = document.querySelector(q); scrollTo({top: e.getBoundingClientRect().top + scrollY - 90, behavior: 'instant'}); }, sel);
      const act = sel => page.evaluate(q => document.querySelector(q).click(), sel);
      if (withThem) {
        const shown = sel => page.locator(sel + ' .pal').getAttribute('data-pal');
        await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'})); await page.waitForTimeout(400);
        await page.waitForTimeout(1500);
        const mid = await page.locator('.run-in').evaluate(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .47]; });
        await (width < 600 ? page.touchscreen.tap(...mid) : page.mouse.click(...mid));
        if (motion === 'reduce') { await page.waitForTimeout(100); assert(await page.locator('.hero-pal').evaluate(h => h.classList.contains('is-happy') && !h.classList.contains('is-acting')), `A tap makes it smile, and nothing runs ${at}`); }
        else { await page.waitForFunction(() => { const h = document.querySelector('.hero-pal'); return h.classList.contains('is-acting') && !h.classList.contains('is-lying'); }, null, {timeout: 3000, polling: 'raf'}); await page.waitForFunction(() => document.querySelector('.hero-hit'), null, {timeout: 4000, polling: 'raf'}); }
        /* Pausing: everything that moves by itself and never ends stops, all the way down the page. */
        assert.equal(await page.locator('.hold-all:visible').count(), motion === 'reduce' ? 0 : 2, `A way to pause wherever something moves by itself ${at}`);
        if (motion !== 'reduce') {
          await page.locator('.hold-all--hero').click(); await page.waitForTimeout(300);
          assert.deepEqual(await page.locator('.hold-all').evaluateAll(l => l.map(b => b.getAttribute('aria-label') || b.textContent)), ['Play the movement', 'Play the movement'], `Both buttons say what they do next ${at}`);
          const lying = await page.locator('.hero-pal .pal').evaluate(p => p.style.transform); await page.waitForTimeout(400);
          assert.equal(await page.locator('.hero-pal .pal').evaluate(p => p.style.transform), lying, `Paused, it stops running ${at}`);
          const moving = new Set();
          for (let y = 0; y < pageTall; y += height * .8) {
            await page.evaluate(v => scrollTo({top: v, behavior: 'instant'}), y); await page.waitForTimeout(90);
            for (const name of await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.timeline === document.timeline && a.effect.getTiming().iterations === Infinity).map(a => `${a.animationName} on ${a.effect.target.className || a.effect.target.tagName}${a.effect.pseudoElement || ''}`))) moving.add(name);
          }
          assert.deepEqual([...moving], [], `Paused, nothing goes on by itself ${at}`);
          await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'})); await page.waitForTimeout(300);
          await page.locator('.hold-all--hero').click(); await page.waitForTimeout(300);
          assert.equal(await page.locator('.run-in').evaluate(e => e.getAnimations().filter(a => a.playState === 'running').length), 2, `and played again, it moves again ${at}`);
        }
        /* Scrolling: it gets up and stands where Home has it, for the dive. */
        await page.evaluate(() => scrollTo({top: innerHeight * .4, behavior: 'instant'})); await page.waitForTimeout(700);
        assert.deepEqual(await page.locator('.hero-pal').evaluate(h => [h.classList.contains('is-acting') && h.closest('.hero').classList.contains('is-stage'), h.closest('.hero').classList.contains('is-stage') ? h.querySelector('.pal').style.transform : '']), [false, ''], `It gets up as the page scrolls ${at}`);
        const first = 'peppermint';
        await show('.pals-stage'); await page.waitForTimeout(500);
        await act('[data-pal="peppermint"]'); await page.waitForTimeout(1200);
        assert.deepEqual([await shown('.pals-stage'), await shown('.hero-pal'), await page.locator('.hero-pal').getAttribute('aria-label')], [first, first, 'Peppermint, on the phone. Tap to make it run.'], `The one you pick is the one on the phone ${at}`);
        assert.equal(await page.locator('.mascot .pal').count(), 0, `and the corner keeps the orange orb ${at}`);
        const card = () => page.locator('.pals-card').evaluate(c => ['.pals-name', '.pals-line', '.pals-level'].map(q => c.querySelector(q).textContent));
        await act('[data-pal="guardian"]'); await page.waitForTimeout(1200);
        assert.deepEqual([await shown('.pals-stage'), await card(), await shown('.hero-pal')], ['guardian', ['Who is this?', 'A hint: white wings and a soft halo', 'Legendary. Unlock it with goals'], first], `One of the eleven stands in the dark, and is not yours yet ${at}`);
        assert(await page.locator('.pals-stage .pal').evaluate(p => p.classList.contains('is-secret') && p.querySelector('img').getAttribute('src').endsWith('guardian-q.webp')) && await page.locator('.pals-things button:enabled').count() === 0, `as a shadow, which nobody dresses ${at}`);
        await act('[data-do="turn"]'); await page.waitForTimeout(300);
        assert(!await page.evaluate(() => document.querySelector('.pals-stage').classList.contains('is-turned')), `or turns round ${at}`);
        await act('[data-do="power"]'); await page.waitForFunction(() => document.querySelector('.pals-name').textContent === 'Sky Guardian', null, {timeout: 5000});
        assert(!await page.locator('.pals-stage .pal').evaluate(p => p.classList.contains('is-secret')), `Powered up, it is lit for a moment ${at}`);
        await page.waitForFunction(() => document.querySelector('.pals-name').textContent === 'Who is this?' && document.querySelector('.pals-stage .pal').classList.contains('is-secret'), null, {timeout: 5000});
        await act('[data-pal="gumdrop"]'); await page.waitForTimeout(1200);
        assert.deepEqual([await shown('.pals-stage'), await page.locator('.pals-name').innerText(), await page.locator('.pals-level').innerText(), await page.locator('.pals-grid [aria-pressed="true"]').count()], ['gumdrop', 'Gumdrop', 'Open from the start', 1], `A tap in the list puts it on the stage ${at}`);
        await act('[data-show="goals"]');
        assert.equal(await page.locator('.pals-grid li:visible').count(), 11, `Eleven to unlock with goals ${at}`);
        await act('[data-show="open"]');
        assert.equal(await page.locator('.pals-grid li:visible').count(), 37, `Thirty-seven open from the start ${at}`);
        await act('[data-show="all"]');
        await act('[data-thing="beanie"]'); await act('[data-thing="scarf"]'); await act('[data-thing="cowboy"]');
        assert.deepEqual(await page.locator('.pal-worn img').evaluateAll(l => l.map(i => i.dataset.thing)), ['scarf', 'cowboy'], `It wears one hat at a time ${at}`);
        await act('[data-do="turn"]');
        await page.waitForFunction(() => document.querySelector('.pals-stage').classList.contains('is-turned'), null, {timeout: 5000});
        if (motion !== 'reduce') await page.waitForFunction(() => !document.querySelector('.pals-stage').classList.contains('is-turned'), null, {timeout: 5000});
        else { await page.waitForTimeout(700); assert(await page.evaluate(() => document.querySelector('.pals-stage').classList.contains('is-turned')), `Under Reduce Motion it turns by a quarter and stays ${at}`); }
        await act('[data-pal="orb"]'); await page.waitForTimeout(1100);
        assert.deepEqual([await page.locator('.hero').evaluate(h => h.classList.contains('hero--orb')), (await page.locator('.hero-screen > img').getAttribute('src'))], [true, '/img/app/00-home-660.webp'], `The orange orb is there to pick too, everywhere ${at}`);
        await act('[data-pal="frost"]'); await page.waitForTimeout(1100);
        assert.equal(await page.locator('.hero-screen > img').getAttribute('src'), '/img/app/01-home-pal-660.webp', `and back ${at}`);
        assert.equal(await page.locator('.pal-host .pal > img').evaluateAll(l => l.filter(i => i.currentSrc && i.complete && !i.naturalWidth).length), 0, `No broken companion ${at}`);
      }
      await show('.sync'); await page.waitForTimeout(700);
      for (const [device, n] of [['ring', 6], ['iPhone', 3], ['watch', 12]]) {
        await act(`.sync-device[data-device="${device}"]`); await page.waitForTimeout(motion === 'reduce' ? 80 : 2100);
        const reads = await page.locator('.sync-reads .is-on').evaluateAll(l => l.map(e => e.innerText.replace(/\s+/g, ' ')));
        assert.equal(reads.length, n, `A ${device} lights ${n} readings ${at}`);
        assert(reads.every(r => r.endsWith('from your ' + device)), `and each says so ${at}: ${reads[0]}`);
        assert(device === 'iPhone' ? !reads.some(r => /^(Sleep|Blood|Wrist)/.test(r)) : reads[0].startsWith('Sleep 7 h 12 min'), `Only what it can add ${at}: ${reads[0]}`);
      }
      await show('.night-card'); await page.waitForTimeout(300);
      await act('.night-bars li:nth-child(6) button'); await page.waitForTimeout(motion === 'reduce' ? 60 : 900);
      assert.deepEqual([await page.locator('.night-long').innerText(), await page.locator('.night-when').innerText(), await page.locator('.night-bars [aria-pressed="true"]').count()], ['6 h 20 min', 'Friday night', 1], `A tapped night says how long it was ${at}`);
      const nights = await page.locator('.night-bars button').evaluateAll(l => l.map(b => { const m = b.dataset.long.match(/(\d+) h (\d+)/); return [+m[1] * 60 + +m[2], +getComputedStyle(b).getPropertyValue('--h')]; }));
      assert(nights.length === 7 && nights.every(([m, h]) => Math.abs(m / 60 - h) < .01), `Seven bars as tall as their hours ${at}`);
      const mean = Math.round(nights.reduce((s, n) => s + n[0], 0) / 7);
      assert((await page.locator('.night-mean').innerText()).endsWith(`${Math.floor(mean / 60)} h ${mean % 60} min`), `and their true average ${at}`);
      assert.deepEqual(errors, [], `No errors ${at}`);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log('Companions, health and goals: words, pictures, motion, width and what a tap does are as they should be.');
})().catch(error => { console.error(error); process.exit(1); });
