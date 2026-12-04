/* THE ORB MASCOT (founder, 4 Dec 2026: "static on top right corner looking
   around and move with cursor", after the one on tenmin.ai). The orb stays in
   the top right corner. With a mouse, its eyes follow the pointer and it leans
   that way, and it smiles when the pointer comes close or rests on a download
   link. Left alone it looks around, blinks, and glances the way the page
   scrolls. On a touch screen it looks where you tap. Decorative only.
   Under Reduce Motion this file does nothing: the orb stays still. It rests
   while the film plays (promo.js) or the tab is hidden. */
(() => {
  const orb = document.querySelector('.mascot');
  if (!orb || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const now = () => performance.now();
  const QUIET = 2600;  // after this long without the pointer, it looks around on its own
  const SPOTS = [[0, 0], [-.85, .2], [-.55, .75], [.15, .85], [.75, .35], [-.95, -.25], [.3, -.6], [0, .45], [-.3, .3]];
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0, moved = -1e9, lastY = scrollY;
  let filmOpen = false, store = false, near = false, wander = 0, blink = 0, glance = 0;
  const awake = () => !filmOpen && !document.hidden;

  /* Eyes ease toward where it wants to look; the loop stops once they arrive. */
  const tick = t => {
    raf = 0;
    const k = 1 - Math.exp(-Math.min(64, t - (last || t)) / 110);
    last = t;
    x += (tx - x) * k;
    y += (ty - y) * k;
    orb.style.setProperty('--mx', x.toFixed(3));
    orb.style.setProperty('--my', y.toFixed(3));
    orb.style.setProperty('--ax', Math.abs(x).toFixed(3));
    if (Math.abs(tx - x) + Math.abs(ty - y) > .002) run();
    else last = 0;
  };
  const run = () => { if (!raf && awake()) raf = requestAnimationFrame(tick); };
  const look = (nx, ny) => { tx = clamp(nx, -1, 1); ty = clamp(ny, -1, 1); run(); };
  const happy = () => orb.classList.toggle('is-happy', near || store);
  /* Look toward a point on screen: the farther away, the further it turns. */
  const toward = (px, py) => {
    const r = orb.getBoundingClientRect();
    const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
    const reach = 1 - Math.exp(-d / 240);
    look(dx / d * reach, dy / d * reach);
    return d;
  };

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !awake()) return;
    moved = now();
    near = toward(e.clientX, e.clientY) < orb.offsetWidth * .8;
    happy();
  }, {passive: true});
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !awake()) return;
    moved = now();
    toward(e.clientX, e.clientY);
  }, {passive: true});
  // The pointer left the window: eyes back to the page.
  document.addEventListener('mouseout', e => {
    if (e.relatedTarget) return;
    moved = -1e9; near = false; happy(); look(0, .2);
  });
  // A download link under the pointer makes it smile.
  const storeLink = t => !!(t && t.closest && t.closest('a[href*="apps.apple.com"]'));
  document.addEventListener('pointerover', e => { store = storeLink(e.target); happy(); });

  /* Scrolling with the pointer still: a glance up or down, then back. */
  addEventListener('scroll', () => {
    const dy = scrollY - lastY;
    lastY = scrollY;
    if (!awake() || now() - moved < QUIET || Math.abs(dy) < 2) return;
    look(tx * .4, dy > 0 ? .85 : -.75);
    clearTimeout(glance);
    glance = setTimeout(() => look(0, .15), 750);
  }, {passive: true});

  const lookAround = () => {
    clearTimeout(wander);
    if (!awake()) return;
    const quiet = now() - moved;
    if (quiet >= QUIET) {
      const [nx, ny] = SPOTS[Math.floor(Math.random() * SPOTS.length)];
      near = false; happy();
      look(nx, ny);
    }
    wander = setTimeout(lookAround, quiet >= QUIET ? 1500 + Math.random() * 2600 : QUIET - quiet + 60);
  };
  const shut = ms => {
    orb.classList.add('is-blink');
    setTimeout(() => orb.classList.remove('is-blink'), ms);
  };
  const blinkSoon = () => {
    clearTimeout(blink);
    if (!awake()) return;
    blink = setTimeout(() => {
      shut(130);
      if (Math.random() < .22) setTimeout(() => awake() && shut(110), 290);  // now and then, twice
      blinkSoon();
    }, 2200 + Math.random() * 4200);
  };

  const sync = () => {
    if (awake()) { lookAround(); blinkSoon(); run(); return; }
    cancelAnimationFrame(raf); raf = 0; last = 0;
    clearTimeout(wander); clearTimeout(blink); clearTimeout(glance);
    orb.classList.remove('is-blink');
  };
  document.addEventListener('pharmasnap:promo', e => { filmOpen = !!(e.detail && e.detail.open); sync(); });
  document.addEventListener('visibilitychange', sync);
  sync();
})();
