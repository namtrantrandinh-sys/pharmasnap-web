// The functions section (#features, calm scroll) and the orb mascot (founder, 4 Dec 2026).
// Reduce Motion: the finished list, nothing moves. Desktop: the cards hold still and come
// in order as you scroll, tall screens with the heading, short ones without. Phones: a list.
// Tabbing into a card brings it on show. The orb watches the mouse and rests behind the film.
// The sky: our cloud layers load and fly towards you as you scroll (still under Reduce Motion).
// Each card shows a phone screen (generic for now) rising out of the card's bottom edge.
// The Journal card's screen is live: pressed, the sphere becomes a pen that writes each word in
// joined-up script, each word pops up on its script and the lines come down onto the page; no word
// ever covers another. Under Reduce Motion it is the finished page with no button.
// The opening: the app's home screen scrolls inside the hero phone, on its own with motion
// (holding still under the pointer), never by itself under Reduce Motion; the visitor can always scroll it.
// On a desktop with motion the opening holds the screen while you scroll: the words step back, you fly
// into its clouds, the sky clears and melts into the features' lavender, and the features' own cloud
// band steps aside. Short screens, phones and Reduce Motion get an ordinary opening and keep the band.
// Round 8 (founder, 4 Dec 2026): the phone rises to the middle of the screen, you fly into it, its
// screen clears to the sky behind and it is gone; phones with motion hold the opening too. Below the
// features, the numbers count up to the real numbers, the glass leans toward the mouse, and the
// sections' slow motion runs only near the screen.
// Round 9 (founder, 5 Dec 2026: "when it zooms in, it should zoom into the AI orb mascot on the
// home screen"): the orb sits on the phone's home screen under the greeting; as the phone rises
// the screen glides back to its top, and the dive flies into the orb, which comes to the middle
// of the screen, closes its eyes and grows until you pass through it.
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
// The cloud layers' scroll-driven scale and translate, and whether their pictures arrived.
const sky = page => page.locator('.calm-cloud').evaluateAll(ls => ls.map(l => ({scale: getComputedStyle(l).scale, translate: getComputedStyle(l).translate})));
const skyLoaded = page => page.waitForFunction(() => [...document.querySelectorAll('.calm-cloud img')].every(i => i.complete && i.naturalWidth > 0), null, {timeout: 8000});
// The phone runs off the bottom of its card, and never past its sides.
const phoneInCard = (page, id) => page.locator(`#${id}`).evaluate(card => {
  const c = card.getBoundingClientRect(), p = card.querySelector('.calm-phone').getBoundingClientRect();
  return {below: p.bottom > c.bottom + 20, inside: p.left >= c.left && p.right <= c.right && p.top >= c.top};
});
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
      assert.deepEqual(await page.locator('#features .service-card').evaluateAll(cards => cards.map(c => getComputedStyle(c).opacity)), Array(9).fill('1'));
      await page.mouse.move(10, 400, {steps: 3});
      await page.waitForTimeout(200);
      assert.equal(await orb(page, '--mx'), '', 'The orb stays still under Reduce Motion');
      // The sky stays put; every card has its phone screen, described for screen readers.
      await page.locator('.calm-clouds').scrollIntoViewIfNeeded();
      await skyLoaded(page);
      assert.deepEqual(await sky(page), Array(4).fill({scale: 'none', translate: 'none'}), 'The clouds hold still under Reduce Motion');
      assert.equal(await page.locator('.hero').evaluate(h => h.classList.contains('is-stage')), false, 'An ordinary opening under Reduce Motion');
      // Still the one full screen of the arch, holding still.
      assert.equal(await page.locator('.hero').evaluate(h => h.classList.contains('is-screen')), true, 'One full screen under Reduce Motion');
      assert.deepEqual(await page.locator('.hero-arch').evaluate(a => [getComputedStyle(a).scale, a.getAnimations().length]), ['none', 0], 'The arch holds still under Reduce Motion');
      assert.deepEqual(await page.locator('.hero-clouds .hero-cloud').evaluateAll(ls => ls.map(l => getComputedStyle(l).scale)), Array(4).fill('none'), 'The opening clouds hold still under Reduce Motion');
      const phones = await page.locator('#features .service-card').evaluateAll(cards => cards.map(c => {
        const live = c.querySelector('.calm-phone.jr .jr-screen[role="img"]');
        if (live) return live.getAttribute('aria-label').startsWith('Illustration of ') && 'live';
        const img = c.querySelector('.calm-phone img');
        return img && /^\/img\/screens\/0\d-[a-z-]+-660\.webp$/.test(img.getAttribute('src')) && img.alt.startsWith('Illustration of ');
      }));
      assert.deepEqual(phones, [true, true, true, true, true, true, true, 'live', true], 'Nine phone screens with alt text, the Journal one drawn live');
      assert.equal(await page.locator('.calm-live').count(), 0, 'Under Reduce Motion no screen is drawn over its picture');
      assert.deepEqual(await page.locator('#features .calm-phone > img').evaluateAll(is => is.map(i => getComputedStyle(i).opacity)), Array(8).fill('1'), 'and every picture shows');
      assert.deepEqual(await page.locator('.calm-phone.jr').evaluate(p => ({
        words: [...p.querySelectorAll('.jr-w')].map(w => w.textContent).join(' '),
        written: [...p.querySelectorAll('.jr-w, .jr-status, .jr-caret')].every(w => getComputedStyle(w).opacity === '1'),
        button: p.querySelector('.jr-play').hidden, live: p.classList.contains('is-live'),
      })), {words: 'Went for a long walk after lunch and finished my book. Feeling a bit calmer than this morning.', written: true, button: true, live: false}, 'Under Reduce Motion the journal is the finished page, with no button');
      // The two cards for features not in the App Store yet say so, in words a screen reader reads.
      assert.deepEqual(await page.locator('#features .service-card').evaluateAll(cards => cards.map(c => c.querySelector('.calm-eyebrow').textContent.includes('Coming soon'))), [false, false, false, false, false, false, false, true, true], 'Journal and Apple Health are marked Coming soon');
      assert.deepEqual(await page.locator('#features .calm-count').allTextContents(), Array.from({length: 9}, (_, i) => `0${i + 1} / 09`), 'The counts run 01 to 09');
      assert.equal(await page.locator('#features-title img').count(), 0, 'No picture in the heading');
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
      // These screens hold the whole opening, so it carries the sky and the band steps aside.
      assert(await page.locator('.hero').evaluate(h => h.classList.contains('is-stage')), `The opening holds the screen at ${width}x${height}`);
      assert.equal(await page.locator('.calm-clouds').evaluate(c => getComputedStyle(c).display), 'none', `The features cloud band steps aside at ${width}`);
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
        if (active > 0 && active < 8) held.add(deckTop);
        assert.equal(await sideways(page), false, `No sideways scroll at ${width} (${y})`);
      }
      assert.deepEqual(seen.filter(i => i >= 0), [0, 1, 2, 3, 4, 5, 6, 7, 8], `All nine cards, in order, at ${width}`);
      assert.deepEqual(await phoneInCard(page, 'health-details'), {below: true, inside: true}, `The phone rises out of the card's bottom edge at ${width}`);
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
    // The other eight phone screens are drawn live over their pictures and play as their card arrives
    // (round 9, founder, 5 Dec 2026: "update phone screen for website, include animation in there if we can").
    {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base + '#ingredients');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.querySelectorAll('#features .calm-phone.has-live').length === 8, null, {timeout: 5000});
      const ids = ['voice-questions', 'ingredients', 'nearby-products', 'medicine-reminders', 'save-medicines', 'saved-chats', 'health-details', 'apple-health'];
      assert.deepEqual(await page.evaluate(ids => ids.map(id => {
        const ph = document.querySelector(`#${id} .calm-phone`), host = ph.querySelector('.calm-live'), img = ph.querySelector(':scope > img');
        const r = host.getBoundingClientRect(), sr = host.shadowRoot.querySelector('.screen').getBoundingClientRect();
        return host.getAttribute('aria-hidden') === 'true' && getComputedStyle(img).opacity === '0' && img.alt.startsWith('Illustration of ') && Math.abs(sr.width - r.width) < 1 && Math.abs(sr.height - r.height) < 2;
      }), ids), Array(8).fill(true), 'Eight screens drawn over their pictures at the phone size, the pictures still described for screen readers');
      // The Allergen check: the two concerns start unticked, tick in turn and the button counts them.
      await page.waitForFunction(() => document.querySelector('#ingredients').classList.contains('is-active'), null, {timeout: 5000});
      const screen = () => document.querySelector('#ingredients .calm-live').shadowRoot;
      await page.waitForFunction(s => (0, eval)(s)().querySelector('.screen').getAnimations({subtree: true}).length > 0, `(${screen})`, {timeout: 3000});
      const chips = () => page.evaluate(s => [...(0, eval)(s)().querySelectorAll('.pick')].map(c => getComputedStyle(c).backgroundColor), `(${screen})`);
      assert.deepEqual(await chips(), ['rgb(255, 255, 255)', 'rgb(255, 255, 255)'], 'The concerns start unticked');
      await page.waitForFunction(s => (0, eval)(s)().querySelector('.screen').getAnimations({subtree: true}).every(a => a.playState === 'finished'), `(${screen})`, {timeout: 9000});
      assert.deepEqual(await chips(), ['rgb(255, 235, 221)', 'rgb(255, 235, 221)'], 'then both are ticked');
      assert.equal(await page.evaluate(s => getComputedStyle((0, eval)(s)().querySelector('.go .now')).opacity, `(${screen})`), '1', 'and the button reads Check 2 concerns');
      // A tap plays it again.
      await page.locator('#ingredients .calm-live').click();
      assert(await page.evaluate(s => (0, eval)(s)().querySelector('.screen').getAnimations({subtree: true}).some(a => a.playState === 'running'), `(${screen})`), 'A tap plays the screen again');
      // Reduce Motion turned on mid-visit puts the pictures back.
      await page.emulateMedia({reducedMotion: 'reduce'});
      await page.waitForFunction(() => !document.querySelector('.calm-live'), null, {timeout: 3000});
      assert.deepEqual(await page.locator('#features .calm-phone > img').evaluateAll(is => is.map(i => getComputedStyle(i).opacity)), Array(8).fill('1'), 'Reduce Motion mid-visit puts the pictures back');
      assert.deepEqual(errors, []);
      await page.close();
    }
    // The first screen waits until enough of it shows: not while its card is still rising from
    // the bottom of the screen, then once the card is in place.
    {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => scrollTo({top: document.querySelector('#features .calm-deck').getBoundingClientRect().top + scrollY - innerHeight * .8, behavior: 'instant'}));
      await page.waitForFunction(() => document.querySelector('#voice-questions').classList.contains('is-active') && document.querySelector('#voice-questions .calm-phone.has-live'), null, {timeout: 5000});
      await page.waitForTimeout(1000);
      assert.equal(await page.evaluate(() => document.querySelector('#voice-questions .calm-live').shadowRoot.querySelector('.screen').getAnimations({subtree: true}).length), 0, 'The first screen waits while little of it shows');
      await page.evaluate(() => { location.hash = '#voice-questions'; });
      await page.waitForFunction(() => document.querySelector('#voice-questions .calm-live').shadowRoot.querySelector('.screen').getAnimations({subtree: true}).length > 0, null, {timeout: 4000});
      assert.deepEqual(errors, []);
      await page.close();
    }
    // The Journal card plays when pressed (founder, 4 Dec 2026: "when the journal is pressed the orb
    // animates into a writting written pattern animation and the words spokens comes down onto the page",
    // then "don't cover words with words. you can make more animation words popping up on the scrits").
    {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base + '#journal');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.querySelector('#journal').classList.contains('is-active'), null, {timeout: 5000});
      const jr = page.locator('.calm-phone.jr');
      const look = () => jr.evaluate(p => {
        const css = sel => getComputedStyle(p.querySelector(sel));
        return {state: ['is-idle', 'is-playing', 'is-done'].filter(c => p.classList.contains(c)).join(),
          orb: +css('.jr-orb').opacity, pen: +css('.jr-nib').opacity, ink: +css('.jr-ink').opacity,
          words: [...p.querySelectorAll('.jr-w')].map(w => +getComputedStyle(w).opacity), moved: [...p.querySelectorAll('.jr-w')].filter(w => getComputedStyle(w).transform !== 'none').length};
      });
      const before = await look();
      assert.equal(before.state, 'is-idle', 'The journal waits for a press');
      assert(before.words.every(o => o === 0) && before.orb === 1, 'Before the press: the sphere, and the page waits for words');
      assert.equal(await page.locator('.jr-play').isVisible(), true, 'The screen is a button');
      await page.locator('.jr-play').click();
      await page.waitForFunction(() => {
        const css = sel => getComputedStyle(document.querySelector(sel));
        return +css('.calm-phone.jr .jr-orb').opacity < .2 && +css('.calm-phone.jr .jr-nib').opacity > .8;
      }, null, {timeout: 3000});
      assert.equal((await look()).state, 'is-playing', 'Pressed: the sphere turns into the pen');
      assert.deepEqual(await page.locator('.jr-strokes').evaluate(g => [g.children.length, [...g.children].reduce((n, p) => n + p.getAttribute('d').length, 0) > 5000]), [19, true], 'The pen writes each word in joined-up script');
      await page.waitForFunction(() => [...document.querySelectorAll('.calm-phone.jr .jr-w')].some(w => +getComputedStyle(w).opacity > .5 && getComputedStyle(w).transform !== 'none'), null, {timeout: 4000});
      // Founder: "don't cover words with words". Until it is done, no word's letters ever touch
      // another's, or "Listening", the hint or the title (glyph boxes, less a sliver of their height).
      const covered = [];
      for (let i = 0; i < 120; i++) {
        const now = await page.evaluate(() => {
          const p = document.querySelector('.calm-phone.jr');
          const glyph = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
          const shown = el => +getComputedStyle(el).opacity > .05;
          const ws = [...p.querySelectorAll('.jr-w')].filter(shown).map(w => [w.textContent, glyph(w)]);
          const fixed = [...p.querySelectorAll('.jr-status, .jr-hint, .jr-title, .jr-empty')].filter(shown).map(el => [el.className, glyph(el)]);
          const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .12 * Math.min(a.height, b.height);
          const hits = [];
          ws.forEach(([n, a], i) => ws.slice(i + 1).concat(fixed).forEach(([m, b]) => { if (over(a, b)) hits.push(`${n}|${m}`); }));
          return {done: p.classList.contains('is-done'), hits};
        });
        covered.push(...now.hits);
        if (now.done) break;
        await page.waitForTimeout(60);
      }
      assert.deepEqual(covered, [], 'No word ever covers another word');
      await page.waitForFunction(() => document.querySelector('.calm-phone.jr').classList.contains('is-done'), null, {timeout: 9000});
      // The pen is drawn in the ink layer, so the hidden layer hides it too.
      const {pen, ...after} = await look();
      assert.deepEqual(after, {state: 'is-done', orb: 1, ink: 0, words: Array(18).fill(1), moved: 0}, 'The words are on the page, the ink and pen gone and the sphere back');
      assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.jr') && !(a.animationName === 'jr-blink')).length), 0, 'Nothing left running but the caret');
      // Words sit on the page, in reading order.
      assert(await jr.evaluate(p => {
        const page = p.querySelector('.jr-page').getBoundingClientRect();
        const ws = [...p.querySelectorAll('.jr-w')].map(w => w.getBoundingClientRect());
        return ws.every(r => r.top >= page.top && r.bottom <= page.bottom && r.left >= page.left && r.right <= page.right)
          && ws.every((r, i) => !i || r.top > ws[i - 1].top + 1 || r.left > ws[i - 1].left);
      }), 'Every word lands on the page');
      assert.deepEqual(errors, []);
      await page.close();
    }
    // The full-screen opening (desktop, motion on).
    {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      const hero = page.locator('.hero');
      assert(await page.evaluate(() => document.documentElement.classList.contains('hero-staged')), 'The page knows the opening holds the screen');
      const run = await hero.evaluate(h => h.offsetHeight - innerHeight);
      assert(run > 900, 'The opening holds for a stretch of scrolling');
      const at = async q => { await page.evaluate(y => scrollTo({top: y, behavior: 'instant'}), Math.round(run * q)); await frames(page); };
      const v = name => hero.evaluate((h, n) => parseFloat(h.style.getPropertyValue(n)), name);
      const stageTop = () => page.locator('.hero-stage').evaluate(s => Math.round(s.getBoundingClientRect().top));
      const nearScale = () => page.locator('.hero-cloud--near').evaluate(l => parseFloat(getComputedStyle(l).scale) || 1);
      const start = await nearScale();
      await page.locator('.hero-screen').evaluate(s => { s.scrollTop = 400; });
      // The arch frames the first screen, and you fly through it.
      assert(await page.locator('.hero-arch img').evaluate(i => i.currentSrc.endsWith('/img/clouds/hero-arch-2400.webp')), 'The wide arch');
      const arch = () => page.locator('.hero-arch').evaluate(a => ({scale: parseFloat(getComputedStyle(a).scale) || 1, opacity: +getComputedStyle(a).opacity}));
      await at(.15);
      assert((await arch()).scale > 1.1, 'The arch comes closer as you scroll');
      assert.equal(await stageTop(), 0, 'The stage holds the screen');
      const out = await v('--h-out');
      assert(out > .2 && out < 1, 'The words step back as you scroll');
      assert.equal(await page.locator('.hero-app').evaluate(a => getComputedStyle(a).pointerEvents), 'none', 'The rising phone takes no clicks or wheel, so the page always scrolls');
      await page.waitForFunction(() => document.querySelector('.hero-screen').scrollTop === 0, null, {timeout: 3000});
      await at(.36);
      assert.equal(await stageTop(), 0, 'Still held, deep in the clouds');
      const centred = await page.locator('.hero-phone').boundingBox();
      assert(Math.abs(centred.y + centred.height / 2 - 450) < 4 && Math.abs(centred.x + centred.width / 2 - 720) < 4, `The phone rises to the middle of the screen (${Math.round(centred.x)},${Math.round(centred.y)})`);
      assert(Math.abs(centred.height - 720) < 8, `The phone stands at most of the screen's height (${Math.round(centred.height)})`);
      const orb = () => page.locator('.hero-orb').evaluate(o => { const r = o.getBoundingClientRect(), i = getComputedStyle(o.querySelector('i')); return {x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, eyes: parseFloat(i.scale.split(' ')[1] || i.scale), eyesShown: +i.opacity}; });
      const risen = await orb();
      assert(risen.y > centred.y && risen.y < centred.y + centred.height / 2 && Math.abs(risen.x - 720) < 2, 'Its home screen is back at the top, with the orb under the greeting');
      assert(await nearScale() > start + .5, 'The near clouds come at you');
      const through = await arch();
      assert(through.scale > 2 && through.opacity < .05, 'Through the arch and into the clouds');
      assert.equal(await page.locator('.hero-copy').evaluate(c => getComputedStyle(c).pointerEvents), 'none', 'Stepped-back words take no clicks');
      assert.equal(await sideways(page), false, 'No sideways scroll in the clouds');
      await at(.62);
      const into = await page.locator('.hero-phone').boundingBox();
      assert(into.height > 900 * 1.3, 'You fly into the phone');
      const flying = await orb();
      assert(Math.abs(flying.x - 720) < 3 && Math.abs(flying.y - 450) < 3, `You fly into the orb, in the middle of the screen (${Math.round(flying.x)},${Math.round(flying.y)})`);
      assert(flying.w > risen.w * 3, 'The orb grows as you fly in');
      assert(+(await page.locator('.hero-screen > img').evaluate(i => getComputedStyle(i).opacity)) < .1, 'The screen around it clears to the sky behind');
      assert.equal(await page.locator('.hero-screen').evaluate(s => getComputedStyle(s).backgroundColor), 'rgba(251, 250, 255, 0)', 'with no screen left behind it');
      await at(.66);
      assert((await orb()).eyes < .2, 'The orb closes its eyes as it fills the screen');
      await at(.7);
      const close = await orb();
      assert(close.eyesShown === 0 && close.w > 1200 && Math.abs(close.y - 450) < 4, 'and you pass into it, still in the middle');
      assert.equal(await sideways(page), false, 'No sideways scroll inside the phone');
      await at(.7);
      assert.equal(await v('--h-dusk'), 1, 'The sky has cleared to the pastel morning');
      await page.waitForFunction(() => [...document.querySelectorAll('.hero-pastel img')].every(i => i.complete && i.naturalWidth > 0), null, {timeout: 8000});
      await at(.86);
      assert.equal(await page.locator('.hero-media').evaluate(m => getComputedStyle(m).visibility), 'hidden', 'Through the phone, it is gone');
      await at(1);
      assert.equal(await v('--h-veil'), 1, 'Lavender fills the screen');
      assert.equal(await page.locator('#features').evaluate(f => getComputedStyle(f).backgroundColor), 'rgb(133, 135, 217)', 'The features begin in the same lavender');
      assert.equal(await sideways(page), false, 'No sideways scroll at the hand-over');
      // Tabbing from the bar into the stepped-back words brings the opening back to the top.
      await at(.5);
      await page.locator('.bar-get').focus();
      for (let i = 0; i < 4 && !(await page.evaluate(() => !!document.activeElement.closest('.hero-copy'))); i++) await page.keyboard.press('Tab');
      assert(await page.evaluate(() => !!document.activeElement.closest('.hero-copy')), 'Tab reaches the words');
      await page.waitForFunction(() => scrollY < 2, null, {timeout: 3000});
      await frames(page);
      assert.equal(await v('--h-out'), 0, 'The words are back in plain view');
      assert.deepEqual(errors, []);
      await page.close();
    }
    // A very short desktop window: an ordinary opening, and the features keep their cloud
    // band, which flies at you as you scroll (the near bank grows, the far layers lag).
    // Since round 6 the simpler opening holds one screen down to about 1280x470.
    {
      const [width, height] = [1280, 420];
      const page = await browser.newPage({viewport: {width, height}, reducedMotion: 'no-preference'});
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      assert.equal(await page.locator('.hero').evaluate(h => h.classList.contains('is-stage')), false, 'An ordinary opening when the screen is too short');
      const skyTop = await page.locator('.calm-clouds').evaluate(c => c.getBoundingClientRect().top + scrollY);
      const skyTall = await page.locator('.calm-clouds').evaluate(c => c.offsetHeight);
      await page.evaluate(y => scrollTo({top: y, behavior: 'instant'}), Math.round(skyTop - height * .8));
      await skyLoaded(page);
      await frames(page);
      const before = await sky(page);
      await page.evaluate(y => scrollTo({top: y, behavior: 'instant'}), Math.round(skyTop + skyTall * .6));
      await frames(page);
      const after = await sky(page);
      assert(parseFloat(after[3].scale) > parseFloat(before[3].scale || 1) + .1, `The near clouds grow as you scroll at ${width}`);
      assert.notEqual(after[1].translate, before[1].translate, `The far clouds lag behind at ${width}`);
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
      assert.deepEqual(await phoneInCard(page, 'saved-chats'), {below: true, inside: true}, 'The phone rises out of the card on a phone');
      await page.waitForFunction(() => { const i = document.querySelector('#saved-chats .calm-phone img'); return i.complete && i.naturalWidth > 0; }, null, {timeout: 5000});
      await page.waitForFunction(() => document.querySelectorAll('#features .calm-phone.has-live').length === 8, null, {timeout: 5000});
      await page.waitForFunction(() => document.querySelector('#saved-chats .calm-live').shadowRoot.querySelector('.screen').getAnimations({subtree: true}).length > 0, null, {timeout: 3000});
      // The Journal screen on a phone: the whole page the words land on shows above the card's
      // edge, and a tap plays it through to the written page.
      await page.evaluate(() => document.querySelector('#journal').scrollIntoView({block: 'center', behavior: 'instant'}));
      await page.waitForFunction(() => document.querySelector('#journal').classList.contains('is-in'), null, {timeout: 3000});
      assert(await page.locator('#journal').evaluate(c => c.querySelector('.jr-page').getBoundingClientRect().bottom <= c.getBoundingClientRect().bottom - 4), 'The journal page shows in full on a phone');
      await page.locator('.jr-play').click();
      await page.waitForFunction(() => document.querySelector('.calm-phone.jr').classList.contains('is-playing'), null, {timeout: 2000});
      await page.waitForFunction(() => document.querySelector('.calm-phone.jr').classList.contains('is-done'), null, {timeout: 9000});
      assert(await page.locator('.calm-phone.jr').evaluate(p => [...p.querySelectorAll('.jr-w')].every(w => getComputedStyle(w).opacity === '1' && getComputedStyle(w).transform === 'none')), 'The words land on the page on a phone');
      await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}));
      // The opening hears it is back on screen a frame or two after the jump (its observer), then settles.
      await page.waitForFunction(() => !document.querySelector('.hero').classList.contains('is-rising'), null, {timeout: 3000});
      await frames(page);
      const hero = await page.locator('.hero-phone').boundingBox();
      assert(hero.x >= 0 && hero.x + hero.width <= 390, `The opening phone fits on a phone (${Math.round(hero.x)}, ${Math.round(hero.width)})`);
      assert.equal(await page.locator('.hero').evaluate(h => h.classList.contains('is-stage')), true, 'With motion, a phone holds the opening too (round 8)');
      assert.equal(await page.locator('.hero-cloud--near img').evaluate(i => i.currentSrc.endsWith('/img/clouds/hero-near-t-1100.webp')), true, 'The tall phone sky');
      assert.equal(await page.locator('.hero-arch img').evaluate(i => i.currentSrc.endsWith('/img/clouds/hero-arch-t-1100.webp')), true, 'The long phone arch');
      await page.evaluate(() => scrollTo({top: 500, behavior: 'instant'}));
      await frames(page);
      assert(await page.locator('.hero-cloud--near').evaluate(l => parseFloat(getComputedStyle(l).scale)) > 1.05, 'The opening clouds come closer as it scrolls away');
      await page.close();
    }
    // Round 8 on a phone: the opening holds the screen, the phone rises to the middle and you fly
    // into it. Turned sideways the opening no longer fits, so it is ordinary; so is Reduce Motion.
    {
      const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'no-preference'});
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(200);
      const hero = page.locator('.hero');
      assert(await hero.evaluate(h => h.classList.contains('is-stage')), 'A phone holds the opening');
      const run = await hero.evaluate(h => h.offsetHeight - innerHeight);
      const H = await page.locator('.hero-stage').evaluate(s => s.clientHeight);
      const at = async q => { await page.evaluate(y => scrollTo({top: y, behavior: 'instant'}), Math.round(run * q)); await frames(page); };
      await at(.36);
      const box = await page.locator('.hero-phone').boundingBox();
      assert(Math.abs(box.y + box.height / 2 - H / 2) < 4 && Math.abs(box.x + box.width / 2 - 195) < 4, `The phone rises to the middle of a phone's screen (${Math.round(box.x)},${Math.round(box.y)})`);
      assert(Math.abs(box.height - H * .8) < 8 || Math.abs(box.width - 390 * .92) < 8, `And stands at most of it (${Math.round(box.width)}x${Math.round(box.height)})`);
      assert.equal(await sideways(page), false, 'No sideways scroll as the phone rises');
      await at(.62);
      assert(+(await page.locator('.hero-screen > img').evaluate(i => getComputedStyle(i).opacity)) < .1, 'On a phone too, its screen clears to the sky');
      assert(await page.locator('.hero-orb').evaluate((o, H) => { const r = o.getBoundingClientRect(); return Math.abs(r.x + r.width / 2 - 195) < 3 && Math.abs(r.y + r.height / 2 - H / 2) < 3; }, H), 'and you fly into the orb in the middle of the screen');
      assert.equal(await sideways(page), false, 'No sideways scroll inside the phone');
      await at(.86);
      assert.equal(await page.locator('.hero-media').evaluate(m => getComputedStyle(m).visibility), 'hidden', 'Through the phone, it is gone');
      await at(1);
      assert.equal(await page.locator('#features').evaluate(f => { const r = f.getBoundingClientRect(); return r.top <= innerHeight + 1; }), true, 'The features follow straight on');
      assert.deepEqual(errors, []);
      await context.close();
      for (const [opts, why] of [[{viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, reducedMotion: 'no-preference'}, 'A phone on its side'], [{viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'}, 'A phone under Reduce Motion']]) {
        const c = await browser.newContext(opts);
        const p = await c.newPage();
        await p.goto(base);
        await p.waitForTimeout(200);
        assert.equal(await p.locator('.hero').evaluate(h => h.classList.contains('is-stage')), false, `${why}: an ordinary opening`);
        assert.equal(await sideways(p), false, `${why}: no sideways scroll`);
        await c.close();
      }
    }
    // Round 8 below the features (founder, 4 Dec 2026: "update this screen looks too plain and all
    // the screen below it upgraded and updated using new updated colurs and better animation"). The
    // numbers count up once and end on the real numbers, which stay in the page all along; the glass
    // leans toward the mouse without taking the tiles' own styles (an appended glare once turned the
    // lead tile's words dark); the slow motion runs only near the screen; the emergency numbers
    // read at least 4.5:1 on the night tile (the live dark orange was 2.3:1).
    {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'no-preference'});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('.calm-more').evaluate(c => c.classList.contains('is-lit')), false, 'The overview rests while it is far away');
      const numbers = () => page.locator('.calm-stat strong').evaluateAll(s => s.map(e => [e.firstChild.data, e.textContent]));
      // Just below the fold the numbers already read 0, so the real ones never show and jump back.
      await page.evaluate(() => scrollTo({top: document.querySelector('.stat-strip').getBoundingClientRect().top + scrollY - innerHeight - 120, behavior: 'instant'}));
      await page.waitForFunction(() => document.querySelectorAll('.stat-count').length === 4, null, {timeout: 3000});
      await page.waitForTimeout(400);
      assert.deepEqual(await page.locator('.stat-count').allTextContents(), ['0', '0', '0', '0'], 'Before they arrive the numbers wait at 0');
      await page.locator('.stat-strip').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('.calm-stat strong.is-counting'), null, {timeout: 3000});
      assert.deepEqual((await numbers()).map(n => n[0]), ['24', '30', '4', '3'], 'The real numbers stay in the page while they count');
      assert.deepEqual(await page.locator('.stat-count').evaluateAll(c => c.map(e => e.getAttribute('aria-hidden'))), ['true', 'true', 'true', 'true'], 'Only the copies count, hidden from screen readers');
      assert(await page.locator('.stat-count').evaluateAll(c => c.every(e => { const a = getComputedStyle(e), b = getComputedStyle(e.parentElement), r = e.getBoundingClientRect(), q = e.parentElement.getBoundingClientRect(); return a.fontSize === b.fontSize && a.fontWeight === b.fontWeight && Math.abs(r.top - q.top) < 1 && Math.abs(r.left - q.left) < 1; })), 'Each copy counts in the number\'s own size and place');
      await page.waitForFunction(() => !document.querySelector('.stat-count, .calm-stat strong.is-counting'), null, {timeout: 6000});
      assert.deepEqual(await numbers(), [['24', '24'], ['30', '30'], ['4', '4'], ['3', '3']], 'They count up to the real numbers');
      assert(await page.locator('.calm-more').evaluate(c => c.classList.contains('is-lit')), 'Near the screen, the overview is lit');
      const lead = page.locator('.calm-tile--lead');
      const b = await lead.boundingBox();
      await page.mouse.move(b.x + b.width * .85, b.y + b.height * .25, {steps: 4});
      await page.waitForFunction(() => document.querySelector('.calm-tile--lead').classList.contains('is-tilt'), null, {timeout: 2000});
      assert(parseFloat(await lead.evaluate(t => t.style.getPropertyValue('--ry'))) > 1, 'The glass leans toward the mouse');
      assert.deepEqual(await page.locator('.calm-tiles > li').evaluateAll(ls => ls.map(l => { const s = getComputedStyle(l.querySelector(':scope > span:not(.fi)')); return [s.color, s.fontSize]; })),
        [['rgb(255, 255, 255)', '16px'], ...Array(6).fill(['rgb(75, 65, 99)', '14px'])], 'The glare takes none of the tiles\' own styles');
      await page.mouse.move(2, 2);
      const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
      const lum = ([r, g, bl]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(bl);
      const link = (await page.locator('.t-sos a').first().evaluate(a => getComputedStyle(a).color)).match(/\d+/g).map(Number);
      const night = [44, 24, 86]; // the lighter end of the night glass the tile is drawn in
      const ratio = (lum(link) + .05) / (lum(night) + .05);
      assert(ratio >= 4.5, `The emergency numbers read ${ratio.toFixed(1)}:1 on the night tile`);
      await page.locator('.closing').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('.closing').classList.contains('is-lit'), null, {timeout: 3000});
      assert.equal(await page.locator('.calm-more').evaluate(c => c.classList.contains('is-lit')), false, 'Far from the screen again, the overview rests');
      assert.deepEqual(await page.locator('.closing-sky img').evaluateAll(is => is.map(i => i.alt)), ['', '', ''], 'The closing sky is decoration');
      assert.equal(await sideways(page), false, 'No sideways scroll under the closing sky');
      assert.deepEqual(errors, []);
      await page.close();
      // Under Reduce Motion none of it happens: the finished, still page.
      const still = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
      await still.goto(base);
      await still.locator('.stat-strip').scrollIntoViewIfNeeded();
      await still.waitForTimeout(600);
      assert.deepEqual(await still.evaluate(() => [document.querySelectorAll('.is-lit, .stat-count, .calm-more .is-tiltable').length, [...document.querySelectorAll('.calm-stat strong')].map(s => s.textContent).join()]), [0, '24,30,4,3'], 'Under Reduce Motion the numbers simply stand there');
      await still.close();
    }
    // The opening phone: the home screen scrolls inside it.
    for (const reducedMotion of ['reduce', 'no-preference']) {
      const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base);
      const screen = page.locator('.hero-screen');
      await screen.locator('img').evaluate(img => img.decode());
      const dims = await screen.evaluate(s => ({tall: s.scrollHeight, view: s.clientHeight}));
      assert(dims.tall > dims.view * 2.5, 'The home screen is several screens tall');
      assert(await page.locator('.hero-orb').evaluate(o => { const r = o.getBoundingClientRect(), s = o.closest('.hero-screen').getBoundingClientRect(); return o.getAttribute('aria-hidden') === 'true' && Math.abs(r.x + r.width / 2 - (s.x + s.width / 2)) < 1 && r.top > s.top + s.height * .2 && r.bottom < s.top + s.height * .45 && Math.abs(r.width - s.width * 120 / 402) < 1; }), `The orb sits on the home screen under the greeting (${reducedMotion})`);
      if (reducedMotion === 'reduce') {
        await page.waitForTimeout(4500);
        assert.equal(await screen.evaluate(s => s.scrollTop), 0, 'It never moves by itself under Reduce Motion');
      } else {
        await page.waitForFunction(() => document.querySelector('.hero-screen').scrollTop > 40, null, {timeout: 8000});
        // The phone rises from the bottom edge of the screen: point at the part on show.
        const box = await screen.boundingBox();
        const shown = Math.min(box.y + box.height, await page.evaluate(() => innerHeight));
        await page.mouse.move(box.x + box.width / 2, (box.y + shown) / 2, {steps: 3});
        await page.waitForTimeout(900);
        const held = await screen.evaluate(s => s.scrollTop);
        await page.waitForTimeout(3400);
        assert.equal(await screen.evaluate(s => s.scrollTop), held, 'It holds still under the pointer');
      }
      const box = await screen.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * .4);
      const from = await screen.evaluate(s => s.scrollTop);
      await page.mouse.wheel(0, 500);
      await page.waitForFunction(f => document.querySelector('.hero-screen').scrollTop > f + 100, from, {timeout: 3000});
      assert.deepEqual(errors, []);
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
      assert.ok(parseFloat(await orb(page, '--sway') || '0') < .05, 'The mouse keeps the gentle lean');
      assert.deepEqual(errors, []);
      await page.close();
    }
    // The orb on a phone follows the phone as it tips (founder: "move according to how the phone
    // is moving"). Android sends the movement straight away. iOS asks first, and only from a plain
    // tap: never on load or from a link, once, and its answer is final (requestPermission is
    // stubbed here the way iOS has it). Reduce Motion: nothing asks, nothing moves.
    {
      const tip = (page, steps) => page.evaluate(async steps => {
        for (const [beta, gamma] of steps) {
          dispatchEvent(new DeviceOrientationEvent('deviceorientation', {alpha: 0, beta, gamma}));
          await new Promise(r => setTimeout(r, 40));
        }
      }, steps);
      const orbAt = (page, prop, test, value) => page.waitForFunction(([p, t, v]) => {
        const n = parseFloat(document.querySelector('.mascot').style.getPropertyValue(p) || '0');
        return t === '>' ? n > v : n < v;
      }, [prop, test, value], {timeout: 3000});
      const phone = async (reducedMotion, answer) => {
        const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion});
        if (answer) await context.addInitScript(a => {
          window.__asks = 0;
          DeviceOrientationEvent.requestPermission = () => { window.__asks += 1; return Promise.resolve(a); };
        }, answer);
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(base);
        return {context, page, errors};
      };
      const tapOn = async (page, selector) => {
        const b = await page.locator(selector).first().boundingBox();
        await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      };
      const asks = page => page.evaluate(() => window.__asks);
      {
        // Android: tip it right and the orb looks right and leans further; stand it up and it
        // looks down; tip it left and it looks left.
        const {context, page, errors} = await phone('no-preference');
        await tip(page, [[50, 0], [50, 0], [50, 6], [50, 12], [50, 16], [50, 18], [50, 18]]);
        await orbAt(page, '--mx', '>', .3);
        await orbAt(page, '--sway', '>', .3);
        await tip(page, [[50, 18], [56, 18], [62, 18], [66, 18], [68, 18]]);
        await orbAt(page, '--my', '>', .3);
        await tip(page, [[68, 18], [68, 8], [68, -2], [68, -8], [68, -10]]);
        await orbAt(page, '--mx', '<', -.2);
        assert.equal(await sideways(page), false, 'The leaning orb makes no sideways scroll');
        assert.deepEqual(errors, []);
        await context.close();
      }
      {
        // iOS: nothing asks on load or from a link; the first plain tap asks, once; then it follows.
        const {context, page, errors} = await phone('no-preference', 'granted');
        await page.waitForTimeout(400);
        assert.equal(await asks(page), 0, 'Nothing asks on load');
        await page.evaluate(() => addEventListener('click', e => e.preventDefault(), true));
        await tapOn(page, '.hero-copy .store-badge');
        await page.waitForTimeout(250);
        assert.equal(await asks(page), 0, 'A link does not ask');
        await tapOn(page, '#hero-title');
        await page.waitForFunction(() => window.__asks === 1, null, {timeout: 2000});
        await tip(page, [[50, 0], [50, 0], [50, 8], [50, 14], [50, 18], [50, 18]]);
        await orbAt(page, '--mx', '>', .3);
        await tapOn(page, '#hero-title');
        await page.waitForTimeout(250);
        assert.equal(await asks(page), 1, 'It asks once');
        assert.deepEqual(errors, []);
        await context.close();
      }
      {
        // A no is final: later taps never ask again.
        const {context, page} = await phone('no-preference', 'denied');
        await tapOn(page, '#hero-title');
        await page.waitForFunction(() => window.__asks === 1, null, {timeout: 2000});
        await tapOn(page, '#hero-title');
        await page.waitForTimeout(250);
        assert.equal(await asks(page), 1, 'A no is final');
        await context.close();
      }
      {
        // Reduce Motion: nothing asks and the orb holds still.
        const {context, page} = await phone('reduce', 'granted');
        await tapOn(page, '#hero-title');
        await tip(page, [[50, 0], [50, 0], [50, 10], [50, 18], [50, 18]]);
        await page.waitForTimeout(300);
        assert.equal(await asks(page), 0, 'Nothing asks under Reduce Motion');
        assert.equal(await orb(page, '--mx'), '', 'The orb holds still under Reduce Motion');
        await context.close();
      }
    }
    console.log('PASS: functions section, the eight live phone screens, full-screen opening and the dive into the orb, the lower page, opening phone and orb mascot.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
