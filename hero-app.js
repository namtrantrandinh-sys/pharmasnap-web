// The opening (founder, 4 Dec 2026).
// 1. (Until 7 Dec 2026 the phone's home screen, a tall drawing, scrolled on its own.
//    It is now the real Home screen, one screen tall; see the note below.)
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
//    (--h-clear) as the sky turns to the features' morning.
//    Into the orb (founder, 5 Dec 2026: "when it zooms in, it should zoom into the AI orb
//    mascot on the home screen"): as the phone rises its home screen glides back to the
//    top, where the orb sits under the greeting; the dive brings the orb to the middle
//    of the screen (--h-aim) and grows the phone around it until the sphere covers the
//    screen, the rest of the screen clearing to the sky around it; the orb closes its
//    eyes (--h-blink) and you pass through it. Phones and tablets whose
//    screen holds the words and a third of the phone get the same held opening, with
//    motion only: under Reduce Motion they keep the whole phone in view.
//    Reduce Motion: nothing moves by itself. Also marks the hero .is-away off screen,
//    which pauses its drifting sky.
// Site scroll fix (founder, 7 Dec 2026: "the website app needs to update to the update
//    app screen. update the scrolling it's lagging and bugging as well and when it scrolls
//    it's suppose to zoom into the orb orange mascot and the phone become transparent").
//    The phone now shows the real Home screen of build 105, one screen tall, so it no
//    longer scrolls on its own (job 1 is gone) and never catches a swipe meant for the
//    page. Each frame reads the opening's place once (frame.js, pharmaFrame) and writes
//    each value only to the layer that uses it, and only when it changed: written on the
//    whole opening, every value made the browser restyle everything inside it.
// Into the companion (founder, 28 Dec 2026: "changing the orange orb to a companion"): the
//    app's Home shows your companion where the orb was, so the dive flies into that one
//    instead (.hero-pal, pals.js), unless the orange orb is picked (.hero--orb) or the page
//    has no companions. It shuts its eyes, and you come out in the light of its own colour
//    (--h-flash) on the white where the companions stand.
(() => {
  const hero = document.querySelector('.hero--app');
  const screen = hero && hero.querySelector('.hero-screen');
  if (!screen || !('IntersectionObserver' in window)) return;
  const orange = screen.querySelector('.hero-orb'), pal = screen.querySelector('.hero-pal');
  let orb = pal || orange;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 1069px)');
  let staged = false, p = 0;
  const nextFrame = window.pharmaFrame || ((read, write) => requestAnimationFrame(() => { read(); write(); }));

  /* ── 2. The sky ───────────────────────────────────────────────────────── */
  const bar = document.querySelector('.bar');
  const media = hero.querySelector('.hero-media');
  const phone = hero.querySelector('.hero-phone');
  const stage = hero.querySelector('.hero-stage');
  const next = document.querySelector('#features .calm-track') || hero.nextElementSibling;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const smooth = t => t * t * (3 - 2 * t);
  let queued = false, last = -1, near = true, went = false, diveK = .88, box = null;
  // Each value goes only to the layer that uses it (custom properties are inherited, so
  // one written on the opening restyles everything inside it), and only when it changed.
  const clouds = hero.querySelector('.hero-clouds');
  const pastel = hero.querySelector('.hero-pastel');
  const veil = hero.querySelector('.hero-veil');
  const words = ['.hero-scene > .wrap', '.hero-scrim', '.hold-all--hero'].map(s => hero.querySelector(s)).filter(Boolean);
  const flash = hero.querySelector('.hero-flash');
  const written = new Map();
  const put = (els, name, value) => {
    const text = value.toFixed(4);
    if (written.get(name) === text) return;
    written.set(name, text);
    for (const el of els) if (el) el.style.setProperty(name, text);
  };

  // One screen holds the words with at least a third of the phone showing above its
  // bottom edge. Layout sizes only: the opening's own entrance moves are transforms.
  const fits = () => media.clientHeight >= phone.offsetHeight * .36;

  // The pastel morning's pictures load once the visitor starts down, or soon after the page.
  const going = () => { if (!went) { went = true; hero.classList.add('is-going'); } };

  // Where the phone goes: the middle of the screen, 80% of its height and never wider
  // than 92% of it. Layout positions only, so the scroll's own moves never feed back.
  function aim() {
    orb = pal && !hero.classList.contains('hero--orb') ? pal : orange;
    let y = 0;
    for (let el = phone; el && el !== stage; el = el.offsetParent) y += el.offsetTop;
    const h = phone.offsetHeight, H = stage.clientHeight;
    const s = Math.max(1, Math.min(H * .8 / h, innerWidth * .92 / phone.offsetWidth));
    // The phone grows around the orb's centre (oy, from the phone's top, with its screen at
    // the top), so the rise allows for that to bring the phone's centre to the middle; then
    // the dive moves the orb itself to the middle (d) and grows it until the sphere (60% of
    // the orb) covers the screen's diagonal (diveK, the d / (d - s) curve's end).
    // Exact, not rounded: at 30 times its size a third of a pixel here is 10 on screen.
    const px = (el, prop) => parseFloat(getComputedStyle(el)[prop]) || 0;
    const oy = orb ? px(phone, 'paddingTop') + px(orb, 'top') + px(orb, 'height') / 2 : h / 2;
    hero.style.setProperty('--rise-y', `${(H / 2 - (y + h / 2) - (s - 1) * (h / 2 - oy)).toFixed(1)}px`);
    hero.style.setProperty('--rise-s', s.toFixed(3));
    hero.style.setProperty('--orb-o', `${oy.toFixed(1)}px`);
    hero.style.setProperty('--orb-d', `${(s * (h / 2 - oy)).toFixed(1)}px`);
    // The companion's body is a third of its picture, the orb's sphere 60% of it.
    const sphere = (orb ? orb.offsetWidth * (orb === pal ? .36 : .6) : phone.offsetWidth) * s;
    diveK = 1 - 1 / Math.max(2, Math.hypot(innerWidth, H) * 1.1 / sphere);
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
    if (!staged && pal) pal.classList.remove('is-asleep');
    if (past) {
      const shift = next.getBoundingClientRect().top - before;
      if (Math.abs(shift) > 1) scrollBy({top: shift, behavior: 'instant'});
    }
    requestAnimationFrame(() => { root.style.overflowAnchor = ''; });
    last = -1;
    kick();
  }

  const read = () => { box = hero.getBoundingClientRect(); };
  function frame() {
    queued = false;
    const r = box;
    if (!r) return;
    if (staged) {
      const run = r.height - innerHeight;
      const q = run > 0 ? clamp(-r.top / run, 0, 1) : 0;
      if (q === last) return;
      last = p = q;
      put(words, '--h-out', smooth(seg(p, .02, .22)));
      // The arch: a picture of something at distance d seen from d - s is d / (d - s)
      // times larger, so it swells slowly, then fast as you reach it.
      put([clouds], '--h-arch', 1 / (1 - .62 * smooth(seg(p, .03, .36))));
      put([clouds], '--h-arch-gone', smooth(seg(p, .24, .36)));
      put([clouds], '--h-zoom', seg(p, 0, .7) ** 1.5);
      put([clouds], '--h-near', smooth(seg(p, .12, .32)));
      put([clouds], '--h-mid', smooth(seg(p, .32, .56)));
      put([clouds], '--h-far', smooth(seg(p, .44, .64)));
      put([pastel], '--h-dusk', smooth(seg(p, .36, .62)));
      put([pastel], '--h-come', seg(p, .36, 1));
      put([pastel], '--h-pin', smooth(seg(p, .42, .6)));
      put([veil], '--h-veil', smooth(seg(p, .74, .98)));
      // The phone: up to the middle (p .03 to .3); a beat; the orb comes to the middle (.37 to .5) as the dive starts
      // (.38 to .74), growing as d / (d - s) like the arch until the sphere covers the
      // screen; the screen clears to the sky around the orb (.46 to .58); the orb closes
      // its eyes (.6 to .64), they fade (.64 to .68) and you pass through it as the phone
      // fades (.69 to .74).
      put([phone], '--h-rise', smooth(seg(p, .03, .3)));
      put([phone], '--h-aim', smooth(seg(p, .37, .5)));
      put([phone], '--h-dive', 1 / (1 - diveK * smooth(seg(p, .38, .74))));
      put([phone], '--h-open', smooth(seg(p, .46, .58)));
      put([phone], '--h-blink', seg(p, .6, .68));
      put([phone], '--h-clear', smooth(seg(p, .69, .74)));
      if (flash) put([flash], '--h-flash', smooth(seg(p, .62, .72)) * (1 - smooth(seg(p, .75, .9))));
      if (pal) pal.classList.toggle('is-asleep', p > .6);
      if (hero.classList.contains('is-rising') !== p > .02) { hero.classList.toggle('is-rising', p > .02); document.dispatchEvent(new CustomEvent('pharmasnap:rise', {detail: p > .02})); }
      hero.classList.toggle('is-dived', p > .74);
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
      put([clouds], '--hp', q);
    }
  }
  function kick() {
    if (!queued && near && !reduce.matches) { queued = true; nextFrame(read, frame); }
  }

  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    hero.classList.toggle('is-away', !near);
    kick();
  }).observe(hero);
  addEventListener('scroll', kick, {passive: true});
  document.addEventListener('pharmasnap:pal', () => { if (staged) { aim(); last = -1; kick(); } });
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
