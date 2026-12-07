/* ONE LAYOUT READ A FRAME (founder, 7 Dec 2026: "update the scrolling it's lagging
   and bugging"). Measured before this file: each scroll-driven script read the layout
   in its own animation frame (or scroll event) right after another script had written
   styles, so the browser worked out the page's styles three or four times a frame.
   mascot.js's scroll glance alone took 0.6 s of a 7 s scroll at phone size.
   Scripts now hand their frame work over in two halves: pharmaFrame(read, write).
   In one animation frame every read runs first, then every write. A function handed
   over twice in a frame runs once. Loaded first, so the other scripts find it.
   (Deferred, so the page is all there when it runs.) */
(() => {
  let raf = 0;
  const reads = new Set(), writes = new Set();
  const each = list => {
    for (const fn of list) {
      try { fn(); } catch (error) { setTimeout(() => { throw error; }); }
    }
  };
  const run = () => {
    raf = 0;
    const r = [...reads], w = [...writes];
    reads.clear();
    writes.clear();
    each(r);
    each(w);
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
    for (const part of document.querySelectorAll('main > :not(.hero)')) far.observe(part);
  }
})();
