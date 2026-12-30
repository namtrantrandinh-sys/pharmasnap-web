/* HEALTH SYNC AND SLEEP (founder, 28 Dec 2026: "emphasize on health sync and tracking,
   Sleeping tracked etc. with health devices"). Tap a device and its readings run to the
   phone; tap a night and see how long it was. Every number is made up and the page says
   so. The devices are our own drawings, of no maker's product.
   Reduce Motion: the choices work, nothing travels and nothing changes by itself.
   Without this file the watch is chosen and last night is open.
   What an answer uses (29 Dec 2026): pick a way to ask, and what it can use lights up and
   runs to your companion. NO CLAIMS LIVE HERE: the words are in the page. */
(() => {
  const sec = document.getElementById('health');
  if (!sec) return;
  const $ = (s, el = sec) => el.querySelector(s), $$ = (s, el = sec) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ── What an answer uses ──────────────────────────────────────────────── */
  {
    const mix = document.querySelector('.mix'), $ = s => mix.querySelector(s), $$ = s => [...mix.querySelectorAll(s)], ways = $$('.mix-ways button'), parts = $$('.mix-in li'), ask = $('.mix-ask'), q = $('.mix-q'), says = $('.mix-says'), friend = $('.mix-pal'), lines = $$('.mix-wires path');
    const dots = parts.map((_, i) => { const d = document.createElement('i'); d.className = 'mix-dot'; d.setAttribute('aria-hidden', 'true'); d.style.setProperty('--i', i % 3); mix.append(d); return d; });
    const wire = () => {
      const o = mix.getBoundingClientRect(), m = friend.getBoundingClientRect(), to = [m.left + m.width / 2 - o.left, m.top + m.height * .5 - o.top];
      $('.mix-wires').setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
      parts.forEach((p, i) => {
        const r = p.getBoundingClientRect(), left = r.left + r.width / 2 < m.left + m.width / 2, a = [(left ? r.right : r.left) - o.left, r.top + r.height / 2 - o.top], b = [to[0] + (left ? -1 : 1) * m.width * .17, to[1] + (i % 3 - 1) * m.height * .1], x = (a[0] + b[0]) / 2;
        const d = `M${a.map(Math.round)} C${Math.round(x)} ${Math.round(a[1])} ${Math.round(x)} ${Math.round(b[1])} ${b.map(Math.round)}`;
        lines[i].setAttribute('d', d); dots[i].style.offsetPath = `path("${d}")`;
      });
    };
    const pick = w => {
      const uses = w.dataset.uses.split(' ');
      for (const o of ways) o.setAttribute('aria-pressed', String(o === w));
      parts.forEach((p, i) => { const on = uses.includes(p.dataset.part); p.classList.toggle('is-on', on); p.style.setProperty('--i', i % 3); lines[i].classList.toggle('is-on', on); dots[i].classList.toggle('is-on', on); });
      q.textContent = w.dataset.ask; says.textContent = w.dataset.says;
      wire();
      if (calm.matches) return;
      mix.classList.remove('is-sending'); ask.classList.remove('is-new'); void mix.offsetWidth; mix.classList.add('is-sending'); ask.classList.add('is-new');
      setTimeout(() => { friend.classList.add('is-happy', 'is-hop'); setTimeout(() => friend.classList.remove('is-hop'), 760); setTimeout(() => friend.classList.remove('is-happy'), 1100); }, 1050);
    };
    let own = false, next = 0, begun = false, seen = false;
    const stop = () => { own = true; clearTimeout(next); };
    document.addEventListener('pharmasnap:hold', e => { if (e.detail) stop(); });
    for (const w of ways) w.addEventListener('click', () => { stop(); pick(w); });
    const picked = () => ways.find(w => w.getAttribute('aria-pressed') === 'true');
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (!seen || begun) return;
      begun = true; pick(ways[0]);
      if (calm.matches) return;
      /* The first time it is seen it shows all three, once round. */
      const order = [ways[1], ways[2], ways[0]], turn = () => { if (own || !order.length) return; if (seen && !document.hidden) pick(order.shift()); next = setTimeout(turn, 5200); };
      next = setTimeout(turn, 5200);
    }, {threshold: .4}).observe(mix);
    let later = 0;
    addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => { if (begun) wire(); mix.classList.remove('is-sending'); }, 160); });
  }

  /* ── The devices ──────────────────────────────────────────────────────── */
  const sync = $('.sync'), devices = $$('.sync-device'), tiles = $$('.sync-reads li'), says = $('.sync-says'), wires = $('.sync-wires'), bigs = $$('.sync-big img'), phone = $('.sync .calm-phone');
  let runs = 0;
  /* Numbers count up to what the page already says. */
  const count = b => {
    const whole = b.dataset.whole || (b.dataset.whole = b.textContent);
    clearInterval(b.run);
    if (calm.matches) { b.textContent = whole; return; }
    const start = performance.now();
    b.run = setInterval(() => {
      const u = Math.min(1, (performance.now() - start) / 620), k = 1 - (1 - u) ** 3;
      b.textContent = u < 1 ? whole.replace(/[\d,]*\.?\d+/g, n => { const d = (n.split('.')[1] || '').length, v = parseFloat(n.replace(/,/g, '')) * k; return n.includes(',') ? Math.round(v).toLocaleString('en-AU') : v.toFixed(d); }) : whole;
      if (u === 1) clearInterval(b.run);
    }, 32);
  };
  /* A curve from the device to the phone, and one from the phone to the readings. */
  const curve = (a, b) => { const up = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]); const m = up ? [[a[0], (a[1] + b[1]) / 2], [b[0], (a[1] + b[1]) / 2]] : [[(a[0] + b[0]) / 2, a[1]], [(a[0] + b[0]) / 2, b[1]]]; return `M${a} C${m[0]} ${m[1]} ${b}`; };
  const draw = d => {
    const o = sync.getBoundingClientRect(), r = el => { const q = el.getBoundingClientRect(); return {l: q.left - o.left, t: q.top - o.top, w: q.width, h: q.height}; };
    const shown = bigs.find(b => b.classList.contains('is-on') && b.offsetWidth), from = r(shown || $('img', d)), ph = r(phone), to = r($('.sync-reads')), side = to.t < ph.t + ph.h * .6 && to.l > ph.l;
    const wide = !shown && side && from.l + from.w < ph.l + 10;
    const a = wide ? [from.l + from.w * .92, from.t + from.h / 2] : [from.l + from.w / 2, from.t + from.h * .96], b = wide ? [ph.l + 6, ph.t + ph.h * .42] : [ph.l + ph.w / 2, ph.t + 8];
    const c = side ? [ph.l + ph.w - 6, ph.t + ph.h * .42] : [ph.l + ph.w / 2, ph.t + ph.h - 8], e = side ? [to.l - 2, to.t + to.h * .4] : [to.l + to.w / 2, to.t];
    const paths = [curve(a, b), curve(c, e)].map(p => p.replace(/\d+\.\d+/g, n => (+n).toFixed(1)));
    wires.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
    $$('path', wires).forEach((p, i) => p.setAttribute('d', paths[i]));
    $$('.sync-dot').forEach((dot, i) => { dot.style.offsetPath = `path("${paths[i < 5 ? 0 : 1]}")`; });
  };
  const choose = d => {
    const gives = d.dataset.gives.split(' '), n = ++runs;
    for (const o of devices) o.setAttribute('aria-pressed', String(o === d));
    sync.dataset.from = d.dataset.device;
    says.textContent = d.dataset.says;
    for (const b of bigs) b.classList.toggle('is-on', b.dataset.device === d.dataset.device);
    draw(d);
    sync.classList.remove('is-sending');
    if (!calm.matches) { void sync.offsetWidth; sync.classList.add('is-sending'); }
    let i = 0;
    for (const t of tiles) {
      const on = gives.includes(t.dataset.read);
      if (!on) { t.classList.remove('is-on'); $('small', t).hidden = true; continue; }
      setTimeout(() => {
        if (n !== runs) return;
        t.classList.remove('is-on'); void t.offsetWidth; t.classList.add('is-on');
        const from = $('small', t); from.hidden = false; from.textContent = 'from your ' + d.dataset.device;
        count($('b', t));
      }, calm.matches ? 0 : 420 + 70 * i++);
    }
  };
  let touched = false, round = 0;
  document.addEventListener('pharmasnap:hold', e => { if (e.detail) { touched = true; clearTimeout(round); } });
  for (const d of devices) d.addEventListener('click', () => { touched = true; clearTimeout(round); choose(d); });
  const chosen = () => devices.find(d => d.getAttribute('aria-pressed') === 'true') || devices[0];
  if ('IntersectionObserver' in window) {
    /* The first time it is seen, each device shows what it brings, once round. */
    let begun = false;
    new IntersectionObserver((list, me) => {
      const on = list.some(e => e.isIntersecting);
      sync.classList.toggle('is-seen', on);
      if (!on || begun) return;
      begun = true;
      choose(devices[0]);
      if (calm.matches) return;
      const order = [...devices.slice(1), devices[0]];
      const next = () => { if (touched || !order.length) return; if (sync.classList.contains('is-seen') && !document.hidden) choose(order.shift()); round = setTimeout(next, 4200); };
      round = setTimeout(next, 4600);
    }, {threshold: .35}).observe(sync);
  }
  let resized = 0;
  addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => { draw(chosen()); sync.classList.remove('is-sending'); }, 160); });

  /* ── The nights ───────────────────────────────────────────────────────── */
  const night = $('.night'), nights = $$('.night-bars button'), long = $('.night-long'), when = $('.night-when');
  const open = b => {
    for (const o of nights) o.setAttribute('aria-pressed', String(o === b));
    long.dataset.whole = b.dataset.long; long.textContent = b.dataset.long; count(long);
    when.textContent = b.dataset.when;
    night.style.setProperty('--night', nights.indexOf(b) / (nights.length - 1));
  };
  for (const b of nights) b.addEventListener('click', () => open(b));
  /* A finger or a pointer along the bars goes through the week. */
  const bars = $('.night-bars');
  let sliding = false;
  const under = e => { const t = document.elementFromPoint(e.clientX, bars.getBoundingClientRect().top + bars.offsetHeight / 2), b = t && t.closest('.night-bars button'); if (b && b.getAttribute('aria-pressed') !== 'true') open(b); };
  bars.addEventListener('pointerdown', e => { sliding = !e.button; });
  addEventListener('pointermove', e => { if (sliding) under(e); }, {passive: true});
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { sliding = false; });
})();
