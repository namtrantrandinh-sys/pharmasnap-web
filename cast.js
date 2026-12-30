/* THE COMPANIONS OUTSIDE THE PHONE (founder, 29 Dec 2026: "i meant the companion featured
   outside being cute and one of them running around and it hits the side of the iphone and
   falls on its butt then looks around"). Styles and pictures: _cast.css.

   One floor runs under the phone. Peppermint sits beside it. It gets up, runs right round
   the phone (behind it, then in front), charges at its side, bumps into it, falls back on
   its bottom and looks about; a while later, or when you tap it, it goes again. The others
   watch it, look at your pointer, kick their feet, wave and laugh. All of it is one clock:
   every companion is a small story (a generator) that is given the time that has passed.
   Smooth (founder, 30 Dec 2026): they were played from few drawings, so a wave changed nine times a second
   and a turning head jumped nine degrees at a time, at any frame rate. Now every movement is
   a clip with the drawings in between (img/cast, cast.json says where each one lies), drawn
   on a small canvas of its own; the page itself only moves that canvas.
   It stops off screen, behind the film, in a hidden tab, once you have scrolled into the
   phone, and with "Pause the movement". Reduce Motion: they sit and stand still. */
(() => {
  const hero = document.querySelector('.hero--app'), app = hero && hero.querySelector('.hero-app'), phone = hero && hero.querySelector('.hero-phone');
  const $ = s => app.querySelector(s), frame = window.pharmaFrame;
  if (!app || !$('.mate--peppermint') || !frame || !('IntersectionObserver' in window)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), stage = hero.querySelector('.hero-stage');
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), mix = (a, b, u) => a + (b - a) * u, soft = u => u * u * (3 - 2 * u);
  const some = (a, b) => a + Math.random() * (b - a);

  /* ── The place, in pixels from the middle of the phone's top edge ─────── */
  let C = 200, half = 700, ph = 126, floor = 400, small = false, spot = 0;
  const measure = () => {
    app.style.removeProperty('--cell');
    C = Math.round($('.mate').offsetWidth) || 200; app.style.setProperty('--cell', C + 'px'); dpr = Math.min(devicePixelRatio || 1, Math.max(1, (innerWidth <= 734 ? 300 : 400) / C));
    half = document.documentElement.clientWidth / 2; ph = phone.offsetWidth / 2; small = innerWidth <= 734;
    let y = 0; for (let el = app; el && el !== stage; el = el.offsetParent) y += el.offsetTop;
    /* The floor is just above the foot of the screen, or the foot of the phone if that is seen. */
    floor = hero.classList.contains('is-screen') ? Math.min(phone.offsetHeight, stage.clientHeight - y - (small ? 74 : Math.max(44, C * .28))) : phone.offsetHeight;
    spot = Math.min(ph + C * .5, half - C * .27);
  };

  /* ── One companion ────────────────────────────────────────────────────────
     A pose lies in a cell 100 x 97, its floor 2.2% above the foot. The canvas is larger than
     the cell, for a hop or a lean; the shadow on the floor is drawn on it too. */
  const EDGE = {side: .17, top: .26, foot: .09}, CELL = 400;
  const shadow = document.createElement('canvas'); shadow.width = 128; shadow.height = 32;
  { const s = shadow.getContext('2d'), g = s.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#1D064FB8'); g.addColorStop(1, '#1D064F00'); s.scale(1, .25); s.fillStyle = g; s.fillRect(0, 0, 128, 128); }
  let clips = {}, dpr = 1;
  const make = (key, reach, mirrored) => {
    const el = $('.mate--' + key), art = document.createElement('canvas'), ctx = art.getContext('2d');
    art.className = 'mate-art'; el.prepend(art);
    /* x across, d how near (-1 behind the phone, 1 in front), up lifted for good, z above the
       floor, r turned, clip and at the pose, yaw which way it looks, look 'shut' or 'smile'. */
    const m = {key, el, art, ctx, x: 0, d: 0, up: 0, z: 0, r: 0, sx: 1, sy: 1, clip: 'turn', at: 0, flip: mirrored, look: '', yaw: 0, lids: {shut: 0, smile: 0}, was: {}, drawn: ''};
    const set = (name, value) => { if (m.was[name] !== value) { m.was[name] = value; el.style[name] = value; } };
    m.long = clip => clips[key] && clips[key][clip] ? clips[key][clip].length : 1;
    /* a pose of a clip, from its first (0) to its last (1) */
    m.show = (clip, u) => { m.clip = clip; m.at = Math.round(clamp(u, 0, 1) * (m.long(clip) - 1)); };
    m.face = yaw => { m.yaw = yaw; m.show('turn', ((m.flip ? -yaw : yaw) + reach) / (2 * reach)); };
    m.size = () => { const w = Math.round(C * (1 + 2 * EDGE.side) * dpr), h = Math.round(C * .97 * (1 + EDGE.top + EDGE.foot) * dpr); if (art.width !== w || art.height !== h) { art.width = w; art.height = h; m.drawn = ''; } };
    m.draw = (dt = 999) => {
      const near = 1 + m.d * .06, sheet = m.sheet, turned = m.clip === 'turn';
      set('transform', `translate3d(${m.x.toFixed(2)}px, ${(floor - C * .97 * .978 + m.d * C * .05 - m.up * C).toFixed(2)}px, 0)`);
      set('zIndex', m.d < -.25 ? '0' : m.d > .25 ? '3' : '2');
      /* the eyes close and open, and the smile comes, in a blink; not from one frame to the next */
      for (const how of ['shut', 'smile']) { const to = turned && m.look === how ? 1 : 0, step = dt / (how === 'shut' ? 55 : 110); m.lids[how] = turned ? clamp(m.lids[how] + clamp(to - m.lids[how], -step, step), 0, 1) : 0; }
      if (!sheet) return;
      const sx = ((m.flip ? -1 : 1) * m.sx * near), sy = m.sy * near, id = [m.clip, m.at, m.z.toFixed(4), m.r.toFixed(2), sx.toFixed(4), sy.toFixed(4), m.lids.shut.toFixed(2), m.lids.smile.toFixed(2)].join();
      if (id === m.drawn) return;
      m.drawn = id;
      const u = art.width / (1 + 2 * EDGE.side), k = u / CELL, foot = (EDGE.top + .978) * .97 * u, part = ([x, y, w, h, dx, dy]) => ctx.drawImage(sheet, x * m.k, y * m.k, w * m.k, h * m.k, (dx - CELL / 2) * k, (dy - CELL * .97 * .978) * k, w * k, h * k);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, art.width, art.height);
      if (!m.up) { const s = near * Math.max(.4, 1 - m.z * 1.4) * u * .52; ctx.globalAlpha = Math.max(.25, 1 - m.z * 1.8); ctx.drawImage(shadow, art.width / 2 - s / 2, foot - s * .075, s, s * .19); ctx.globalAlpha = 1; }
      ctx.translate(art.width / 2, foot - m.z * u); ctx.rotate(m.r * Math.PI / 180); ctx.scale(sx, sy);
      part(clips[key][m.clip][m.at]);
      if (turned) for (const how of ['shut', 'smile']) if (m.lids[how] > 0) { ctx.globalAlpha = m.lids[how]; part(clips[key][how][m.at]); ctx.globalAlpha = 1; }
    };
    return m;
  };
  const pep = make('peppermint', 54, true), bis = make('biscuit', 48, false), spark = make('spark', 48, false), frost = make('frost', 48, true), all = [frost, spark, bis, pep];
  /* Where each belongs, and how it is when nothing moves. */
  const places = () => {
    const wide = Math.min(ph + C * 1.12, half - C * .3);
    pep.x = spot; bis.x = small ? -Math.min(ph + C * .36, half - C * .27) : -wide - C * .12; spark.x = Math.min(ph + C * 1.42, half - C * .26);
    /* (On a small screen Frost looks out from behind the phone's top, but never up over the buttons.) */
    bis.d = .3; spark.d = -.5; frost.d = -1;
    frost.at0 = small ? -ph + C * .02 : -ph - C * .06; frost.x = frost.at0; frost.up = small ? Math.max(.3, Math.min(1.15, (floor + 14) / C - .81)) : 0; frost.r = small ? -16 : -9; frost.z = 0;
  };
  const still = () => {
    places();
    Object.assign(pep, {d: 0, z: 0, r: 0, sx: 1, sy: 1, flip: true, look: ''});
    for (const m of [bis, spark, frost]) Object.assign(m, {sx: 1, sy: 1, look: ''});
    bis.z = spark.z = 0; spark.r = bis.r = 0;
    pep.face(-9); bis.face(12); spark.face(-12); frost.face(-12);
    for (const m of all) { m.size(); m.draw(); }
  };

  /* ── Time ─────────────────────────────────────────────────────────────── */
  function* over(ms, f) { let t = 0; while (t < ms) { t += yield; f(Math.min(1, t / ms), t); } }
  const rest = ms => over(ms, () => {});
  /* A clip once through, or backwards; and to and fro, slowing at each end as an arm does (the
     clips that go to and fro are drawn that way). */
  const play = (m, clip, ms, back) => over(ms, u => m.show(clip, back ? 1 - u : u));
  const swing = (m, clip, ms, times, from = 0, also) => over(ms * times * 2, (u, t) => { const v = (t / ms + from) % 2; m.show(clip, v > 1 ? 2 - v : v); if (also) also(t); });
  function* turnTo(m, yaw, ms = 170) { const a = m.yaw; yield* over(ms, u => m.face(mix(a, yaw, soft(u)))); }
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
  const stride = go => { steps += Math.abs(go); const f = steps / (C * .74) % 1; pep.clip = 'run'; pep.at = Math.floor(f * pep.long('run')); pep.z = Math.abs(Math.sin(f * Math.PI * 2)) * .025; pep.look = ''; };
  function* run(to, pace, depth) {
    const from = pep.x, d0 = pep.d, dir = Math.sign(to - from) || 1, long = Math.abs(to - from); let gone = 0;
    pep.flip = dir < 0; pep.r = 0;
    while (gone < long) { const go = Math.min(long - gone, pace * C * (yield) / 1000); gone += go; pep.x = from + dir * gone; pep.d = mix(d0, depth, soft(Math.min(1, gone / (C * .8)))); stride(go); }
  }
  function* lap() {
    const out = ph + C * 1.85, end = out > half - C * .3 ? half + C * .62 : out, bend = C * .2;
    /* Up it gets, and a hop. */
    pep.look = ''; if (Math.abs(pep.yaw + 16) > 3) yield* turnTo(pep, -16);
    yield* over(470, u => { pep.show('up', u); pep.z = u > .55 ? .1 * Math.sin((u - .55) / .45 * Math.PI) : 0; }); puff(pep.x + C * .1, 1, .8);
    /* Behind the phone to the far side, round towards you, and back across in front. */
    yield* run(-end, 2.1, -1);
    yield* over(430, (u, t) => { pep.x = -end - bend * Math.sin(u * Math.PI); pep.d = -Math.cos(u * Math.PI); pep.show('front', u); pep.flip = u < .5; pep.z = Math.abs(Math.sin(t / 70)) * .025; });
    yield* run(end, 2.25, 1);
    /* Round again, away from you. */
    yield* over(430, (u, t) => { pep.x = end + bend * Math.sin(u * Math.PI); pep.d = 1 - soft(u); pep.show('back', u); pep.flip = u >= .5; pep.z = Math.abs(Math.sin(t / 70)) * .025; });
    pep.d = 0;
    /* It charges. The phone does not move out of the way. */
    yield* run(ph + C * .215, 3, 0);
    heard.n += 1; knock(-1);
    pep.z = .01; yield* over(110, u => { pep.show('crash', u); pep.sx = 1 - .1 * Math.sin(u * Math.PI); pep.x = ph + C * (.215 - .03 * Math.sin(u * Math.PI)); });
    pep.sx = 1;
    const x0 = pep.x;
    yield* over(470, u => { pep.show('fall', u); pep.x = mix(x0, spot, 1 - (1 - u) ** 1.7); pep.z = .16 * 4 * u * (1 - u); });
    /* Down on its bottom: once hard, once softly. */
    puff(spot + C * .2, 1, 1.2); puff(spot - C * .16, -1, 1); dizzy(spot);
    yield* over(640, u => { pep.show('land', u); pep.z = u > .2 && u < .68 ? .06 * Math.sin((u - .2) / .48 * Math.PI) : 0; });
    pep.z = 0; yield* play(pep, 'torub', 190); yield* swing(pep, 'rub', 130, 2); yield* play(pep, 'fromrub', 190); pep.face(-14);
    /* And it looks about: this way, that way, and at you. */
    yield* look(-46, 260); yield* rest(420); yield* blink(); yield* look(46, 460); yield* rest(480); yield* blink(); yield* look(-6, 330);
    pep.look = 'smile'; yield* rest(950); pep.look = '';
  }
  const look = (yaw, ms) => turnTo(pep, yaw, ms);
  function* blink() { pep.look = 'shut'; yield* rest(140); pep.look = ''; }
  /* Sitting there: your pointer, the others, a blink, a smile. */
  function* sit(ms) {
    let t = 0, aim = -8, next = 900, wink = some(1400, 2600), off = 0, long = ms;
    pep.face(pep.yaw);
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
  const jump = (m, high, ms) => over(ms, u => { const k = Math.sin(u * Math.PI); m.z = high * k; m.sy = 1 + .05 * k - (u > .88 ? .08 * Math.sin((u - .88) / .12 * Math.PI) : 0); });
  function* waves(m, times, base = 0) {
    yield* turnTo(m, m.flip ? 10 : -10); yield* play(m, 'towave', 170);
    yield* swing(m, 'wave', 215, times, .5, t => { m.r = base + Math.sin(t / 215 * Math.PI) * 1.6; });
    m.r = base; yield* play(m, 'towave', 190, true); m.face(m.yaw);
  }
  function* biscuit() {
    for (;;) {
      const why = yield* watch(bis, some(2200, 4600));
      if (why) yield* rest(why === 'bump' ? 380 : 0);
      yield* turnTo(bis, 0);
      if (why) { yield* play(bis, 'tolaugh', 150); yield* swing(bis, 'laugh', 150, 4, 0, t => { bis.z = .02 * Math.abs(Math.sin(t / 150 * Math.PI)); }); bis.z = 0; yield* play(bis, 'tolaugh', 170, true); }
      else { yield* play(bis, 'tokick', 120); yield* swing(bis, 'kick', 230, 3); yield* play(bis, 'tokick', 140, true); }
      bis.face(0);
    }
  }
  function* sparky() {
    for (;;) {
      const why = yield* watch(spark, some(3000, 6000));
      if (!why) { yield* waves(spark, 2); continue; }
      yield* turnTo(spark, 0, 110);
      if (why === 'bump') { yield* over(120, u => { spark.show('gasp', u); spark.z = .05 * Math.sin(u * Math.PI); }); yield* rest(760); yield* play(spark, 'gasp', 110, true); }
      yield* play(spark, 'cheer', 130); yield* jump(spark, .15, 400); yield* jump(spark, .1, 340); spark.z = 0; spark.sy = 1;
      yield* play(spark, 'cheer', 170, true); spark.face(0);
    }
  }
  function* frosty() {
    /* Behind the phone, out for a look, and quickly back when there is a bang. */
    const hide = () => frost.at0 + C * .42, base = frost.r;
    const slide = (to, ms) => { const a = frost.x; return over(ms, u => { frost.x = mix(a, to, u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2); }); };
    for (;;) {
      const why = yield* watch(frost, some(3200, 5200));
      if (why === 'bump') { yield* turnTo(frost, 0, 90); yield* play(frost, 'gasp', 110); yield* rest(90); yield* slide(hide(), 240); yield* rest(1300); frost.face(-24); yield* slide(frost.at0, 640); }
      else { frost.r = base; yield* waves(frost, 2, base); if (Math.random() < .4) { yield* slide(hide(), 420); yield* rest(700); frost.face(-24); yield* slide(frost.at0, 520); } }
    }
  }

  /* ── Going and stopping ───────────────────────────────────────────────── */
  let stories = null, seen = false, held = false, film = false, there = false, going = false, last = 0;
  const may = () => there && seen && !held && !film && !document.hidden && !calm.matches && !hero.classList.contains('is-faded');
  const tick = t => {
    if (!may()) { going = false; last = 0; return; }
    const dt = last ? Math.min(50, t - last) : 16; last = now = t;
    for (const [m, s] of stories) { s.next(dt); m.draw(dt); }
    frame(null, tick);
  };
  const begin = () => { still(); stories = [[frost, frosty()], ...(small ? [] : [[spark, sparky()]]), [bis, biscuit()], [pep, peppermint()]]; for (const [, s] of stories) s.next(); };
  const go = () => { if (going || !may()) return; if (!stories) begin(); going = true; frame(null, tick); };
  /* What each is doing now, for the tests. */
  window.pharmaCast = () => Object.fromEntries(all.map(m => [m.key, {clip: m.clip, at: m.at, x: Math.round(m.x), z: +m.z.toFixed(3), r: +m.r.toFixed(2), yaw: Math.round(m.yaw), look: m.look, drawn: m.drawn, going}]));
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
    if (!there || calm.matches || held) { pep.look = 'smile'; pep.draw(); setTimeout(() => { pep.look = ''; pep.draw(); }, 1200); return; }
    if (again) return;
    again = true; const s = stories && stories.find(s => s[0] === pep);
    if (s && pep.clip === 'turn') { s[1] = (function* () { yield* lap(); again = false; yield* sit(some(7500, 10500)); yield* peppermint(); })(); s[1].next(); } else again = false;
  });
  for (const m of [bis, spark, frost]) { m.poked = 0; m.el.addEventListener('click', () => { m.poked += 1; }); }

  /* The pictures come after the page, one after another, unpacked away from it and handed to
     the graphics card one a frame. Then they pop up. */
  const arrive = async () => {
    const some = [pep, bis, ...(innerWidth <= 734 ? [] : [spark]), frost], few = innerWidth <= 734;
    const get = async src => { const r = await fetch(src); if (!r.ok) throw new Error(src); return createImageBitmap(await r.blob()); };
    try {
      clips = await (await fetch('/img/cast/cast.json')).json();
      await Promise.all(some.map(async m => {
        const at = `/img/cast/${m.key}`;
        m.k = few ? .75 : 1;
        m.sheet = await get(`${at}${few ? '-s' : ''}.avif`).catch(() => { m.k = .75; return get(`${at}-s.webp`); });
      }));
    } catch { return; }
    measure();
    for (const m of some) { m.size(); m.draw(); await new Promise(r => requestAnimationFrame(r)); }
    there = true; still(); app.classList.add('cast-in');
    if (!calm.matches && !hero.classList.contains('is-faded')) all.forEach((m, i) => m.art.animate([{scale: .3, opacity: 0}, {scale: 1.08, opacity: 1, offset: .6}, {scale: 1, opacity: 1}], {duration: 520, delay: i * 110, easing: 'cubic-bezier(.2, 1, .4, 1)', fill: 'backwards'}));
    go();
  };
  if (document.readyState === 'complete') setTimeout(arrive, 500); else addEventListener('load', () => setTimeout(arrive, 500), {once: true});
})();
