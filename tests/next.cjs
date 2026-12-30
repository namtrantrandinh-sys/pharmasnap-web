/* ALL OF IT EARLY, THE COMPANIONS, HEALTH SYNC AND SLEEP, GOALS AND FRIENDS (#everything, #companions, #health, #goals;
   28 and 29 Dec 2026). The words: none of them makes a claim the page may not make, and nothing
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
const whole = section('everything'), pals = section('companions'), health = section('health'), goals = section('goals');
assert(whole && health && goals, 'The first part, the health part and the goals part are on the page');
const part = whole + (pals || '') + health + goals, withThem = !!pals;

/* 1. The words, alt texts included. */
const words = (part.replace(/<[^>]*?\s(?:alt|data-say)="([^"]*)"[^>]*>/g, ' $1 | ').replace(/<\/(?:li|d[dt]|h\d|p)>/g, ' | ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' '); // | ends a line that has no full stop
const banned = [
  [/[\u2014\u2013]/, 'a long dash'],
  [/\b(?:identif\w*|diagnos\w*|analys\w*|analyz\w*|verif\w*|confirm\w*)\b/i, 'a word the page may not use'],
  [/\b(?:monitor\w*|detect\w*|prevent\w*|treats?|treating|treatment|cures?|heal(?:s|ed|ing)?|improv\w*|healthier|clinical\w*)\b/i, 'a health claim'],
  [/\bsprites?\b/i, 'the old name for companions'],
  [/\b(?:openai|chatgpt|anthropic|claude|google|samsung|oura|whoop|garmin|fitbit|spotify|strava|apple watch|fitness\+)\b/i, "another company's name"],
  [/\b(?:prizes?|win|winner|cash|reward\w*|streaks?|hurry|don't miss|limited time)\b/i, 'a prize or pressure'],
  [/\b(?:depress\w*|anxiety)\b/i, 'a condition'],
  [/\bsuper rare\b/i, 'the old word for the rarest'],
  [/\b(?:facebook|instagram|tiktok|snapchat|whatsapp|messenger)\b/i, 'a network the app does not connect to'],
  [/\bcrowns?\b/i, 'crown: no companion wears one'],
  [/points?[^.|]{0,60}\b(?:doses?|medicines?|tablets?|pills?)\b|\b(?:doses?|medicines?|tablets?|pills?)\b[^.|]{0,60}points?/i, 'points beside medicines'],
];
for (const [re, what] of banned) assert(!re.test(words), `No ${what}: “${(words.match(re) || [])[0]}”`);
const spoken = html.replace(/<[^>]*\salt="([^"]*)"[^>]*>/g, ' $1 ');
assert(!/coming soon|next version/i.test(spoken), 'No label says "Coming soon"');
/* Founder, 29 Dec 2026: "dont need to say this". */
assert(!/on its way|not in the App Store yet/i.test(spoken), 'Nothing says that the app is on its way');
/* Straight after the opening, the main functions, in his order. */
assert(/<h1 id="hero-title"><span class="hero-headline">SNAP it\. CHAT to it\.<\/span> <span class="hero-answer">Your complete health assistant\.<\/span><\/h1>/.test(html), 'The title says what it is');
assert.deepEqual([...html.matchAll(/<section class="([a-z]+)[ "]/g)].slice(0, 2).map(m => m[1]), ['hero', 'whole'], 'The main functions come straight after the opening');
assert.deepEqual([...whole.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map(m => m[1]), ['Snap a photo. Get it explained.', 'Read prescriptions and health documents.', 'Ask about your own health.', 'Your medicines and your health, together.'], 'First the photo, then the question');
/* The one story, in the order of the App Store pictures (founder, 30 Dec 2026), each told once. */
{
  const heads = [...html.matchAll(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/g)].map(m => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  const story = ['Snap a photo. Get it explained.', 'Ask about your own health.', 'Move more. Earn points.', ...withThem ? ['Unlock new companions .'] : [], 'Compete with friends.', 'Your full health profile.', 'Your medicines, sorted.', 'A private journal.'].map(h => h.replace(' .', '.'));
  const at = story.map(h => heads.findIndex(x => x.replace(' .', '.') === h));
  assert(at.every((n, i) => n >= 0 && (!i || n > at[i - 1])), `Every part of the story is there, in order: ${at}`);
  assert.equal(new Set(heads).size, heads.length, 'and no heading is there twice');
  for (const line of ['Rank in Australia and the world', 'For all time', 'All time: everything you have done', 'It is saved on your phone only, so on a new phone you begin again.', 'Share your wins', 'There are 100 levels.', 'Your sleep, heart rate and activity, side by side with the medicines you take.']) assert(words.includes(line), `It says: ${line}`);
}
for (const [, to] of whole.matchAll(/href="#([^"]+)"/g)) assert(html.includes(` id="${to}"`), `Its link goes somewhere: #${to}`);
assert(/30 languages/.test(html) && !/\b(?:any|every|all) languages?\b/i.test(spoken), 'It says how many languages, never "any"');
assert(/Information, not medical advice\. AI can make mistakes\. In an emergency, call 000\./.test(words), 'What it is, and what it is not');
const cards = goals.split(/(?=<li class="next-card)/).slice(1).map(c => [c, '', (c.match(/ id="([^"]+)"/) || [])[1]]);
assert.equal(cards.length, 3, `All the cards are there (${cards.length})`);
for (const [card, , id] of cards) assert(/<img [^>]*alt="[^"]{12,}"|role="img" aria-label="[^"]{40,}"/.test(card), `${id} has a described picture`);
if (withThem) {
  const all = [...pals.matchAll(/<button type="button" data-pal="([^"]+)" data-line="([^"]+)"(?: data-tier="(\d)")? data-glow="[0-9A-F]{6}"(?: data-secret="([^"]+)")?><img src="\/([^"]+)"[^>]*><span>([^<]+)<\/span>/g)].map(m => ({key: m[1], line: m[2], tier: +m[3] || 0, secret: m[4], src: m[5], said: m[6], name: m[4] || m[6]}));
  assert.equal(all.length, 48, 'All 48 of them, the orange orb first'); assert.equal(all[0].key, 'orb');
  assert.equal(new Set(all.map(p => p.name)).size, 48, 'Each with a name of its own');
  assert.deepEqual([2, 3].map(n => all.filter(p => p.tier === n).map(p => p.name).sort()), [['Moon Rabbit', 'Peacock', 'Phoenix', 'Sky Guardian', 'Spirit Fox', 'Thunder', 'Tide Koi'], ['Monkey King', 'Nine-Tailed Fox']], 'The rarest ones, as the app gives them');
  assert.deepEqual(all.filter(p => !p.secret).map(p => p.key), ['orb', 'gumdrop', 'frost', 'spark', 'biscuit', 'peppermint'], 'The one you start with, and the five you pick from');
  assert(all.filter(p => p.secret).every(p => p.said === 'Mystery companion' + ['', ', very rare', ', ultra rare', ', legendary'][p.tier] && p.src.endsWith('-qs.webp')), 'All the others stand in the dark, without their names');
  assert(/Everybody starts with Marmalade, the orange orb, and picks one of these five\. The other 46 come with your goals\./.test(words) && (spoken.match(/Marmalade/g) || []).length <= 3 && !/open from the start|\b(?:37|42|47|48)\b/i.test(words), 'The orange orb, and one of the five; the rest come with the levels');
  /* 🚨 NO PICTURE GIVES A DARK ONE AWAY (founder, 29 Dec 2026: "dont show and super rares on the score board just yet"): boards, profiles, trophies
     and reminders show the orange orb and the five only. A description must say who is in a picture, so a new one is caught here by its words. */
  const alts = [...html.matchAll(/<img [^>]*?src="\/(img\/(?:app|next|features|show)\/[^"]+)"[^>]*?alt="([^"]*)"/g)];
  assert(alts.length > 8, 'The pictures of the app are found');
  for (const [, src, alt] of alts) for (const p of all.filter(p => p.secret)) assert(!new RegExp(`\\b${p.name}\\b`).test(alt), `${src} does not show ${p.name}`);
  for (const [, src, alt] of alts) assert(!/\b(?:Wombat|Koala|Numbat|Lorikeet|Platypus) \d/.test(alt), `Usernames have no spaces: ${src}`);
  for (const p of all) {
    assert(fs.existsSync(path.join(root, p.src)), `Its small picture is there: ${p.src}`);
    if (p.key !== 'orb') for (const end of p.secret ? ['-q', '-qf'] : ['', '-m', '-f', '-t']) assert(fs.existsSync(path.join(root, `img/pals/${p.key}${end}.webp`)), `${p.name} has its picture ${end}`);
    if (p.secret) for (const end of ['', '-m', '-f', '-s', '-t']) assert(!fs.existsSync(path.join(root, `img/pals/${p.key}${end}.webp`)), `and ${p.key} is not shown lit anywhere: ${end}`);
  }
  for (const key of ['peppermint', 'biscuit', 'spark', 'frost']) for (const end of ['.avif', '-s.avif', '-s.webp']) assert(fs.existsSync(path.join(root, `img/cast/${key}${end}`)), `${key} has its moves ${end}`);
  assert((html.match(/class="hero-pal /g) || []).length === 1 && (html.match(/class="mate mate--/g) || []).length === 4, 'One companion on the phone\'s screen, and four outside it');
  assert(/<div class="mascot" aria-hidden="true"><div class="mascot-body"><img src="\/img\/orb-mascot\.png"/.test(html), 'The corner keeps the orange orb');
  assert(/Who comes next is a surprise, and never one you already have/.test(words), 'Nobody is told they can pick which one they unlock');
  assert(/changes how your AI looks, never what it says\./.test(words) && /Safety and emergency replies always show the plain orange orb\./.test(words), 'What a companion does not change');
}
assert(/The numbers here are made up, and the devices are drawings\./.test(words) && /The numbers are made up\./.test(words) && /names and numbers in these pictures are made up\./.test(words), 'Made-up numbers are called made up, by day, by night and on the boards');
assert(/What shows depends on your phone, your device and what it adds\./.test(words), 'No promise about what a device can do');
assert(/No scores and no warnings: your readings, as they are\./.test(words) && /only marks the date a saved medicine was started/.test(words) && /It marks the date\. It does not say the medicine was the cause\./.test(words), 'Readings only: no score, no warning, no cause');
/* What an answer uses: only what the app does (its code, read on 29 Dec 2026). */
const ways = [...whole.matchAll(/data-uses="([^"]+)"/g)].map(m => m[1]);
assert.deepEqual(ways, ['medicines allergies conditions pack', 'medicines allergies conditions documents', 'medicines allergies conditions readings'], 'A photo never uses the readings, and the documents and readings come only when you choose them');
assert(/Answers use the saved details that fit your question, with your permission\. They are not a complete check of every interaction\. Readings are sent only when you ask about them, talk live and agree to it, or share an activity\./.test(words), 'and it says so');
assert(!/every answer|everything (?:you|is|combined)[^.]{0,30}(?:used|uses|synced)|never leaves? your phone/i.test(words), 'No more than that is claimed');
/* For any phone; the iPhone is only the drawing (founder, 29 Dec 2026). */
const visible = html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*\s(?:alt|data-says|aria-label)="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]+>/g, ' ');
assert.deepEqual(visible.match(/[^.]*\biPhone\b/g).map(s => s.trim().split(/\s+/).slice(-4).join(' ')), ['Apple Health on iPhone', 'Store First on iPhone'], 'Nothing says it is only for the iPhone');
assert(!/\b(?:good|bad|better|poor|deep|light|REM) (?:sleep|night)\b|\bbedtime\b/i.test(words), 'Nothing about a good or a bad night, or stages of sleep');
/* The levels (29 Dec 2026): these numbers and times and no others, with the pace they are true for; and a missed day costs nothing. */
const said = goals.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.deepEqual([...goals.matchAll(/<dt>(\d[^<]*)<\/dt>/g)].map(m => m[1]), ['3 points', '1 point', '5 extra'], 'What a goal gives'); assert.deepEqual([...new Set(said.match(/\b\d+ (?:extra )?points?\b/g))].sort(), ['1 point', '3 points'], 'and no other number of points');
if (withThem) assert(/two counted goals a day, five days a week In the first week Your first new companion About five weeks Your first ultra rare one About three months Your first legendary one/.test(said), 'How long it takes, and for which pace');
assert.deepEqual([...words.matchAll(/[^.]*\bmiss(?:ed|ing)?\b[^.]*/g)].map(m => m[0].trim()).filter(s => /\bdays?\b/.test(s)), ['Nothing is lost if you miss a day'], 'A missed day costs nothing');
/* Nobody gets more for a bigger number: the app's own limits (30 Dec 2026). */
assert(/Ten or a thousand, it is still 1 point/.test(said) && /Up to three goals count in a day, each of them once\./.test(said) && /Goals you tick yourself count among friends only\./.test(said), 'What a ticked goal gives, however big its number');
assert(!/\bchair\b/i.test(spoken), 'Standing up from a chair is no exercise here (founder, 30 Dec 2026)');
/* Friends: a username people pick themselves (founder, 29 Dec 2026). */
assert(/Pick your own username\. Add friends by theirs or with a code, or invite them from any app\./.test(words) && /Choose who sees what/.test(words) && /Rude words are not allowed in usernames\./.test(words) && !/nickname/i.test(spoken), 'A username of your own, never a nickname from a list');
assert(/Never on a board or a profile: medicines, doses, Journal, mood, chats, scans, blood results, body readings, sleep, weight and where you are\./.test(words), 'What nobody ever sees there');
/* Made without the companions, nothing of them is left: no picture, no film, no name. */
{
  const to = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'site-')), 'without');
  require('node:child_process').execFileSync(process.execPath, [path.join(root, 'tools/without-companions.cjs'), to]);
  const bare = fs.readFileSync(path.join(to, 'index.html'), 'utf8');
  assert(!/COMPANIONS O(?:N|FF)|\/next\/companions\/|\/img\/pals|01-home-pal|card-pal|_pals\.css|pals\.js"|_cast\.css|cast\.js|class="mate|is-pal|Monkey King|Smoky Shadow|surprise companion|AI companion/.test(bare), 'Nothing of the companions is left in the page made without them');
  assert(fs.readFileSync(path.join(to, 'img/og.jpg')).equals(fs.readFileSync(path.join(root, 'img/og-orb.jpg'))), 'A shared link shows the orb alone then');
  for (const gone of ['img/pals', 'img/next/companions', 'img/app/01-home-pal-660.webp', 'pals.js', '_pals.css', 'dive.js', 'cast.js', '_cast.css', 'img/cast']) assert(!fs.existsSync(path.join(to, gone)), `Nor is ${gone}`);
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
    /* Side by side, so it is quicker: the still ones first, then the two that move. */
    const early = [...whole.matchAll(/\/img\/(?:next|show)\/([\w\/-]+?)(?:-\d+)?\.webp/g)].map(m => m[1]); // the first part's own pictures come with it
    const visit = async ([width, height, motion, scheme]) => {
      const at = `at ${width}, ${motion === 'reduce' ? 'Reduce Motion' : 'motion'}, ${scheme}`;
      const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: motion, colorScheme: scheme, isMobile: width < 600, hasTouch: width < 600});
      const page = await ctx.newPage(), errors = [], asked = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
      page.on('request', r => { if (/\/img\/(next|health|show)\/|\/img\/pals\/(phone|\w+-t\.)/.test(r.url()) && !early.some(n => r.url().includes(n))) asked.push(r.url()); });
      await page.goto(base + '/', {waitUntil: 'load'});
      if (withThem && motion !== 'reduce') {
        /* Outside the phone one of them runs right round it, bumps into its side, lands on its bottom and looks about. */
        await page.waitForFunction(() => document.querySelector('.hero-app').classList.contains('cast-in'), null, {timeout: 15000});
        const story = await page.evaluate(() => new Promise(done => {
          const el = document.querySelector('.mate--peppermint'), ph = document.querySelector('.hero-phone'), out = {left: false, right: false, behind: false, front: false, hit: null, sat: null, looks: []}, from = performance.now();
          const step = () => {
            const e = el.getBoundingClientRect(), g = ph.getBoundingClientRect(), x = e.left + e.width / 2, mid = g.left + g.width / 2, z = +el.style.zIndex, over = Math.abs(x - mid) < g.width / 2;
            if (x < g.left) out.left = true; if (out.left && x > g.right) out.right = true;
            if (over && z === 0) out.behind = true; if (over && z === 3) out.front = true;
            const star = document.querySelector('.cast-hit'); if (star && !out.hit) out.hit = {gap: Math.round(e.left - g.right), cell: Math.round(e.width)};
            const me = window.pharmaCast().peppermint;
            if (out.hit && me.clip === 'turn') { out.sat = {outside: x > g.right, upright: Math.abs(me.r) < 2}; if (!out.looks.includes(me.yaw)) out.looks.push(me.yaw); }
            if (Math.min(...out.looks) <= -40 && Math.max(...out.looks) >= 40 || performance.now() - from > 24000) return done(out);
            requestAnimationFrame(step);
          };
          step();
        }));
        assert(story.left && story.right && story.behind && story.front, `It runs right round the phone, behind it and in front ${at}: ${JSON.stringify(story)}`);
        assert(story.hit && Math.abs(story.hit.gap) < story.hit.cell * .6, `and into its side ${at}: ${JSON.stringify(story.hit)}`);
        assert.deepEqual(story.sat, {outside: true, upright: true}, `It sits down outside the phone ${at}`);
        assert(Math.min(...story.looks) <= -40 && Math.max(...story.looks) >= 40, `and looks both ways ${at}: ${story.looks}`);
      }
      await page.waitForTimeout(500);
      if (withThem) {
        if (motion === 'reduce') assert.deepEqual(await page.locator('.hero-pal').evaluate(h => [h.getAnimations({subtree: true}).length, document.querySelector('.hero-app').getAnimations({subtree: true}).filter(a => a.playState === 'running').length]), [0, 0], `They simply stand and sit there ${at}`);
        const orb = await page.locator('.mascot').boundingBox();
        assert(orb.x + orb.width <= width + 1 && orb.x + orb.width > width - 24 && orb.x > width / 2 && orb.y < 120, `The orange orb is at the top right ${at}: ${JSON.stringify(orb)}`);
      }
      assert.equal(asked.length, 0, `At the top of the page no screen, device or turning picture of these parts has loaded ${at}: ${asked[0]}`);
      const top = await page.locator('#goals').evaluate(e => e.getBoundingClientRect().top + scrollY), tall = await page.locator('#goals').evaluate(e => e.offsetHeight);
      for (let y = top - height; y < top + tall; y += height * .5) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(140); }
      await page.waitForTimeout(900);
      await page.waitForFunction(() => [...document.querySelectorAll('#goals img')].every(i => !i.getAttribute('src') || i.complete && i.naturalWidth), null, {timeout: 15000}).catch(() => {}); // a busy computer takes longer; what never comes is named below
      const seen = await page.locator('#goals').evaluate(sec => ({
        dim: [...sec.querySelectorAll('.next-card')].filter(c => getComputedStyle(c).opacity !== '1').map(c => c.id),
        broken: [...sec.querySelectorAll('img')].filter(i => i.getAttribute('src') && (!i.complete || !i.naturalWidth)).map(i => i.currentSrc || i.src),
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
        const tap = async sel => { const r = await page.locator(sel).boundingBox(), p = [r.x + r.width / 2, r.y + r.height * .5]; await (width < 600 ? page.touchscreen.tap(...p) : page.mouse.click(...p)); };
        await tap('.hero-pal .pal'); await page.waitForTimeout(80);
        assert.deepEqual(await page.locator('.hero-pal').evaluate(h => [h.classList.contains('is-happy'), h.classList.contains('is-hop')]), [true, motion !== 'reduce'], `A tap makes the one on the phone smile, and hop when motion is welcome ${at}`);
        /* Pausing: everything that moves by itself and never ends stops, all the way down the page.
           (Parts far away are put away whole by frame.js and draw nothing; each is looked at when it is near.) */
        assert.equal(await page.locator('.hold-all:visible').count(), motion === 'reduce' ? 0 : 2, `A way to pause wherever something moves by itself ${at}`);
        if (motion !== 'reduce') {
          await page.locator('.hold-all--hero').click(); await page.waitForTimeout(300);
          assert.deepEqual(await page.locator('.hold-all').evaluateAll(l => l.map(b => b.getAttribute('aria-label') || b.textContent)), ['Play the movement', 'Play the movement'], `Both buttons say what they do next ${at}`);
          const where = () => page.evaluate(() => JSON.stringify(Object.values(window.pharmaCast()).map(({going, ...m}) => m))), lying = await where(); await page.waitForTimeout(600);
          assert.equal(await where(), lying, `Paused, they all stay as they are ${at}`);
          const moving = new Set();
          for (let y = 0; y < pageTall; y += height * .8) {
            await page.evaluate(v => scrollTo({top: v, behavior: 'instant'}), y); await page.waitForTimeout(90);
            for (const name of await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.timeline === document.timeline && a.effect.getTiming().iterations === Infinity && !a.effect.target.closest('.is-put-away')).map(a => `${a.animationName} on ${a.effect.target.className || a.effect.target.tagName}${a.effect.pseudoElement || ''}`))) moving.add(name);
          }
          assert.deepEqual([...moving], [], `Paused, nothing goes on by itself ${at}`);
          await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'})); await page.waitForTimeout(300);
          await page.locator('.hold-all--hero').click(); await page.waitForTimeout(700);
          assert.notEqual(await where(), lying, `and played again, they move again ${at}`);
        }
        /* Scrolling into the phone: the ones outside fade with the words, and stop. */
        await page.evaluate(() => scrollTo({top: innerHeight * .5, behavior: 'instant'})); await page.waitForTimeout(900);
        if (motion !== 'reduce') {
          const pose = () => page.evaluate(() => JSON.stringify(window.pharmaCast()) + [...document.querySelectorAll('.mate')].map(m => +getComputedStyle(m).opacity < .05)), a = await pose(); await page.waitForTimeout(400);
          assert(await pose() === a && a.endsWith('true,true,true,true'), `Out of the way as you scroll in ${at}`);
        }
        const first = 'peppermint';
        await show('.pals-stage'); await page.waitForTimeout(500);
        await act('button[data-pal="peppermint"]'); await page.waitForTimeout(1200);
        assert.deepEqual([await shown('.pals-stage'), await shown('.hero-pal'), await page.locator('.hero-pal').getAttribute('aria-label')], [first, first, 'Peppermint, on the phone. Tap to say hello.'], `The one you pick is the one on the phone ${at}`);
        assert.equal(await page.locator('.mascot .pal').count(), 0, `and the corner keeps the orange orb ${at}`);
        const card = () => page.locator('.pals-card').evaluate(c => ['.pals-name', '.pals-line', '.pals-level'].map(q => c.querySelector(q).textContent));
        await act('button[data-pal="guardian"]'); await page.waitForTimeout(1200);
        assert.deepEqual([await shown('.pals-stage'), await card(), await shown('.hero-pal')], ['guardian', ['Who is this?', 'A hint: white wings and a soft halo', 'Ultra rare. Earn it with goals'], first], `One of the others stands in the dark, and is not yours yet ${at}`);
        assert(await page.locator('.pals-stage .pal').evaluate(p => p.classList.contains('is-secret') && p.querySelector('img').getAttribute('src').endsWith('guardian-q.webp')) && await page.locator('.pals-things button:enabled').count() === 0, `as a shadow, which nobody dresses ${at}`);
        await act('[data-do="turn"]'); await page.waitForTimeout(300);
        assert(!await page.evaluate(() => document.querySelector('.pals-stage').classList.contains('is-turned')), `or turns round ${at}`);
        await act('[data-do="power"]'); await page.waitForTimeout(motion === 'reduce' ? 200 : 1700);
        assert.deepEqual([(await card())[0], await page.locator('.pals-stage .pal').evaluate(p => p.classList.contains('is-secret'))], ['Who is this?', true], `Powered up, it still does not say who it is ${at}`);
        await act('button[data-pal="moss"]'); await page.waitForTimeout(700);
        assert.deepEqual([(await card())[0], (await card())[2], await shown('.hero-pal')], ['Who is this?', 'Earn it with goals', first], `The same for one without a level ${at}`);
        await act('button[data-pal="gumdrop"]'); await page.waitForTimeout(1200);
        assert.deepEqual([await shown('.pals-stage'), await page.locator('.pals-name').innerText(), await page.locator('.pals-level').innerText(), await page.locator('.pals-grid [aria-pressed="true"]').count()], ['gumdrop', 'Gumdrop', 'One of the five you pick from', 1], `A tap in the list puts it on the stage ${at}`);
        for (let i = 0; i < 3; i++) { const was = await shown('.pals-stage'); await act('[data-do="surprise"]'); await page.waitForTimeout(motion === 'reduce' ? 300 : 900); const now = await shown('.pals-stage'); assert(now !== was && ['gumdrop', 'frost', 'spark', 'biscuit', 'peppermint'].includes(now), `A surprise is one of the five you can see ${at}: ${now}`); }
        await act('button[data-pal="gumdrop"]'); await page.waitForTimeout(700);
        await act('[data-thing="beanie"]'); await act('[data-thing="scarf"]'); await act('[data-thing="cowboy"]');
        assert.deepEqual(await page.locator('.pal-worn img').evaluateAll(l => l.map(i => i.dataset.thing)), ['scarf', 'cowboy'], `It wears one hat at a time ${at}`);
        await act('[data-do="turn"]');
        await page.waitForFunction(() => document.querySelector('.pals-stage').classList.contains('is-turned'), null, {timeout: 5000});
        if (motion !== 'reduce') await page.waitForFunction(() => !document.querySelector('.pals-stage').classList.contains('is-turned'), null, {timeout: 5000});
        else { await page.waitForTimeout(700); assert(await page.evaluate(() => document.querySelector('.pals-stage').classList.contains('is-turned')), `Under Reduce Motion it turns by a quarter and stays ${at}`); }
        await act('button[data-pal="orb"]'); await page.waitForTimeout(1100);
        assert.deepEqual([await page.locator('.hero').evaluate(h => h.classList.contains('hero--orb')), (await page.locator('.hero-screen > img').getAttribute('src'))], [true, '/img/app/00-home-660.webp'], `The orange orb is there to pick too, everywhere ${at}`);
        await act('button[data-pal="frost"]'); await page.waitForTimeout(1100);
        assert.equal(await page.locator('.hero-screen > img').getAttribute('src'), '/img/app/01-home-pal-660.webp', `and back ${at}`);
        assert.equal(await page.locator('.pal-host .pal > img').evaluateAll(l => l.filter(i => i.currentSrc && i.complete && !i.naturalWidth).length), 0, `No broken companion ${at}`);
      }
      /* What an answer uses: each way lights what it can use, and no more. */
      await show('.mix'); await page.waitForTimeout(900);
      for (const [i, on, ask] of [[1, 'medicines allergies conditions documents', 'What is each of my medicines for?'], [2, 'medicines allergies conditions readings', 'How did I sleep this week?'], [0, 'medicines allergies conditions pack', 'Can I take this with my other medicines?']]) {
        await page.locator('.mix-ways button').nth(i).click(); await page.waitForTimeout(120);
        assert.deepEqual([await page.locator('.mix-in .is-on').evaluateAll(l => l.map(e => e.dataset.part).join(' ')), await page.locator('.mix-q').innerText(), await page.locator('.mix-ways [aria-pressed="true"]').count()], [on, ask, 1], `Way ${i + 1} lights what it can use ${at}`);
        assert.equal(await page.locator('.mix-says').innerText().then(s => s.replace(/\s+/g, ' ')), await page.locator('.mix-ways button').nth(i).getAttribute('data-says'), `and says so ${at}`);
      }
      await page.waitForTimeout(motion === 'reduce' ? 0 : 5600);
      assert.equal(await page.locator('.mix-ways [aria-pressed="true"]').innerText(), 'Snap a photo', `Once you have picked, it stays with your pick ${at}`);
      if (motion === 'reduce') assert.equal(await page.locator('.mix').evaluate(m => m.getAnimations({subtree: true}).length), 0, `and nothing there moves ${at}`);
      await show('.sync'); await page.waitForTimeout(700);
      for (const [device, n] of [['ring', 6], ['phone', 3], ['watch', 12]]) {
        await act(`.sync-device[data-device="${device}"]`); await page.waitForTimeout(motion === 'reduce' ? 80 : 2100);
        const reads = await page.locator('.sync-reads .is-on').evaluateAll(l => l.map(e => e.innerText.replace(/\s+/g, ' ')));
        assert.equal(reads.length, n, `A ${device} lights ${n} readings ${at}`);
        assert(reads.every(r => r.endsWith('from your ' + device)), `and each says so ${at}: ${reads[0]}`);
        assert(device === 'phone' ? !reads.some(r => /^(Sleep|Blood|Wrist)/.test(r)) : reads[0].startsWith('Sleep 7 h 12 min'), `Only what it can add ${at}: ${reads[0]}`);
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
    };
    await Promise.all([[390, 844, 'reduce', 'dark'], [320, 640, 'reduce', 'light'], [1440, 900, 'reduce', 'light'], [820, 1180, 'reduce', 'light']].map(visit));
    await Promise.all([[390, 844, 'no-preference', 'light'], [1440, 900, 'no-preference', 'dark']].map(visit));
  } finally { await browser.close(); server.close(); }
  console.log('Companions, health and goals: words, pictures, motion, width and what a tap does are as they should be.');
})().catch(error => { console.error(error); process.exit(1); });
