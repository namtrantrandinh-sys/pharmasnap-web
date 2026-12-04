// The functions section (#features, calm scroll) and the orb mascot (founder, 4 Dec 2026).
// Reduce Motion: the finished list, nothing moves. Desktop: the cards hold still and come
// in order as you scroll, tall screens with the heading, short ones without. Phones: a list.
// Tabbing into a card brings it on show. The orb watches the mouse and rests behind the film.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const types = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'};
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const filename = path.join(root, pathname === '/' ? 'index.html' : pathname);
  fs.readFile(filename, (error, data) => {
    if (error) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {'Content-Type': types[path.extname(filename)] || 'application/octet-stream', 'Content-Length': data.length});
    res.end(data);
  });
});
const frames = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
const orb = (page, prop) => page.locator('.mascot').evaluate((m, p) => m.style.getPropertyValue(p), prop);
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    // Reduce Motion: every card shows, nothing in the section or the orb animates.
    {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
      await page.goto(base);
      assert.equal(await page.locator('#features').evaluate(s => s.classList.contains('is-moving')), false);
      assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#features, .mascot')).length), 0, 'Nothing moves under Reduce Motion');
      assert.deepEqual(await page.locator('#features .service-card').evaluateAll(cards => cards.map(c => getComputedStyle(c).opacity)), Array(7).fill('1'));
      await page.mouse.move(10, 400, {steps: 3});
      await page.waitForTimeout(200);
      assert.equal(await orb(page, '--mx'), '', 'The orb stays still under Reduce Motion');
      await page.close();
    }
    // Desktop, motion on: one card at a time, in order, the deck holding still.
    for (const [width, height, mode] of [[1440, 900, 'is-pinned'], [1280, 680, 'is-deck']]) {
      const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'no-preference'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      assert(await page.locator('#features').evaluate((s, m) => s.classList.contains('is-pinned') && (m !== 'is-deck' || s.classList.contains('is-deck')), mode), `${mode} at ${width}x${height}`);
      const top = await page.locator('.calm-track').evaluate(t => t.getBoundingClientRect().top + scrollY);
      const length = await page.locator('.calm-track').evaluate(t => t.offsetHeight);
      const seen = [], held = new Set();
      for (let y = top - height; y < top + length; y += 40) {
        await page.evaluate(y => scrollTo({top: y, behavior: 'instant'}), y);
        await frames(page);
        const [active, deckTop] = await page.evaluate(() => {
          const deck = document.querySelector('.calm-deck');
          return [[...deck.children].findIndex(c => c.classList.contains('is-active')), Math.round(deck.getBoundingClientRect().top)];
        });
        if (active !== seen[seen.length - 1]) seen.push(active);
        if (active > 0 && active < 6) held.add(deckTop);
        assert.equal(await sideways(page), false, `No sideways scroll at ${width} (${y})`);
      }
      assert.deepEqual(seen.filter(i => i >= 0), [0, 1, 2, 3, 4, 5, 6], `All seven cards, in order, at ${width}`);
      assert.equal(held.size, 1, `The cards hold still while they change at ${width}`);
      // Keyboard: tabbing to a link in a card that is not on show brings that card on show.
      await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
      await page.locator('#nearby-products .calm-btn').focus();
      await page.waitForFunction(() => document.querySelector('#nearby-products').classList.contains('is-active'), null, {timeout: 3000});
      await frames(page);
      const box = await page.locator('#nearby-products').boundingBox();
      assert(box.y >= 0 && box.y + box.height <= height, `Focused card is on screen at ${width}`);
      assert.deepEqual(errors, []);
      await page.close();
    }
    // Phone: the list; each card settles in as it arrives.
    {
      const page = await browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: 'no-preference'});
      await page.goto(base);
      assert(await page.locator('#features').evaluate(s => s.classList.contains('is-list')), 'List on a phone');
      await page.locator('#saved-chats').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#saved-chats').classList.contains('is-in'), null, {timeout: 3000});
      assert.equal(await sideways(page), false);
      await page.close();
    }
    // The orb: its eyes follow the mouse, and it holds still while the film plays.
    {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      await page.mouse.move(40, 600, {steps: 4});
      await page.waitForFunction(() => parseFloat(document.querySelector('.mascot').style.getPropertyValue('--mx')) < -.3, null, {timeout: 3000});
      await page.mouse.move(1380, 880, {steps: 4});
      await page.waitForFunction(() => parseFloat(document.querySelector('.mascot').style.getPropertyValue('--my')) > .3, null, {timeout: 3000});
      await page.evaluate(() => document.querySelector('[data-promo-open]').click());
      await page.waitForTimeout(150);
      const still = await orb(page, '--mx');
      await page.mouse.move(40, 120, {steps: 4});
      await page.waitForTimeout(400);
      assert.equal(await orb(page, '--mx'), still, 'The orb holds still behind the film');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.documentElement.classList.contains('is-promo'), null, {timeout: 3000});
      await page.mouse.move(60, 140, {steps: 4});
      await page.waitForFunction(m => document.querySelector('.mascot').style.getPropertyValue('--mx') !== m, still, {timeout: 3000});
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('PASS: functions section and orb mascot.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
