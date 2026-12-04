// The opening phone (founder, 4 Dec 2026: "the opening hero screen should show the
// app scrollable"). The home screen inside it scrolls gently on its own, a flick at
// a time like someone showing you around, and goes back to the top at the end.
// Hover, touch, wheel, keys or keyboard focus hand it to the visitor; the page
// carries on scrolling past either end of it. Reduce Motion: it never moves by
// itself. It rests while the phone is off screen, the tab is hidden or the film
// plays. Also marks the hero .is-away off screen, which pauses its drifting glow.
(() => {
  const hero = document.querySelector('.hero--app');
  const screen = hero && hero.querySelector('.hero-screen');
  if (!screen || !('IntersectionObserver' in window)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const STEP = .42;     // of the screen's height per flick
  const PAUSE = 2600;   // ms between flicks
  const FIRST = 2400;   // ms before the first one, after the opening settles
  const HANDS_OFF = 6000; // ms of rest after the visitor touches it
  let seen = false, held = false, restUntil = 0, timer = 0;

  const resting = () => reduce.matches || !seen || held || document.hidden ||
    document.documentElement.classList.contains('is-promo') || performance.now() < restUntil;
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
  new IntersectionObserver(([entry]) => { hero.classList.toggle('is-away', !entry.isIntersecting); }).observe(hero);

  const handOver = () => { restUntil = performance.now() + HANDS_OFF; };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) screen.addEventListener(type, handOver, {passive: true});
  screen.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') held = true; });
  screen.addEventListener('pointerleave', () => { if (held) { held = false; restUntil = performance.now() + 1500; } });
  screen.addEventListener('focus', () => { if (screen.matches(':focus-visible')) held = true; });
  screen.addEventListener('blur', () => { held = false; });
  later(FIRST);
})();
