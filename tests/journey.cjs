/* THE WAY THROUGH THE PAGE (index.html .journey, journey.js, _journey.css; 30 Dec 2026).
   node tests/journey.cjs. One menu, in the order of the page; every name goes to its part, whose
   heading lands below the bar; the part you are in is marked and in view; old links still land. */
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const nav = html.match(/<nav class="journey" aria-label="Parts of this page">([\s\S]*?)<\/nav>/)[1], ids = [...nav.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
assert(ids.length >= 9, 'The parts are there');
assert.equal((html.match(/<header[\s\S]*?<\/header>/)[0].match(/<nav/g) || []).length, 1, 'One menu, not two');
const at = ids.map(id => html.indexOf(` id="${id}"`)); assert(at.every((n, i) => n > 0 && (!i || n > at[i - 1])), `They stand in the order of the page: ${at}`);
/* Every place an older page or the app may have linked to. */
const OLD = ['main', 'everything', 'photograph', 'h-photo', 'ask', 'h-ask', 'voice-questions', 'saved-chats', 'live-talk', 'health-details', 'goals', 'track-and-goals', 'daily-goals', 'unlock-new-things', 'ladder', 'unlock', 'friends-and-boards', 'companions', 'health', 'apple-health', 'sleep', 'features', 'medicine-reminders', 'save-medicines', 'reminder-look', 'ingredients', 'carer-mode', 'features-title', 'journal', 'languages', 'pharmacies', 'pharmacy-finder', 'h-finder', 'nearby-products'];
for (const id of OLD) assert.equal((html.match(new RegExp(` id="${id}"`, 'g')) || []).length, 1, `An old link still lands somewhere: #${id}`);

const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => { const name = new URL(req.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name); fs.readFile(file, (e, d) => { res.writeHead(e ? 404 : 200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'}); res.end(d); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({channel: 'chrome', headless: true});
  const visit = async ([width, height, motion]) => {
    const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: motion, isMobile: width < 600, hasTouch: width < 600}), page = await ctx.newPage(), errors = [], where = `at ${width}, ${motion}`;
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base); await page.waitForTimeout(500);
    const small = width < 1180;
    assert.equal(await page.locator('.journey a').first().isVisible(), !small, `In the opening a small screen keeps the app's name ${where}`);
    assert.equal(await page.locator('.wordmark').isVisible(), true, `and the name is there ${where}`);
    const state = id => page.evaluate(id => {
      const to = document.getElementById(id), bar = document.querySelector('.bar-in').getBoundingClientRect(), row = document.querySelector('.journey').getBoundingClientRect(), on = [...document.querySelectorAll('.journey [aria-current]')], r = on[0] && on[0].getBoundingClientRect();
      const list = id === 'medicine-reminders' && !document.getElementById('features').classList.contains('is-pinned'), head = list ? document.getElementById('features-title') : to.querySelector('h2, h3, h4') || to, shown = head.getBoundingClientRect();
      return {on: on.map(a => a.hash.slice(1)).join(), inRow: !!r && r.left >= row.left - 1 && r.right <= row.right + 1, tall: r && r.height, headTop: Math.round(shown.top - bar.bottom), headIn: Math.round(shown.top / innerHeight * 100), barIn: bar.left >= 0 && bar.right <= innerWidth, focus: document.activeElement && document.activeElement.id, wide: document.documentElement.scrollWidth - innerWidth};
    }, id);
    const go = async (id, key) => {
      const link = page.locator(`.journey a[href="#${id}"]`);
      if (key) { await link.focus(); await page.keyboard.press('Enter'); } else await link.evaluate(a => a.click());
      await page.waitForTimeout(motion === 'reduce' ? 350 : 2300);
      const s = await state(id);
      assert.deepEqual([s.on, s.inRow, s.barIn, s.wide, s.focus], [id, true, true, 0, id], `${id} is the one marked, in view, and read on from ${where}: ${JSON.stringify(s)}`);
      assert(s.tall >= 44, `${id}: big enough to tap ${where}`);
      assert(s.headTop >= 0 && s.headIn < 75, `${id}: its heading lands below the bar, on the screen ${where}: ${JSON.stringify(s)}`);
      assert.equal(await page.evaluate(() => location.hash), `#${id}`);
    };
    await page.evaluate(() => document.getElementById('goals').scrollIntoView({behavior: 'instant'})); await page.waitForTimeout(500);
    assert(await page.locator('.journey').isVisible(), `Past the opening the names are there ${where}`);
    for (const id of ids) await go(id);
    await go('goals', true); await go('journal', true); await go('photograph', true);
    /* Reading down marks one part after the other, never back. */
    const seen = [];
    await page.evaluate(() => document.getElementById('photograph').scrollIntoView({behavior: 'instant'}));
    for (let i = 0; i < 90; i++) {
      await page.evaluate(() => scrollBy({top: innerHeight * .45, behavior: 'instant'})); await page.waitForTimeout(motion === 'reduce' ? 60 : 110);
      const on = await page.evaluate(() => [...document.querySelectorAll('.journey [aria-current]')].map(a => a.hash.slice(1)).join()); if (on !== seen.at(-1)) seen.push(on);
      if (await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2)) break;
    }
    const order = seen.map(id => ids.indexOf(id)); assert(order.every((n, i) => n >= 0 && (!i || n > order[i - 1])) && seen.length >= ids.length - 1, `One part after the other ${where}: ${seen}`);
    await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'})); await page.waitForTimeout(700);
    assert.equal(await page.locator('.journey [aria-current]').count(), 0, `Back in the opening nothing is marked ${where}`);
    /* A link from somewhere else. */
    for (const id of ['journal', 'health-details', 'unlock-new-things']) { await page.goto('about:blank'); await page.goto(`${base}#${id}`); await page.waitForTimeout(900); const y = await page.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; }, id); assert(y[0] < y[2] && y[1] >= 0, `#${id} lands ${where}: ${y}`); }
    assert.deepEqual(errors, [], `No errors ${where}`); await ctx.close();
  };
  try { await Promise.all([[390, 844, 'no-preference'], [1440, 900, 'no-preference'], [320, 640, 'reduce']].map(visit)); await Promise.all([[820, 1180, 'no-preference'], [390, 664, 'reduce'], [1200, 760, 'no-preference']].map(visit)); }
  finally { await browser.close(); server.close(); }
  console.log(`The way through the page: ${ids.length} names, one menu, each lands below the bar and is marked.`);
})().catch(e => { console.error(e); process.exit(1); });
