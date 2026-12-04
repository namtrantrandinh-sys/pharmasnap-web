// The opening (founder, 4 Dec 2026). Two jobs.
// 1. The phone ("the opening hero screen should show the app scrollable"): the home
//    screen inside it scrolls gently on its own, a flick at a time like someone
//    showing you around, and goes back to the top at the end. Hover, touch, wheel,
//    keys or keyboard focus hand it to the visitor; the page carries on scrolling
//    past either end of it. It rests while the phone is off screen, the tab is
//    hidden, the film plays or the opening is scrolling away.
// 2. The arch and the sky ("Do the entry to heavenly arches and calming with the
//    phone and minialistic titles at the front", and the scroll that "stays as one
//    full screen"). On a desktop whose screen holds the words and enough of the phone,
//    the opening is one full screen (.is-screen). With motion the section then becomes
//    a screen plus a stretch of scrolling with its stage held in place (.is-stage), and
//    this writes how far you are as --h-* custom properties: the words step back, you
//    fly through the arch and the clouds, the sky clears to the features' pastel
//    morning and melts into their lavender (_hero-app.css). Anywhere else it writes
//    --hp, the opening scrolled away, so the arch and the clouds come a little closer.
// 3. The dive (founder, 4 Dec 2026: "the scrolling hero page should bring the phone up
//    and centre it like the reference zooming into it unto it transparent goes into the
//    next phase of the website"). While the stage holds, the phone rises to the middle
//    of the screen and grows to most of its height (--h-rise, towards --rise-y and
//    --rise-s, measured here), holds for a beat, then you dive into it (--h-dive): its
//    screen clears to the sky behind it (--h-open) and the frame flies past you
//    (--h-clear) as the sky turns to the features' morning. Phones and tablets whose
//    screen holds the words and a third of the phone get the same held opening, with
//    motion only: under Reduce Motion they keep the whole phone in view.
//    Reduce Motion: nothing moves by itself. Also marks the hero .is-away off screen,
//    which pauses its drifting sky.
(() => {
  const hero = document.querySelector('.hero--app');
  const screen = hero && hero.querySelector('.hero-screen');
  if (!screen || !('IntersectionObserver' in window)) return;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 1069px)');
  let staged = false, p = 0;

  /* ── 1. The phone ─────────────────────────────────────────────────────── */
  const STEP = .42;     // of the screen's height per flick
  const PAUSE = 2600;   // ms between flicks
  const FIRST = 2400;   // ms before the first one, after the opening settles
  const HANDS_OFF = 6000; // ms of rest after the visitor touches it
  let seen = false, held = false, restUntil = 0, timer = 0;

  const resting = () => reduce.matches || !seen || held || document.hidden ||
    root.classList.contains('is-promo') || (staged && p > .04) || performance.now() < restUntil;
  const later = ms => { clearTimeout(timer); timer = setTimeout(step, ms); };

  function step() {
    if (resting()) return later(900);
    const max = screen.scrollHeight - screen.clientHeight;
    if (max < 8) return later(PAUSE);
    const at = screen.scrollTop;
    const top = at >= max - 4 ? 0 : Math.min(max, Math.round(at + screen.clientHeight * STEP));
    screen.scrollTo({top, behavior: 'smooth'});
    later(top === 0 ? PAUSE + 1600 : top >= max ? PAUSE + 1800 : PAUSE);
  }

  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }, {threshold: .3}).observe(screen);

  const handOver = () => { restUntil = performance.now() + HANDS_OFF; };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) screen.addEventListener(type, handOver, {passive: true});
  screen.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') held = true; });
  screen.addEventListener('pointerleave', () => { if (held) { held = false; restUntil = performance.now() + 1500; } });
  screen.addEventListener('focus', () => { if (screen.matches(':focus-visible')) held = true; });
  screen.addEventListener('blur', () => { held = false; });
  later(FIRST);

  /* ── 2. The sky ───────────────────────────────────────────────────────── */
  const bar = document.querySelector('.bar');
  const media = hero.querySelector('.hero-media');
  const phone = hero.querySelector('.hero-phone');
  const stage = hero.querySelector('.hero-stage');
  const next = document.querySelector('#features .calm-track') || hero.nextElementSibling;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const smooth = t => t * t * (3 - 2 * t);
  let raf = 0, last = -1, near = true, went = false;

  // One screen holds the words with at least a third of the phone showing above its
  // bottom edge. Layout sizes only: the opening's own entrance moves are transforms.
  const fits = () => media.clientHeight >= phone.offsetHeight * .36;

  // The pastel morning's pictures load once the visitor starts down, or soon after the page.
  const going = () => { if (!went) { went = true; hero.classList.add('is-going'); } };

  // Where the phone goes: the middle of the screen, 80% of its height and never wider
  // than 92% of it. Layout positions only, so the scroll's own moves never feed back.
  function aim() {
    let y = 0;
    for (let el = phone; el && el !== stage; el = el.offsetParent) y += el.offsetTop;
    const h = phone.offsetHeight, H = stage.clientHeight;
    const s = Math.max(1, Math.min(H * .8 / h, innerWidth * .92 / phone.offsetWidth));
    hero.style.setProperty('--rise-y', `${Math.round(H / 2 - (y + h / 2))}px`);
    hero.style.setProperty('--rise-s', s.toFixed(3));
  }

  function setStage() {
    if (bar && bar.offsetHeight) root.style.setProperty('--bar-h', `${bar.offsetHeight}px`);
    // Keep whatever is on screen in place if the opening changes height above it.
    const past = hero.getBoundingClientRect().bottom <= 0 && next;
    const before = past ? next.getBoundingClientRect().top : 0;
    root.style.overflowAnchor = 'none';
    // A desktop holds one screen with or without motion; a phone or tablet only with
    // it, so under Reduce Motion the whole phone stays in view there.
    const one = wide.matches || !reduce.matches;
    hero.classList.toggle('is-screen', one);
    if (one && !fits()) hero.classList.remove('is-screen');
    hero.classList.toggle('is-stage', hero.classList.contains('is-screen') && !reduce.matches);
    staged = hero.classList.contains('is-stage');
    root.classList.toggle('hero-staged', staged);
    if (staged) aim();
    else hero.classList.remove('is-faded', 'is-through', 'is-dusk', 'is-dawn', 'is-veiled', 'is-rising', 'is-dived');
    if (past) {
      const shift = next.getBoundingClientRect().top - before;
      if (Math.abs(shift) > 1) scrollBy({top: shift, behavior: 'instant'});
    }
    requestAnimationFrame(() => { root.style.overflowAnchor = ''; });
    last = -1;
    kick();
  }

  function frame() {
    raf = 0;
    const r = hero.getBoundingClientRect();
    const s = hero.style;
    if (staged) {
      const run = r.height - innerHeight;
      const q = run > 0 ? clamp(-r.top / run, 0, 1) : 0;
      if (q === last) return;
      last = p = q;
      s.setProperty('--h-out', smooth(seg(p, .02, .22)).toFixed(4));
      // The arch: a picture of something at distance d seen from d - s is d / (d - s)
      // times larger, so it swells slowly, then fast as you reach it.
      s.setProperty('--h-arch', (1 / (1 - .62 * smooth(seg(p, .03, .36)))).toFixed(4));
      s.setProperty('--h-arch-gone', smooth(seg(p, .24, .36)).toFixed(4));
      s.setProperty('--h-zoom', (seg(p, 0, .7) ** 1.5).toFixed(4));
      s.setProperty('--h-near', smooth(seg(p, .12, .32)).toFixed(4));
      s.setProperty('--h-mid', smooth(seg(p, .32, .56)).toFixed(4));
      s.setProperty('--h-far', smooth(seg(p, .44, .64)).toFixed(4));
      s.setProperty('--h-dusk', smooth(seg(p, .36, .62)).toFixed(4));
      s.setProperty('--h-come', seg(p, .36, 1).toFixed(4));
      s.setProperty('--h-pin', smooth(seg(p, .42, .6)).toFixed(4));
      s.setProperty('--h-veil', smooth(seg(p, .74, .98)).toFixed(4));
      // The phone: up to the middle (p .03 to .3), a beat, then the dive (.4 to .84),
      // growing as d / (d - s) like the arch; its screen clears (.5 to .64), and the
      // frame, by then reaching the edges of the screen, fades (.63 to .78).
      s.setProperty('--h-rise', smooth(seg(p, .03, .3)).toFixed(4));
      s.setProperty('--h-dive', (1 / (1 - .88 * smooth(seg(p, .4, .84)))).toFixed(4));
      s.setProperty('--h-open', smooth(seg(p, .5, .64)).toFixed(4));
      s.setProperty('--h-clear', smooth(seg(p, .63, .78)).toFixed(4));
      hero.classList.toggle('is-rising', p > .02);
      hero.classList.toggle('is-dived', p > .83);
      hero.classList.toggle('is-faded', p > .2);
      hero.classList.toggle('is-through', p > .365);
      hero.classList.toggle('is-dusk', p > .355);
      hero.classList.toggle('is-dawn', p > .645);
      hero.classList.toggle('is-veiled', p > .735);
      if (p > 0) going();
    } else {
      const q = clamp(-r.top / Math.max(1, r.height), 0, 1);
      if (q === last) return;
      last = q;
      p = 0;
      s.setProperty('--hp', q.toFixed(4));
    }
  }
  function kick() {
    if (!raf && near && !reduce.matches) raf = requestAnimationFrame(frame);
  }

  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    hero.classList.toggle('is-away', !near);
    kick();
  }).observe(hero);
  addEventListener('scroll', kick, {passive: true});
  let resized = 0;
  addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(setStage, 150); });
  for (const query of [reduce, wide]) {
    if (query.addEventListener) query.addEventListener('change', setStage); else query.addListener(setStage);
  }
  if (document.fonts) document.fonts.ready.then(setStage);
  addEventListener('load', () => setTimeout(going, 1800), {once: true});

  // Tabbing into the words or the phone while they are stepped back brings the
  // opening back to the top, so the focused link is in plain view. Only for the
  // Tab key: focus handed back by the film (promo.js) must not move the page.
  let tabbed = -1e4;
  addEventListener('keydown', event => { if (event.key === 'Tab') tabbed = performance.now(); }, true);
  hero.addEventListener('focusin', event => {
    if (!staged || p < .02 || performance.now() - tabbed > 500 || !event.target.closest('.hero-copy, .hero-app')) return;
    requestAnimationFrame(() => scrollTo({top: scrollY + hero.getBoundingClientRect().top, behavior: 'instant'}));
  });

  setStage();
})();
