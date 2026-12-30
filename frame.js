/* ONE LAYOUT READ A FRAME (founder, 7 Dec 2026: "update the scrolling it's lagging
   and bugging"). Measured before this file: each scroll-driven script read the layout
   in its own animation frame (or scroll event) right after another script had written
   styles, so the browser worked out the page's styles three or four times a frame.
   mascot.js's scroll glance alone took 0.6 s of a 7 s scroll at phone size.
   Scripts now hand their frame work over in two halves: pharmaFrame(read, write).
   In one animation frame every read runs first, then every write. A function handed
   over twice in a frame runs once, and is told the time of the frame: the opening's sky,
   its scroll and its companions all move by this one clock (30 Dec 2026). Loaded first, so the other scripts find it.
   (Deferred, so the page is all there when it runs.) */
(() => {
  let raf = 0;
  const reads = new Set(), writes = new Set();
  const each = (list, now) => {
    for (const fn of list) {
      try { fn(now); } catch (error) { setTimeout(() => { throw error; }); }
    }
  };
  const run = now => {
    raf = 0;
    const r = [...reads], w = [...writes];
    reads.clear();
    writes.clear();
    each(r, now);
    each(w, now);
  };
  window.pharmaFrame = (read, write) => {
    if (read) reads.add(read);
    if (write) writes.add(write);
    if (!raf) raf = requestAnimationFrame(run);
  };

  /* Rest what is far off screen. About 160 CSS animations (the illustrations' loops) ran
     wherever you were on the page, so the browser restyled them every frame even screens
     away. Each part of the page below the opening now holds its animations still while
     it is more than a screen away (.is-resting, _home.css), and lets them run again
     before it comes into view. The opening rests itself (.is-away, hero-app.js). */
  if ('IntersectionObserver' in window) {
    const far = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.classList.toggle('is-resting', !entry.isIntersecting);
    }, {rootMargin: '100% 0px'});
    const parts = [...document.querySelectorAll('main > :not(.hero)')];
    for (const part of parts) far.observe(part);

    /* And put away what is far off screen (founder, 30 Dec 2026: "improve scrolling for hero
       page at the start to make it smoother"). Measured: while you scrolled through the
       opening, two thirds of what the browser did in a frame was going over the rest of this
       long page again, screens away. A part that is far keeps its exact height and its place
       in the page, in Find and for screen readers; the browser only stops drawing it
       (content-visibility, .is-put-away in _home.css). Browsers without it ignore the class.
       The part right after the opening always stays ready, so nothing has to be drawn at the
       end of the way in. */
    const away = new Map();
    let ready = false;
    const bring = part => { part.classList.remove('is-put-away'); part.style.removeProperty('--tall'); };
    const put = part => { if (!ready || part.classList.contains('is-put-away')) return; part.style.setProperty('--tall', `${part.getBoundingClientRect().height}px`); part.classList.add('is-put-away'); };
    const store = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) { away.set(target, !isIntersecting); if (isIntersecting) bring(target); }
      for (const {target, isIntersecting} of entries) if (!isIntersecting) put(target);
    }, {rootMargin: '130% 0px'});
    for (const part of parts.slice(1)) store.observe(part);
    const begin = () => { ready = true; for (const [part, far] of away) if (far) put(part); };
    /* Heights are taken when the page has settled, and anew when its width changes. */
    let later = 0, wide = innerWidth;
    const settle = ms => { clearTimeout(later); later = setTimeout(begin, ms); };
    addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; ready = false; parts.forEach(bring); settle(500); });
    addEventListener('beforeprint', () => { ready = false; parts.forEach(bring); });
    addEventListener('afterprint', () => settle(300));
    const loaded = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => settle(700));
    if (document.readyState === 'complete') loaded(); else addEventListener('load', loaded, {once: true});
  }
})();
