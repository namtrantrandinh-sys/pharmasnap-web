/* THE COMPANIONS ON THE PAGE (founder, 28 Dec 2026: "Make the website more interactive.
   allow companions to be seen at homepage as well. changing the orange orb to a companion").

   1. The opening: a companion stands where the orange orb stood on the phone's Home
      screen. It runs about on that screen, bumps into the sides of the phone, tumbles over
      and lies there, breathing, kicking and looking about ("make the mascot on the screen
      have animation and move around running and hitting the phone", "then just laying there
      and animated"). A tap makes it run again. When you scroll it gets up and stands in
      its place, for the dive.
   2. #companions: a white stage. The one you pick turns, dresses up and powers up. The
      eleven that goals unlock stand in the dark: powering one up lights it for a moment.
   3. Your pick is also the one asleep in #health. Nothing is stored. The corner of the
      page keeps the orange orb (mascot.js).

   A companion is one picture without eyes and a sheet of three faces laid over it (eyes
   open, shut, smiling), so its eyes can look at you: _pals.css. All the pictures are the
   app's own drawing of them. Names and levels are read from the buttons in the page.
   Reduce Motion: everything can still be picked, dressed and turned, but nothing moves
   by itself and no eyes follow. Without this file the page shows still companions. */
(() => {
  const grid = document.querySelector('.pals-grid');
  if (!grid || !('IntersectionObserver' in window)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const P = '/img/pals/', $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const all = new Map($$('button[data-pal]', grid).map(b => [b.dataset.pal, {key: b.dataset.pal, name: b.textContent.trim(), line: b.dataset.line, tier: +b.dataset.tier || 0, glow: b.dataset.glow, secret: b.dataset.secret || '', button: b}]));
  const secret = key => !!all.get(key).secret;
  /* How far to the side the eyes may go on the bodies that are not smooth, as in the app. */
  const ASIDE = {cloud: .73, mossy: .9, patches: .9, prism: .73};
  /* `now` is yours; `onStage` can also be one of the eleven, which are not yours yet. */
  let now = $('.hero-pal .pal') ? $('.hero-pal .pal').dataset.pal : 'gumdrop', onStage = now, peek = false;

  /* ── One companion: its picture and its faces ─────────────────────────── */
  const got = new Map();
  const load = src => { if (!got.has(src)) { const i = new Image(); i.src = src; got.set(src, i.decode().then(() => true, () => false)); } return got.get(src); };
  const files = (key, host) => key === 'orb' ? ['/img/orb-hd.webp'] : [`${P}${key}${host.dataset.big === undefined ? '-m' : ''}.webp`, `${P}${key}-f.webp`, ...(secret(key) ? [`${P}${key}-q.webp`, `${P}${key}-qf.webp`] : [])];
  const put = (host, key) => {
    const pal = $('.pal', host), img = $('img', pal), orb = key === 'orb', dark = secret(key) && !peek;
    pal.dataset.pal = key;
    pal.classList.toggle('is-orb', orb);
    pal.classList.toggle('is-armour', key.startsWith('apex_'));
    pal.classList.toggle('is-secret', dark);
    if (orb) { img.removeAttribute('srcset'); img.src = '/img/orb-hd.webp'; pal.style.removeProperty('--face'); }
    else if (dark) { img.removeAttribute('srcset'); img.src = `${P}${key}-q.webp`; pal.style.setProperty('--face', `url("${P}${key}-qf.webp")`); }
    else { img.srcset = `${P}${key}-m.webp 480w, ${P}${key}.webp 960w`; img.src = `${P}${key}-m.webp`; pal.style.setProperty('--face', `url("${P}${key}-f.webp")`); }
    if (host === heroPal) { pal.style.setProperty('--act', `url("${P}${key}-r.webp")`); host.setAttribute('aria-label', `${all.get(key).name}, on the phone. Tap to make it run.`); }
    pal.style.setProperty('--aside', ASIDE[key] || 1);
    host.style.setProperty('--glow', '#' + all.get(key).glow);
  };
  /* The new one is fetched first, then the old one goes and the new one pops in. */
  const change = async (host, key, quiet) => {
    if (!host || $('.pal', host).dataset.pal === key && !host.coming) return;
    const n = host.coming = (host.coming || 0) + 1, mine = () => host.coming === n;
    if (!quiet) await Promise.race([Promise.all(files(key, host).map(load)), wait(2500)]);
    if (!mine()) return;
    if (quiet || calm.matches || resting) { put(host, key); host.coming = 0; return; }
    host.classList.remove('is-arriving'); host.classList.add('is-leaving');
    await wait(150);
    if (!mine()) return;
    put(host, key);
    host.classList.remove('is-leaving'); host.classList.add('is-arriving');
    await wait(720);
    if (mine()) { host.classList.remove('is-arriving'); host.coming = 0; }
  };

  /* ── Eyes: they look at the pointer, the finger or where the phone tips ── */
  const seen = new Set(), hero = $('.hero--app');
  let x = 0, y = 0, at = -1e9, tip = null, tipAt = -1e9, film = false, resting = false, raf = 0, last = 0;
  const awake = () => !film && !resting && !document.hidden && !calm.matches;
  const held = host => hero && hero.classList.contains('is-rising') && hero.contains(host);
  const tick = t => {
    raf = 0;
    const k = 1 - Math.exp(-Math.min(64, t - (last || t - 16)) / 95), quiet = t - at > 2600, hosts = [...seen].filter(h => !held(h));
    last = t;
    const to = hosts.map(h => {
      if (t - tipAt < 900) return tip;
      if (quiet) return h.look || [0, 0];
      const r = h.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .44), d = Math.hypot(dx, dy) || 1, reach = 1 - Math.exp(-d / Math.max(90, r.width * .5));
      const ex = dx / d * reach, ey = dy / d * reach, a = h.lie || 0;
      return a ? [ex * Math.cos(a) + ey * Math.sin(a), ey * Math.cos(a) - ex * Math.sin(a)] : [ex, ey];
    });
    let going = false;
    hosts.forEach((h, i) => {
      const e = h.eyes || (h.eyes = [0, 0]), gx = to[i][0] - e[0], gy = to[i][1] - e[1];
      if (Math.abs(gx) + Math.abs(gy) < .004) return;
      e[0] += gx * k; e[1] += gy * k; going = true;
      h.style.setProperty('--mx', e[0].toFixed(3)); h.style.setProperty('--my', e[1].toFixed(3));
    });
    if (going) run(); else last = 0;
  };
  const run = () => { if (!raf && seen.size && awake()) raf = requestAnimationFrame(tick); };
  const point = e => { x = e.clientX; y = e.clientY; at = performance.now(); run(); };
  addEventListener('pointermove', point, {passive: true});
  addEventListener('pointerdown', point, {passive: true});
  document.addEventListener('pharmasnap:tilt', e => { tip = e.detail; tipAt = performance.now(); run(); });

  /* Left alone, each blinks, now and then smiles or looks somewhere. */
  const flash = (host, name, ms) => { host.classList.add(name); setTimeout(() => host.classList.remove(name), ms); };
  const live = host => {
    clearTimeout(host.life);
    if (!seen.has(host) || !awake()) return;
    host.life = setTimeout(() => {
      const r = Math.random();
      if (r < .72 || held(host)) flash(host, 'is-blink', 170);
      else if (r < .86) flash(host, 'is-happy', 900);
      else { host.look = [Math.random() * 1.8 - .9, Math.random() * 1.2 - .5]; run(); setTimeout(() => { host.look = null; run(); }, 1300); }
      live(host);
    }, 1900 + Math.random() * 3200);
  };
  const eye = new IntersectionObserver(list => {
    for (const e of list) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); live(e.target); }
    run();
  }, {rootMargin: '10% 0px'});
  const wake = () => { for (const h of seen) live(h); if (awake()) run(); };
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('pharmasnap:hold', e => { resting = e.detail; wake(); });
  document.addEventListener('pharmasnap:promo', e => { film = !!(e.detail && e.detail.open); wake(); });
  calm.addEventListener('change', () => { if (calm.matches) for (const h of $$('.pal-host')) { h.eyes = null; h.style.removeProperty('--mx'); h.style.removeProperty('--my'); h.classList.remove('is-blink', 'is-happy'); } wake(); });

  /* ── The one you pick, everywhere it stands ───────────────────────────── */
  const heroPal = $('.hero-pal'), stage = $('.pals-stage'), asleep = $('.night-pal');
  const home = $('.hero-screen > img'), homes = home && {src: home.getAttribute('src'), srcset: home.srcset, alt: home.alt};
  const nearNow = new Set();
  const near = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { nearNow.add(e.target); change(e.target, e.target === stage ? onStage : now, true); } else nearNow.delete(e.target);
  }, {rootMargin: '120% 0px'});
  const show = key => {
    onStage = key; peek = false;
    if (nearNow.has(stage)) change(stage, key);
    card(key);
    for (const [k, p] of all) p.button.setAttribute('aria-pressed', String(k === key));
    /* One of the eleven is not yours yet: the phone and the night keep the one you have. */
    const was = now;
    if (secret(key) || key === was) return;
    now = key;
    const top = scrollY < innerHeight, orb = key === 'orb';
    if (heroPal) {
      hero.classList.toggle('hero--orb', orb);
      /* The orange orb has its own Home screen in the app ("Tap the sphere to talk"). */
      if (orb) { home.srcset = home.dataset.orbSrcset; home.src = home.dataset.orbSrc; home.alt = home.dataset.orbAlt; }
      else if (was === 'orb') { home.srcset = homes.srcset; home.src = homes.src; home.alt = homes.alt; }
      if (!orb) { change(heroPal, key, !top); const face = $('.hero-ava img'); load(`${P}${key}-s.webp`).then(() => { if (now === key) face.src = `${P}${key}-s.webp`; }); }
      hero.style.setProperty('--glow', '#' + all.get(key).glow);
      document.dispatchEvent(new Event('pharmasnap:pal'));
    }
    if (asleep && nearNow.has(asleep)) change(asleep, key);
  };

  /* ── 1. The opening ───────────────────────────────────────────────────── */
  if (heroPal) {
    const phone = $('.hero-phone'), glass = $('.hero-screen'), actor = $('.pal', heroPal), act = $('.run-act', heroPal), floor = $('.run-floor', heroPal), stars = $('.run-stars', heroPal);
    const BIG = 1.9, LIE = 94;
    /* Where it is, in widths of the phone's screen from its place on Home: x, y on the
       floor, z above it; r how far it is turned over, k how big; f the picture (0 to 7
       running, 8 the bump, 9 in the air, 10 lying); left: it faces that way. */
    let pos = {x: 0, y: 0, z: 0, r: 0, k: 1, sx: 1, sy: 1, f: 9, left: false}, W = 1, w = 1, turn = 0;
    const measure = () => { W = glass.clientWidth || 1; w = heroPal.offsetWidth || 1; };
    const stand = next => {
      pos = {...pos, z: 0, sx: 1, sy: 1, ...next};
      const {x, y, z, r, k, sx, sy, f, left} = pos;
      actor.style.transform = `translate(${(x * W).toFixed(1)}px, ${((y - z) * W).toFixed(1)}px) scale(${k.toFixed(3)}) rotate(${r.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      act.style.backgroundPosition = f < 10 ? `${(f % 8) / 7 * 100}% ${f > 7 ? 100 : 0}%` : '';
      act.style.transform = left && f < 10 ? 'scaleX(-1)' : '';
      const flat = k * Math.max(.45, 1 - z * 1.6) * (f > 9 ? 1.3 : 1);
      floor.style.transform = `translate(${(x * W).toFixed(1)}px, ${(y * W + .31 * w * (k - 1)).toFixed(1)}px) scale(${flat.toFixed(3)})`;
      floor.style.opacity = Math.max(.3, 1 - z * 2).toFixed(2);
    };
    /* One movement; whatever starts next ends it. */
    const go = (ms, f) => { if (resting) { f(1, ms); return Promise.resolve(true); } const mine = turn; return new Promise(done => { const s = performance.now(); const step = t => { if (mine !== turn) return done(false); const u = clamp((t - s) / ms, 0, 1); f(u, t - s); if (u < 1) requestAnimationFrame(step); else done(true); }; requestAnimationFrame(step); }); };
    const runTo = (x, y) => { const a = pos; return go(Math.max(260, Math.hypot(x - a.x, y - a.y) / 1.2 * 1000), (u, t) => stand({x: a.x + (x - a.x) * u, y: a.y + (y - a.y) * u, r: 0, f: Math.floor(t / 46) % 8, left: x < a.x})); };
    /* The phone takes the knock: it rocks away and back, and a star shows where. */
    const knock = d => {
      phone.animate([{translate: '0 0', rotate: '0deg'}, {translate: `${d * 11}px -2px`, rotate: `${d * 2.6}deg`, offset: .16}, {translate: `${d * -6}px 0`, rotate: `${d * -1.5}deg`, offset: .42}, {translate: `${d * 2}px 0`, rotate: `${d * .6}deg`, offset: .7}, {translate: '0 0', rotate: '0deg'}], {duration: 620, easing: 'ease-out'});
      const star = document.createElement('i');
      star.className = 'hero-hit'; star.style.left = d < 0 ? '2%' : '98%'; star.style.top = glass.offsetTop + heroPal.offsetTop + w * .42 + pos.y * W + 'px';
      phone.append(star);
      star.animate([{opacity: 0, scale: .2, rotate: '-20deg'}, {opacity: 1, scale: 1.1, rotate: '6deg', offset: .3}, {opacity: 1, scale: 1, rotate: '0deg', offset: .6}, {opacity: 0, scale: .7, rotate: '10deg'}], {duration: 460, easing: 'ease-out'}).onfinish = () => star.remove();
    };
    const squash = d => { knock(d); const a = pos; return go(130, u => { const k = Math.sin(Math.PI * Math.min(1, u * 1.1)); stand({x: a.x + d * .012 * k, sx: 1 - .2 * k, sy: 1 + .08 * k, f: 8}); }); };
    const bump = async d => { if (!await squash(d)) return false; const a = pos; return go(240, u => stand({x: a.x - d * .09 * u, z: .24 * u * (1 - u), r: -d * 16 * Math.sin(Math.PI * u), f: 9})); };
    const spot = () => ({x: -.02, y: .098 * BIG * w / W - .03});
    const bounce = () => {
      const to = spot();
      heroPal.lie = LIE * Math.PI / 180;
      heroPal.classList.add('is-lying');
      return go(460, u => { const k = Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u); stand({...to, z: .06 * k, r: LIE + Math.sin(u * 9) * 5 * (1 - u), k: BIG, sx: 1 + .12 * (1 - u) * Math.cos(u * 9), f: 10, left: false}); });
    };
    /* Ready when the pictures of it running are there; without them it simply stands. */
    const ready = async () => {
      const key = actor.dataset.pal, mine = ++turn;
      if (calm.matches || key === 'orb') return false;
      const ok = await Promise.all(['r', 'f'].map(e => load(`${P}${key}-${e}.webp`)));
      if (mine !== turn || !ok[0]) return false;
      measure();
      heroPal.lie = 0; heroPal.classList.remove('is-lying', 'is-dizzy'); heroPal.classList.add('is-acting');
      return true;
    };
    const hopUp = (ms, high) => { const a = pos, r = ((a.r + 180) % 360 + 360) % 360 - 180; return go(ms, u => stand({x: a.x * (1 - u), y: a.y * (1 - u), z: a.z * (1 - u) + high * 4 * u * (1 - u), r: r * (1 - u), k: a.k + (BIG - a.k) * u, f: 9, left: false})); };
    const perform = async () => {
      if (!await ready()) return;
      /* As far as its body goes to either side, and as far down as can be seen. */
      const far = .5 - .165 * BIG * w / W, seenTo = (innerHeight - heroPal.getBoundingClientRect().top - w * .95) / W, low = clamp(seenTo, .12, .92);
      if (!await hopUp(420, .16)) return;
      if (!await runTo(far, .1) || !await bump(1)) return;
      if (!await runTo(-far, low * .62) || !await bump(-1)) return;
      if (!await runTo(far, low) || !await bump(1)) return;
      if (!await runTo(-far, .06) || !await squash(-1)) return;
      const a = pos, to = spot();
      if (!await go(820, u => stand({x: a.x + (to.x - a.x) * u, y: a.y + (to.y - a.y) * u, z: .3 * 4 * u * (1 - u), r: (LIE + 360) * (1 - (1 - u) ** 1.6), f: 9}))) return;
      stars.style.transform = `translate(${((to.x + .33 * BIG * w / W) * W).toFixed(1)}px, ${((to.y - .05) * W).toFixed(1)}px)`;
      heroPal.classList.add('is-dizzy'); setTimeout(() => heroPal.classList.remove('is-dizzy'), 2600);
      await bounce();
    };
    /* Back at the top of the page: a hop, and it flops down again. */
    const flop = async () => {
      if (!await ready()) return;
      const a = pos, to = spot();
      if (await go(560, u => stand({x: a.x + (to.x - a.x) * u, y: a.y + (to.y - a.y) * u, z: a.z * (1 - u) + .8 * u * (1 - u), r: a.r + (LIE - a.r) * u * u, k: a.k + (BIG - a.k) * u, f: 9}))) await bounce();
    };
    /* The phone rises: up it gets, and stands where Home has it. */
    const home0 = {x: 0, y: 0, z: 0, r: 0, k: 1};
    const rise = async () => {
      turn += 1; heroPal.lie = 0; heroPal.classList.remove('is-lying', 'is-dizzy');
      if (!heroPal.classList.contains('is-acting')) return;
      const a = pos, r = ((a.r + 180) % 360 + 360) % 360 - 180;
      if (await go(300, u => stand({x: a.x * (1 - u), y: a.y * (1 - u), z: a.z * (1 - u), r: r * (1 - u), k: a.k + (1 - a.k) * u, f: 9}))) still();
    };
    const still = () => { turn += 1; pos = {...pos, ...home0}; heroPal.lie = 0; heroPal.classList.remove('is-acting', 'is-lying', 'is-dizzy'); actor.style.transform = ''; };
    eye.observe(heroPal);
    hero.style.setProperty('--glow', '#' + all.get(now).glow);
    actor.style.setProperty('--act', `url("${P}${actor.dataset.pal}-r.webp")`);
    heroPal.addEventListener('click', () => { if (calm.matches || resting) flash(heroPal, 'is-happy', 1300); else perform(); });
    /* "Pause the movement" (hold.js): it lies down at once and keeps still. */
    document.addEventListener('pharmasnap:hold', e => { if (e.detail && heroPal.classList.contains('is-acting') && !heroPal.classList.contains('is-lying')) { turn += 1; bounce(); } });
    document.addEventListener('pharmasnap:rise', e => { if (e.detail) rise(); else flop(); });
    addEventListener('load', () => setTimeout(() => { if (hero.classList.contains('is-rising')) return; if (scrollY > innerHeight * .3) flop(); else perform(); }, 900), {once: true});
    calm.addEventListener('change', () => { if (calm.matches) still(); else flop(); });
    addEventListener('resize', () => { measure(); if (heroPal.classList.contains('is-lying')) stand({...spot(), r: LIE, k: BIG, f: 10}); });
    /* The dive needs the big picture: fetched a moment after the page. */
    addEventListener('load', () => setTimeout(() => { $('img', actor).sizes = '960px'; }, 1900), {once: true});
  }

  /* ── 2. The white stage ───────────────────────────────────────────────── */
  const pal = $('.pal', stage), turned = $('.pals-turned', stage), worn = $('.pal-worn', stage), said = $('.pals-card');
  near.observe(stage); eye.observe(stage);
  if (asleep) near.observe(asleep);
  const LEVEL = ['Open from the start', 'Rare. Unlock it with goals', 'Legendary. Unlock it with goals', 'Super rare. Unlock it with goals'];
  function card(key) {
    const p = all.get(key), dark = p.secret && !peek;
    $('.pals-name', said).textContent = dark ? 'Who is this?' : p.secret || p.name; $('.pals-line', said).textContent = dark ? 'A hint: ' + p.line[0].toLowerCase() + p.line.slice(1) : p.line;
    const l = $('.pals-level', said); l.textContent = LEVEL[p.tier]; l.dataset.tier = p.tier;
    dressAgain();
  }
  grid.addEventListener('click', e => { const b = e.target.closest('button[data-pal]'); if (b) { back(); show(b.dataset.pal); } });
  const tabs = $$('.pals-tabs button');
  for (const t of tabs) t.addEventListener('click', () => {
    for (const o of tabs) o.setAttribute('aria-pressed', String(o === t));
    for (const p of all.values()) p.button.parentElement.hidden = t.dataset.show === 'goals' ? !p.tier : t.dataset.show === 'open' ? !!p.tier : false;
    grid.scrollLeft = 0;
  });

  /* Turning: 36 pictures of it, ten degrees apart, fetched only when somebody turns it. */
  let sheet = '', angle = 0, spin = 0;
  const frame = () => {
    const i = ((Math.round(angle / 10) % 36) + 36) % 36;
    turned.style.backgroundPosition = `${(i % 6) * 20}% ${Math.floor(i / 6) * 20}%`;
    stage.classList.toggle('is-turned', !!sheet && i !== 0);
  };
  function back() { cancelAnimationFrame(spin); spin = 0; angle = 0; sheet = ''; turned.style.backgroundImage = ''; stage.classList.remove('is-turned'); }
  const open = async () => {
    const key = onStage;
    if (key === 'orb' || secret(key)) return false;
    if (sheet !== key) { const i = new Image(); i.src = `${P}${key}-t.webp`; await i.decode().catch(() => {}); if (onStage !== key) return false; turned.style.backgroundImage = `url("${i.src}")`; sheet = key; }
    return true;
  };
  const glide = (to, ms, done) => {
    cancelAnimationFrame(spin);
    const from = angle, start = performance.now();
    const step = t => {
      const u = clamp((t - start) / ms, 0, 1);
      angle = from + (to - from) * (u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2);
      frame();
      if (u < 1) spin = requestAnimationFrame(step); else done && done();
    };
    spin = requestAnimationFrame(step);
  };
  const spinRound = async () => {
    if (!await open()) { hop(); return; }
    if (calm.matches) { angle = (angle + 90) % 360; frame(); if (!angle) back(); return; }
    glide(angle + 360, 1700, back);
  };
  const hop = () => { if (calm.matches) return; stage.classList.remove('is-hop'); void stage.offsetWidth; stage.classList.add('is-hop'); flash(stage, 'is-happy', 1100); setTimeout(() => stage.classList.remove('is-hop'), 760); };

  /* Powering up: hold it, and let go. */
  let full = 0;
  const charge = () => { if (calm.matches) { light(); return; } stage.classList.add('is-charging'); full = setTimeout(burst, 1150); };
  const burst = () => {
    clearTimeout(full); full = 0;
    stage.classList.remove('is-charging', 'is-burst'); void stage.offsetWidth; stage.classList.add('is-burst'); flash(stage, 'is-happy', 1500);
    setTimeout(() => stage.classList.remove('is-burst'), 1500);
    light();
  };
  /* One of the eleven, lit for a moment: you see who it is, and it goes dark again. */
  let dims = 0;
  const light = () => {
    const key = onStage;
    if (!secret(key)) return;
    clearTimeout(dims); peek = true; put(stage, key); card(key);
    dims = setTimeout(() => { if (onStage !== key) return; peek = false; put(stage, key); card(key); }, 1900);
  };
  const letGo = () => { if (full) { clearTimeout(full); full = 0; stage.classList.remove('is-charging'); return true; } return false; };

  let down = null;
  stage.addEventListener('pointerdown', e => {
    if (e.button || !e.target.closest('.pals-touch')) return;
    down = {x: e.clientX, y: e.clientY, id: e.pointerId, from: angle, turning: false, t: performance.now(), hold: setTimeout(() => { if (down && !down.turning) charge(); }, 260)};
    open();
  });
  addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id) return;
    const dx = e.clientX - down.x;
    if (!down.turning && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - down.y)) { down.turning = true; clearTimeout(down.hold); letGo(); cancelAnimationFrame(spin); stage.classList.add('is-dragged'); }
    if (down.turning && sheet) { angle = down.from + dx * 360 / Math.max(280, stage.offsetWidth * .9); frame(); }
  }, {passive: true});
  const up = e => {
    if (!down || e.pointerId !== down.id) return;
    const d = down; down = null;
    clearTimeout(d.hold); stage.classList.remove('is-dragged');
    if (d.turning) { if (sheet) { const home = Math.round(angle / 360) * 360; if (calm.matches) back(); else glide(home, 260 + Math.abs(angle - home) * 4, back); } }
    else if (letGo()) hop();
    else if (e.type === 'pointerup' && performance.now() - d.t < 400) hop();
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  stage.addEventListener('contextmenu', e => { if (e.target.closest('.pals-touch')) e.preventDefault(); });

  /* Dressing up: the app's own things, in the places the app gives them (shares of the
     picture: left, top, width, height), for a plain body and for armour. */
  const BODY = {
    skateboard: [20.61, 70, 58.79, 17.88], scarf: [30, 50.3, 40.3, 25.15], bowtie: [33.94, 53.94, 32.12, 21.52], beanie: [34.54, 2.12, 35.15, 31.21], partyhat: [36.06, .61, 33.03, 27.88],
    headphones: [26.36, 13.33, 47.27, 21.82], cowboy: [22.12, 8.48, 55.76, 23.94], balloon: [12.73, 25.45, 46.36, 49.39], umbrella: [58.48, 6.67, 33.94, 61.82], guitar: [27.88, 49.39, 57.27, 27.58],
  };
  const PLACES = {
    apex_ember: {scarf: ['scarf-g6', 27.27, 48.18, 45.45, 28.18], beanie: ['beanie-g6', 34.54, 2.12, 35.15, 31.51], partyhat: ['partyhat-g6', 36.06, 0.61, 33.03, 27.88], headphones: ['headphones-g6', 26.36, 13.33, 47.27, 22.73], cowboy: ['cowboy-g6', 22.12, 8.48, 55.76, 23.94]},
    apex_galaxy: {scarf: ['scarf-g6', 27.27, 48.18, 45.45, 28.18], beanie: ['beanie-g6', 34.54, 2.12, 35.15, 31.51], partyhat: ['partyhat-g6', 36.06, 0.61, 33.03, 27.88], headphones: ['headphones-g6', 26.36, 13.33, 47.27, 22.73], cowboy: ['cowboy-g6', 22.12, 8.48, 55.76, 23.94]},
    apex_solar: {scarf: ['scarf-g7', 25.45, 48.18, 47.88, 28.18], beanie: ['beanie-g7', 34.54, 2.12, 35.15, 31.51], partyhat: ['partyhat-g7', 36.06, 0.61, 33.03, 27.88], headphones: ['headphones-g7', 26.36, 13.33, 47.27, 22.73], cowboy: ['cowboy-g7', 22.12, 8.48, 55.76, 23.94]},
  };
  const SLOT = {beanie: 'head', partyhat: 'head', cowboy: 'head', headphones: 'head', scarf: 'neck', bowtie: 'neck', balloon: 'hold', umbrella: 'hand', guitar: 'both', skateboard: 'feet'};
  const ORDER = ['feet', 'neck', 'head', 'hold', 'hand', 'both'], clash = (a, b) => a === b || a === 'both' && (b === 'hold' || b === 'hand') || b === 'both' && (a === 'hold' || a === 'hand');
  const things = new Set(), chips = $$('.pals-things button');
  const fits = (key, thing) => { if (key === 'orb' || secret(key)) return null; const own = PLACES[key]; if (own) return own[thing] || null; return [thing, ...BODY[thing]]; };
  function dressAgain() {
    for (const c of chips) { const ok = !!fits(onStage, c.dataset.thing); c.disabled = !ok; c.setAttribute('aria-pressed', String(ok && things.has(c.dataset.thing))); }
    worn.replaceChildren(...[...things].filter(t => fits(onStage, t)).sort((a, b) => ORDER.indexOf(SLOT[a]) - ORDER.indexOf(SLOT[b])).map(t => {
      const [file, l, tp, w, h] = fits(onStage, t), i = new Image();
      i.src = `${P}wear/${file}.webp`; i.alt = ''; i.draggable = false; i.dataset.thing = t;
      i.style.cssText = `left:${l}%;top:${tp}%;width:${w}%;height:${h}%`;
      return i;
    }));
  }
  for (const c of chips) c.addEventListener('click', () => {
    const t = c.dataset.thing;
    if (things.has(t)) things.delete(t);
    else { for (const o of [...things]) if (clash(SLOT[o], SLOT[t])) things.delete(o); things.add(t); }
    back(); dressAgain();
    const n = $(`[data-thing="${t}"]`, worn); if (n && !calm.matches) n.classList.add('is-on');
  });

  $$('.pals-do button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.do === 'turn') spinRound();
    else if (b.dataset.do === 'power') { if (!full) { charge(); } }
    else { const others = [...all.keys()].filter(k => k !== onStage && k !== 'orb'); back(); show(others[Math.floor(Math.random() * others.length)]); const b = all.get(onStage).button; grid.scrollTo({left: b.offsetLeft - grid.offsetLeft - grid.clientWidth / 2 + b.offsetWidth / 2, behavior: calm.matches ? 'instant' : 'smooth'}); }
  }));

  for (const [k, p] of all) p.button.setAttribute('aria-pressed', String(k === now));
  card(onStage);
  document.documentElement.classList.add('has-pals');
})();
