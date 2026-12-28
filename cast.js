/* THE COMPANIONS OUTSIDE THE PHONE (founder, 29 Dec 2026: "i meant the companion featured
   outside being cute and one of them running around and it hits the side of the iphone and
   falls on its butt then looks around"). Styles and pictures: _cast.css.

   One floor runs under the phone. Peppermint sits beside it. It gets up, runs right round
   the phone (behind it, then in front), charges at its side, bumps into it, falls back on
   its bottom and looks about; a while later, or when you tap it, it goes again. The others
   watch it, look at your pointer, kick their feet, wave and laugh. All of it is one clock:
   every companion is a small story (a generator) that is given the time that has passed.
   It stops off screen, behind the film, in a hidden tab, once you have scrolled into the
   phone, and with "Pause the movement". Reduce Motion: they sit and stand still. */
(() => {
  const hero = document.querySelector('.hero--app'), app = hero && hero.querySelector('.hero-app'), phone = hero && hero.querySelector('.hero-phone');
  const $ = s => app.querySelector(s);
  if (!app || !$('.mate--peppermint') || !('IntersectionObserver' in window)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), stage = hero.querySelector('.hero-stage');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), mix = (a, b, u) => a + (b - a) * u, soft = u => u * u * (3 - 2 * u);
  const some = (a, b) => a + Math.random() * (b - a);

  /* ── The place, in pixels from the middle of the phone's top edge ─────── */
  let C = 200, half = 700, ph = 126, floor = 400, small = false, spot = 0;
  const measure = () => {
    app.style.removeProperty('--cell');
    C = Math.round($('.mate').offsetWidth) || 200; app.style.setProperty('--cell', C + 'px');
    half = document.documentElement.clientWidth / 2; ph = phone.offsetWidth / 2; small = innerWidth <= 734;
    let y = 0; for (let el = app; el && el !== stage; el = el.offsetParent) y += el.offsetTop;
    /* The floor is just above the foot of the screen, or the foot of the phone if that is seen. */
    floor = hero.classList.contains('is-screen') ? Math.min(phone.offsetHeight, stage.clientHeight - y - (small ? 74 : Math.max(44, C * .28))) : phone.offsetHeight;
    spot = Math.min(ph + C * .5, half - C * .27);
  };

  /* ── One companion ────────────────────────────────────────────────────── */
  const make = (key, turns, first, mirrored) => {
    const el = $('.mate--' + key), body = el.querySelector('.mate-body'), face = el.querySelector('.mate-face'), shade = el.querySelector('.mate-floor');
    /* x across, d how near (-1 behind the phone, 1 in front), z above the floor, r turned,
       f the picture, yaw which way it looks, look 'shut' or 'smile'. */
    const m = {key, el, x: 0, d: 0, z: 0, r: 0, sx: 1, sy: 1, k: 1, f: 0, flip: mirrored, look: '', yaw: 0, rows: turns === 13 ? 6 : 2, was: {}};
    const set = (node, name, value) => { const id = name + (node === el ? '' : node === body ? 1 : node === face ? 2 : 3); if (m.was[id] !== value) { m.was[id] = value; node.style[name] = value; } };
    m.face = yaw => { m.yaw = yaw; const reach = turns === 13 ? 54 : 48, i = clamp(Math.round(((m.flip ? -yaw : yaw) + reach) / (2 * reach) * (turns - 1)), 0, turns - 1); m.turn = i; m.f = first + i; };
    m.draw = () => {
      const near = 1 + m.d * .06;
      set(el, 'transform', `translate(${m.x.toFixed(1)}px, ${(floor - C * .97 * .978 + m.d * C * .05).toFixed(1)}px)`);
      set(el, 'zIndex', m.d < -.25 ? '0' : m.d > .25 ? '3' : '2');
      set(body, 'transform', `translateY(${(-m.z * C).toFixed(1)}px) rotate(${m.r.toFixed(1)}deg) scale(${((m.flip ? -1 : 1) * m.sx * m.k * near).toFixed(3)}, ${(m.sy * m.k * near).toFixed(3)})`);
      set(body, 'backgroundPosition', `${(m.f % 7) / 6 * 100}% ${Math.floor(m.f / 7) / (m.rows - 1) * 100}%`);
      const on = m.look && m.f >= first && m.f < first + turns;
      set(face, 'visibility', on ? 'inherit' : 'hidden');
      if (on) set(face, 'backgroundPosition', `${m.turn / (turns - 1) * 100}% ${m.look === 'smile' ? 100 : 0}%`);
      set(shade, 'transform', `scale(${(m.k * near * Math.max(.4, 1 - m.z * 1.4)).toFixed(3)})`);
      set(shade, 'opacity', Math.max(.25, 1 - m.z * 1.8).toFixed(2));
    };
    return m;
  };
  const pep = make('peppermint', 13, 25, true), bis = make('biscuit', 9, 0, false), spark = make('spark', 9, 0, false), frost = make('frost', 9, 0, true), all = [frost, spark, bis, pep];
  /* Where each belongs, and how it is when nothing moves. */
  const places = () => {
    const wide = Math.min(ph + C * 1.12, half - C * .3);
    pep.x = spot; bis.x = small ? -Math.min(ph + C * .36, half - C * .27) : -wide - C * .12; spark.x = Math.min(ph + C * 1.42, half - C * .26);
    bis.d = .3; spark.d = -.5; frost.d = -1;
    frost.at = small ? -ph + C * .02 : -ph - C * .06; frost.x = frost.at; frost.up = small ? 1.15 : 0; frost.r = small ? -16 : -9; frost.z = frost.up;
  };
  const still = () => {
    places();
    Object.assign(pep, {d: 0, z: 0, r: 0, sx: 1, sy: 1, k: 1, flip: true, look: ''});
    for (const m of [bis, spark, frost]) Object.assign(m, {sx: 1, sy: 1, k: 1, look: ''});
    bis.z = spark.z = 0; spark.r = bis.r = 0;
    pep.face(-9); bis.face(12); spark.face(-12); frost.face(-12);
    for (const m of all) m.draw();
  };

  /* ── Time ─────────────────────────────────────────────────────────────── */
  function* over(ms, f) { let t = 0; while (t < ms) { t += yield; f(Math.min(1, t / ms), t); } }
  const rest = ms => over(ms, () => {});
  const heard = {bump: 0, n: 0};
  let px = 0, movedAt = -1e9, now = 0;
  addEventListener('pointermove', e => { px = e.clientX; movedAt = performance.now(); }, {passive: true});
  addEventListener('pointerdown', e => { px = e.clientX; movedAt = performance.now(); }, {passive: true});
  const pointing = () => performance.now() - movedAt < 2600;
  /* Which way it would have to look to see something at x (from the middle of the page). */
  const toward = (m, x) => clamp((x - m.x) / Math.max(160, C * 1.6), -1, 1) * 50;

  /* ── Small things: the star, the stars, the puffs ─────────────────────── */
  const thing = (name, x, y, frames, ms, ease = 'ease-out') => { const i = document.createElement('i'); i.className = name; i.setAttribute('aria-hidden', 'true'); i.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; app.append(i); i.animate(frames, {duration: ms, easing: ease, fill: 'forwards'}).onfinish = () => i.remove(); };
  const puff = (x, dir, size = 1) => thing('cast-puff', x, floor - C * .03, [{opacity: .95, scale: .4 * size, translate: '0 0'}, {opacity: 0, scale: 1.5 * size, translate: `${dir * C * .2}px ${-C * .07}px`}], 620);
  const dizzy = x => { for (let n = 0; n < 3; n++) { const o = n / 3 * Math.PI * 2, F = []; for (let i = 0; i <= 24; i++) { const a = o + i / 24 * Math.PI * 4, fade = Math.min(1, i / 3, (24 - i) / 5); F.push({translate: `${(Math.cos(a) * C * .22).toFixed(1)}px ${(Math.sin(a) * C * .055).toFixed(1)}px`, scale: (.85 + Math.sin(a) * .25).toFixed(2), opacity: fade}); } thing('cast-star cast-star--' + 'abc'[n], x, floor - C * .84, F, 1900, 'linear'); } };
  /* The phone takes the knock: it rocks away and back, and a star shows where. */
  const knock = d => {
    phone.animate([{transform: 'none'}, {transform: `translate(${d * 10}px, -2px) rotate(${d * 2.4}deg)`, offset: .16}, {transform: `translate(${d * -5}px, 0) rotate(${d * -1.4}deg)`, offset: .42}, {transform: `translate(${d * 2}px, 0) rotate(${d * .6}deg)`, offset: .7}, {transform: 'none'}], {duration: 620, easing: 'ease-out'});
    thing('cast-hit', -d * (ph + C * .02), floor - C * .52, [{opacity: 0, scale: .2, rotate: '-20deg'}, {opacity: 1, scale: 1.15, rotate: '6deg', offset: .3}, {opacity: 1, scale: 1, rotate: '0deg', offset: .6}, {opacity: 0, scale: .7, rotate: '10deg'}], 480);
  };

  /* ── Peppermint ───────────────────────────────────────────────────────── */
  let steps = 0;
  const stride = go => { steps += Math.abs(go); const f = steps / (C * .74) * 12; pep.f = Math.floor(f) % 12; pep.z = Math.abs(Math.sin(f / 12 * Math.PI * 2)) * .025; pep.look = ''; };
  function* run(to, pace, depth) {
    const from = pep.x, d0 = pep.d, dir = Math.sign(to - from) || 1, long = Math.abs(to - from); let gone = 0;
    pep.flip = dir < 0; pep.r = 0;
    while (gone < long) { const go = Math.min(long - gone, pace * C * (yield) / 1000); gone += go; pep.x = from + dir * gone; pep.d = mix(d0, depth, soft(Math.min(1, gone / (C * .8)))); stride(go); }
  }
  function* lap() {
    const out = ph + C * 1.85, end = out > half - C * .3 ? half + C * .62 : out, bend = C * .2;
    /* Up it gets, and a hop. */
    pep.look = ''; pep.f = 40; yield* over(150, u => { pep.sy = 1 - .06 * Math.sin(u * Math.PI); });
    pep.f = 41; yield* over(120, u => { pep.z = .05 * u; });
    yield* over(200, u => { pep.f = 12; pep.z = .05 + .1 * Math.sin(u * Math.PI) - .05 * u; }); puff(pep.x + C * .1, 1, .8);
    /* Behind the phone to the far side, round towards you, and back across in front. */
    yield* run(-end, 2.1, -1);
    yield* over(430, (u, t) => { pep.x = -end - bend * Math.sin(u * Math.PI); pep.d = -Math.cos(u * Math.PI); const yaw = -Math.cos(u * Math.PI) * 60; pep.flip = yaw < 0; pep.f = Math.abs(yaw) > 44 ? Math.floor(t / 34) % 12 : Math.abs(yaw) > 14 ? 12 : 13; pep.z = Math.abs(Math.sin(t / 70)) * .025; });
    yield* run(end, 2.25, 1);
    /* Round again, away from you. */
    yield* over(430, (u, t) => { pep.x = end + bend * Math.sin(u * Math.PI); pep.d = 1 - soft(u); const a = u * 180; pep.flip = a > 90; const b = a > 90 ? 180 - a : a; pep.f = b < 16 ? Math.floor(t / 34) % 12 : b < 44 ? 14 : b < 74 ? 15 : 16; pep.z = Math.abs(Math.sin(t / 70)) * .025; });
    pep.d = 0;
    /* It charges. The phone does not move out of the way. */
    yield* run(ph + C * .215, 3, 0);
    heard.n += 1; knock(-1);
    pep.f = 17; pep.z = .01; yield* over(95, u => { pep.sx = 1 - .1 * Math.sin(u * Math.PI); pep.x = ph + C * (.215 - .03 * Math.sin(u * Math.PI)); });
    pep.sx = 1;
    const x0 = pep.x;
    yield* over(430, u => { pep.f = u < .12 ? 18 : 19 + Math.min(3, Math.floor((u - .12) / .22)); pep.x = mix(x0, spot, 1 - (1 - u) ** 1.7); pep.z = .16 * 4 * u * (1 - u); });
    /* Down on its bottom: once hard, once softly. */
    puff(spot + C * .2, 1, 1.2); puff(spot - C * .16, -1, 1); dizzy(spot);
    pep.f = 23; pep.z = 0; yield* over(110, u => { pep.sy = 1 - .05 * Math.sin(u * Math.PI); });
    yield* over(230, u => { pep.f = 24; pep.sy = 1; pep.z = .06 * 4 * u * (1 - u); });
    pep.z = 0; pep.f = 23; yield* rest(80);
    pep.f = 24; yield* over(260, u => { pep.sy = 1 + .02 * Math.sin(u * 14) * (1 - u); });
    pep.sy = 1; for (let i = 0; i < 4; i++) { pep.f = 38 + i % 2; yield* rest(125); }
    /* And it looks about: this way, that way, and at you. */
    yield* look(-46, 260); yield* rest(420); yield* blink(); yield* look(46, 460); yield* rest(480); yield* blink(); yield* look(-6, 330);
    pep.look = 'smile'; yield* rest(950); pep.look = '';
  }
  function* look(yaw, ms) { const a = pep.yaw; yield* over(ms, u => pep.face(mix(a, yaw, soft(u)))); }
  function* blink() { pep.look = 'shut'; pep.face(pep.yaw); yield* rest(130); pep.look = ''; }
  /* Sitting there: your pointer, the others, a blink, a smile. */
  function* sit(ms) {
    let t = 0, aim = -8, next = 900, wink = some(1400, 2600), off = 0, long = ms;
    pep.f = 25; pep.face(pep.yaw);
    while (t < long) {
      const dt = yield; t += dt;
      if (pointing()) { aim = toward(pep, px - half); if (long < ms + 5000) long += dt * .6; } else if (t > next) { aim = Math.random() < .35 ? -6 : some(-50, 50); next = t + some(900, 2100); }
      pep.sy = 1 + .008 * Math.sin(t / 480);
      if (off && t > off) { pep.look = ''; off = 0; }
      if (t > wink) { const smile = Math.random() < .3; pep.look = smile ? 'smile' : 'shut'; off = t + (smile ? 900 : 130); wink = off + some(1500, 3600); }
      pep.face(mix(pep.yaw, aim, 1 - Math.exp(-dt / 130)));
    }
    pep.look = ''; pep.sy = 1;
  }
  let again = false;
  function* peppermint() { yield* sit(1300); for (;;) { yield* lap(); again = false; yield* sit(some(7500, 10500)); } }

  /* ── The others ───────────────────────────────────────────────────────── */
  /* Left alone a friend watches the runner or your pointer, and blinks; `turn` says what else. */
  function* watch(m, ms) {
    let t = 0, wink = some(700, 2600), off = 0; const n = heard.n, poked = m.poked;
    while (t < ms && heard.n === n && m.poked === poked) {
      const dt = yield; t += dt;
      const aim = pointing() ? toward(m, px - half) : toward(m, pep.x);
      if (off && t > off) { m.look = ''; off = 0; }
      if (t > wink) { m.look = 'shut'; off = t + 130; wink = off + some(1600, 3800); }
      m.sy = 1 + .008 * Math.sin(t / 460); m.face(mix(m.yaw || 0, aim, 1 - Math.exp(-dt / 150)));
    }
    m.look = ''; m.sy = 1;
    return heard.n !== n ? 'bump' : m.poked !== poked ? 'poke' : '';
  }
  const jump = (m, high, ms, f) => over(ms, u => { const k = Math.sin(u * Math.PI); m.f = f; m.z = high * k; m.sy = 1 + .05 * k - (u > .88 ? .08 * Math.sin((u - .88) / .12 * Math.PI) : 0); });
  function* waves(m, times, base = 0) { for (let i = 0; i < times * 4; i++) { m.f = [9, 10, 9, 11][i % 4]; m.r = base + Math.sin(i * 1.4) * 2; yield* rest(115); } m.r = base; }
  function* biscuit() {
    for (;;) {
      const why = yield* watch(bis, some(2200, 4600));
      if (why) { yield* rest(why === 'bump' ? 380 : 0); for (let i = 0; i < 7; i++) { bis.f = 12 + i % 2; bis.z = i % 2 ? .02 : 0; yield* rest(140); } bis.z = 0; }
      else for (let i = 0; i < 12; i++) { bis.f = [9, 10, 11, 10][i % 4]; yield* rest(105); }
    }
  }
  function* sparky() {
    for (;;) {
      const why = yield* watch(spark, some(3000, 6000));
      if (why === 'bump') { spark.f = 13; yield* over(620, u => { spark.z = u < .3 ? .05 * Math.sin(u / .3 * Math.PI) : 0; }); yield* rest(420); yield* jump(spark, .13, 360, 12); yield* jump(spark, .1, 330, 12); }
      else if (why) { yield* jump(spark, .16, 400, 12); yield* jump(spark, .1, 330, 12); }
      else yield* waves(spark, 2);
      spark.z = 0; spark.sy = 1;
    }
  }
  function* frosty() {
    /* Behind the phone, out for a look, and quickly back when there is a bang. */
    const hide = () => frost.at + C * .42, base = frost.r;
    const slide = (to, ms) => { const a = frost.x; return over(ms, u => { frost.x = mix(a, to, 1 - (1 - u) ** 3); }); };
    for (;;) {
      const why = yield* watch(frost, some(3200, 5200));
      if (why === 'bump') { frost.f = 13; yield* rest(160); yield* slide(hide(), 200); yield* rest(1300); frost.face(-24); yield* slide(frost.at, 620); }
      else { frost.r = base; yield* waves(frost, 2, base); if (Math.random() < .4) { yield* slide(hide(), 380); yield* rest(700); frost.face(-24); yield* slide(frost.at, 480); } }
    }
  }

  /* ── Going and stopping ───────────────────────────────────────────────── */
  let stories = null, seen = false, held = false, film = false, there = false, raf = 0, last = 0;
  const may = () => there && seen && !held && !film && !document.hidden && !calm.matches && !hero.classList.contains('is-faded');
  const tick = t => {
    raf = 0;
    if (!may()) { last = 0; return; }
    const dt = last ? Math.min(50, t - last) : 16; last = now = t;
    for (const [m, s] of stories) { s.next(dt); m.draw(); }
    raf = requestAnimationFrame(tick);
  };
  const begin = () => { still(); stories = [[frost, frosty()], ...(small ? [] : [[spark, sparky()]]), [bis, biscuit()], [pep, peppermint()]]; for (const [, s] of stories) s.next(); };
  const go = () => { if (raf || !may()) return; if (!stories) begin(); raf = requestAnimationFrame(tick); };
  /* Stopped for good, not only for a moment: they sit down where they belong. */
  const settle = () => { stories = null; if (there) still(); go(); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(app);
  document.addEventListener('pharmasnap:hold', e => { held = e.detail; settle(); });
  document.addEventListener('pharmasnap:promo', e => { film = !!(e.detail && e.detail.open); go(); });
  document.addEventListener('pharmasnap:rise', e => { if (!e.detail) go(); });
  document.addEventListener('visibilitychange', go);
  calm.addEventListener('change', settle);
  let later = 0;
  addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => { if (there) { measure(); settle(); } }, 220); });

  pep.el.addEventListener('click', () => {
    if (!there || calm.matches || held) { pep.look = 'smile'; pep.face(pep.yaw); pep.draw(); setTimeout(() => { pep.look = ''; pep.draw(); }, 1200); return; }
    if (again) return;
    again = true; const s = stories && stories.find(s => s[0] === pep);
    if (s && pep.f >= 25 && pep.f < 38) { s[1] = (function* () { yield* lap(); again = false; yield* sit(some(7500, 10500)); yield* peppermint(); })(); s[1].next(); } else again = false;
  });
  for (const m of [bis, spark, frost]) { m.poked = 0; m.el.addEventListener('click', () => { m.poked += 1; }); }

  /* The pictures come after the page. Then they pop up one after another. */
  const files = () => [pep, bis, ...(innerWidth <= 734 ? [] : [spark]), frost].flatMap(m => { const s = getComputedStyle(m.el); return ['--sheet', '--faces'].map(n => (s.getPropertyValue(n).match(/url\(["']?([^"')]+)/) || [])[1]); }).filter(Boolean);
  const arrive = async () => {
    await Promise.all(files().map(src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); }));
    measure(); there = true; still(); app.classList.add('cast-in');
    if (!calm.matches && !hero.classList.contains('is-faded')) all.forEach((m, i) => m.el.querySelector('.mate-body').animate([{scale: .3, opacity: 0}, {scale: 1.08, opacity: 1, offset: .6}, {scale: 1, opacity: 1}], {duration: 520, delay: i * 110, easing: 'cubic-bezier(.2, 1, .4, 1)', fill: 'backwards'}));
    go();
  };
  if (document.readyState === 'complete') setTimeout(arrive, 500); else addEventListener('load', () => setTimeout(arrive, 500), {once: true});
})();
