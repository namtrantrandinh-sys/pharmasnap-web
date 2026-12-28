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
//    next phase of the website"; 5 Dec 2026: "it should zoom into the AI orb mascot on the
//    home screen"). While the stage holds, the phone comes up to the middle of the screen
//    and grows around the one on its Home screen until that one covers yours; the rest of
//    the phone's screen clears to the sky behind (--h-open), it shuts its eyes (--h-blink)
//    and you pass through (--h-clear). Phones and tablets whose screen holds the words and
//    a third of the phone get the same held opening, with motion only: under Reduce Motion
//    they keep the whole phone in view and nothing moves by itself. Also marks the hero
//    .is-away off screen, which pauses its drifting sky.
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
// One movement (founder, 29 Dec 2026: "smoothen the scrolling at the top hero page it is a
//    bit sluggish needs to be a smooth transition when moving in towards the phone"). It
//    used to rise, wait, and then dive. Now the phone's size follows one curve from the
//    first bit of scrolling to the last (--h-s), its place another (--h-y), and both follow
//    the scroll with a little give, so the steps of a mouse wheel become a glide. The sky
//    has no pictures left to unpack on the way.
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
  let queued = false, last = -1, near = true, box = null, then = 0;
  /* The way in, measured by aim(): how far the companion is from the middle of the screen
     (mid), how far the phone's own middle is below it (drop), how much it all grows, as a
     power of e (far), and how gently that begins (ease). */
  const way = {mid: 0, drop: 0, far: 3.6, ease: .08};
  const IN = .86, SEEN = .38;
  // Each value goes only to the layer that uses it (custom properties are inherited, so
  // one written on the opening restyles everything inside it), and only when it changed.
  const clouds = hero.querySelector('.hero-clouds');
  const pastel = hero.querySelector('.hero-pastel');
  const veil = hero.querySelector('.hero-veil');
  const words = hero.querySelectorAll('.hero-scene > .wrap, .hero-scrim, .hold-all--hero, .mate');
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

  // The way in. Layout positions only, so the scroll's own moves never feed back. Exact, not
  // rounded: at 50 times its size a third of a pixel here is 17 on screen.
  function aim() {
    orb = pal && !hero.classList.contains('hero--orb') ? pal : orange;
    let y = 0;
    for (let el = phone; el && el !== stage; el = el.offsetParent) y += el.offsetTop;
    const h = phone.offsetHeight, H = stage.clientHeight;
    const px = (el, prop) => parseFloat(getComputedStyle(el)[prop]) || 0;
    // The companion's middle, from the phone's top: the phone grows around it.
    const oy = orb ? px(phone, 'paddingTop') + px(orb, 'top') + px(orb, 'height') / 2 : h / 2;
    hero.style.setProperty('--orb-o', `${oy.toFixed(1)}px`);
    way.mid = H / 2 - (y + oy); way.drop = h / 2 - oy;
    // The companion's body is a third of its picture, the orb's sphere 60% of it; at the
    // end it covers the screen's diagonal.
    const sphere = orb ? orb.offsetWidth * (orb === pal ? .36 : .6) : phone.offsetWidth;
    way.far = Math.log(Math.max(2, Math.hypot(innerWidth, H) * 1.1 / sphere));
    // On the way (at SEEN) the whole phone stands in the middle, 80% of the screen's height
    // and never wider than 92% of it.
    const s = Math.max(1.02, Math.min(H * .8 / h, innerWidth * .92 / phone.offsetWidth));
    way.ease = clamp((Math.log(s) / way.far - SEEN ** 3) / (SEEN - SEEN ** 3), .02, .2);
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
      const run = r.height - innerHeight, now = performance.now();
      const q = run > 0 ? clamp(-r.top / run, 0, 1) : 0;
      // It follows the scroll with a little give, and is never far behind.
      const was = p;
      if (last < 0) p = q;
      else { p += (q - p) * (1 - Math.exp(-Math.min(64, now - (then || now - 16)) / 85)); p = clamp(p, q - .16, q + .16); if (Math.abs(q - p) < .0005) p = q; }
      then = p === q ? 0 : now;
      if (p !== q) kick();
      if (last >= 0 && p === was) return;
      last = p;
      const t = clamp(p / IN, 0, 1);
      put(words, '--h-out', smooth(seg(p, 0, .17)));
      // The arch: a picture of something at distance d seen from d - s is d / (d - s)
      // times larger, so it swells slowly, then fast as you reach it.
      put([clouds], '--h-arch', 1 / (1 - .62 * smooth(seg(p, 0, .4))));
      put([clouds], '--h-arch-gone', smooth(seg(p, .22, .4)));
      put([clouds], '--h-zoom', seg(p, 0, .74) ** 1.5);
      put([clouds], '--h-near', smooth(seg(p, .1, .34)));
      put([clouds], '--h-mid', smooth(seg(p, .3, .58)));
      put([clouds], '--h-far', smooth(seg(p, .44, .68)));
      put([pastel], '--h-dusk', smooth(seg(p, .36, .74)));
      put([veil], '--h-veil', smooth(seg(p, .85, .995)));
      // The phone: its size is one curve all the way; it comes up until its own middle is in
      // the middle of the screen, and on until the companion on it is.
      const size = Math.exp(way.far * (way.ease * t + (1 - way.ease) * t ** 3));
      put([phone], '--h-s', size);
      put([phone], '--h-y', smooth(seg(t, 0, .4)) * (way.mid - (1 - smooth(seg(t, .34, .76))) * size * way.drop));
      put([phone], '--h-open', smooth(seg(t, .56, .76)));
      put([phone], '--h-blink', seg(t, .8, .9));
      put([phone], '--h-clear', smooth(seg(t, .92, 1)));
      if (flash) put([flash], '--h-flash', smooth(seg(p, .72, .85)) * (1 - smooth(seg(p, .87, .97))));
      if (pal) pal.classList.toggle('is-asleep', t > .82);
      if (hero.classList.contains('is-rising') !== p > .02) { hero.classList.toggle('is-rising', p > .02); document.dispatchEvent(new CustomEvent('pharmasnap:rise', {detail: p > .02})); }
      hero.classList.toggle('is-dived', t >= 1);
      hero.classList.toggle('is-faded', p > .17);
      hero.classList.toggle('is-through', p > .4);
      hero.classList.toggle('is-dusk', p > .355);
      hero.classList.toggle('is-dawn', p > .74);
      hero.classList.toggle('is-veiled', p > .845);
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
