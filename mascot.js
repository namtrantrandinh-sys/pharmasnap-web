/* THE ORB MASCOT (founder, 4 Dec 2026: "static on top right corner looking
   around and move with cursor", after the one on tenmin.ai; then "make the
   mascot orange orb move according to how the phone is moving. Like how
   metamask does it on it's home page"; 28 Dec: "keep the orange orb top
   left with the movements towards the mouse"). The orb stays in the top left
   corner. With a mouse, its eyes follow the pointer and it leans that way,
   and it smiles when the pointer comes close or rests on a download link.
   On a phone or tablet it follows the device: tip it and the orb looks and
   leans the way it tips, then settles while you hold it still. It measures
   from how the phone has been held over the last few seconds, so whatever
   angle is comfortable is its resting one. iOS sends the phone's movement
   only once the visitor allows it, and a page may ask only from a tap: the
   first plain tap on the page (not a swipe, a link, a button or the film)
   asks, once. If the answer is no, the orb carries on as it was. Left alone
   it looks around, blinks, and glances the way the page scrolls; on a touch
   screen it also looks where you tap. Decorative only. Under Reduce Motion
   this file does nothing: the orb stays still and nothing asks. It rests
   while the film plays (promo.js) or the tab is hidden. */
(() => {
  const orb = document.querySelector('.mascot');
  if (!orb || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const now = () => performance.now();
  const QUIET = 2600;  // after this long without the pointer or the phone moving, it looks around on its own
  const SPOTS = [[0, 0], [-.85, .2], [-.55, .75], [.15, .85], [.75, .35], [-.95, -.25], [.3, -.6], [0, .45], [-.3, .3]];
  let x = 0, y = 0, tx = 0, ty = 0, sw = 0, tsw = 0, raf = 0, last = 0, moved = -1e9, mouse = -1e9, lastY = scrollY;
  let filmOpen = false, resting = false, store = false, near = false, wander = 0, blink = 0, glance = 0;
  const awake = () => !filmOpen && !resting && !document.hidden;

  /* Eyes ease toward where it wants to look; the loop stops once they arrive.
     --sway is how far the body leans into the look: further when the phone
     moves it (_mascot.css). */
  const tick = t => {
    raf = 0;
    const k = 1 - Math.exp(-Math.min(64, t - (last || t)) / 110);
    last = t;
    x += (tx - x) * k;
    y += (ty - y) * k;
    sw += (tsw - sw) * k * .5;
    orb.style.setProperty('--mx', x.toFixed(3));
    orb.style.setProperty('--my', y.toFixed(3));
    orb.style.setProperty('--ax', Math.abs(x).toFixed(3));
    orb.style.setProperty('--sway', sw.toFixed(3));
    if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(tsw - sw) > .002) run();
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
    moved = mouse = now();
    tsw = 0;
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
    moved = mouse = -1e9; near = false; happy(); look(0, .2);
  });
  // A download link under the pointer makes it smile.
  const storeLink = t => !!(t && t.closest && t.closest('a[href*="apps.apple.com"]'));
  document.addEventListener('pointerover', e => { store = storeLink(e.target); happy(); });

  /* The phone moving. Tip it right and the orb looks right; stand it up and
     it looks down, the way a ball rolls on a tilted tray. gamma tips the phone
     left and right, beta towards and away from you; held sideways the two
     swap. The resting angle follows how the phone is held, so it settles. */
  const SWING = 20;     // degrees of tip for a full look to one side
  const SETTLE = 2600;  // ms for the resting angle to catch up
  let rest = null, restAt = 0, tipped = -1e9, asking = null;
  const axes = (beta, gamma) => {
    const turn = screen.orientation ? screen.orientation.angle : (window.orientation || 0);
    return turn === 90 ? [beta, -gamma] : turn === 270 || turn === -90 ? [-beta, gamma] : turn === 180 ? [-gamma, -beta] : [gamma, beta];
  };
  addEventListener('deviceorientation', e => {
    if (e.beta == null || e.gamma == null) return;
    if (asking) asking();  // the movement already arrives: nothing to ask
    if (!awake()) { rest = null; return; }
    const t = now(), [h, v] = axes(e.beta, e.gamma);
    if (!rest || Math.abs(h - rest[0]) > 70 || Math.abs(v - rest[1]) > 70) { rest = [h, v]; restAt = t; return; }
    const k = 1 - Math.exp(-Math.min(250, t - restAt) / SETTLE);
    restAt = t;
    rest[0] += (h - rest[0]) * k;
    rest[1] += (v - rest[1]) * k;
    const dx = clamp((h - rest[0]) / SWING, -1, 1), dy = clamp((v - rest[1]) / SWING, -1, 1);
    if (Math.abs(dx) + Math.abs(dy) > .12) tipped = t;
    // A mouse in use keeps the orb's attention; held still, the orb is free to look around.
    if (t - mouse < QUIET || t - tipped > 900) { if (tsw) { tsw = 0; run(); } return; }
    moved = t;
    tsw = 1;
    look(dx, dy);
    document.dispatchEvent(new CustomEvent('pharmasnap:tilt', {detail: [dx, dy]}));  // the companions on the page look the same way (pals.js)
  }, {passive: true});

  /* iOS: ask from the first plain tap, once. A swipe, a link, a button or the
     film never asks. If that tap did not count (an error), the next plain tap
     may try again, three times at most; an answer, yes or no, is final. */
  const Orientation = window.DeviceOrientationEvent;
  if (Orientation && typeof Orientation.requestPermission === 'function') {
    const CONTROLS = 'a, button, input, select, textarea, label, summary, video, [role="button"], [data-promo-open]';
    let start = null, pending = false, tries = 0;
    const down = e => {
      const p = e.touches.length === 1 && e.touches[0];
      start = p ? [p.clientX, p.clientY, now()] : null;
    };
    const up = e => {
      const p = e.changedTouches[0], s = start;
      start = null;
      if (!s || !p || pending || filmOpen) return;
      if (Math.hypot(p.clientX - s[0], p.clientY - s[1]) > 10 || now() - s[2] > 600) return;
      if (e.target instanceof Element && e.target.closest(CONTROLS)) return;
      pending = true;
      tries += 1;
      Orientation.requestPermission().then(
        () => { pending = false; if (asking) asking(); },
        () => { pending = false; if (tries >= 3 && asking) asking(); });
    };
    asking = () => {
      removeEventListener('touchstart', down, true);
      removeEventListener('touchend', up, true);
      asking = null;
    };
    addEventListener('touchstart', down, {capture: true, passive: true});
    addEventListener('touchend', up, {capture: true, passive: true});
  }

  /* Scrolling with the pointer still: a glance up or down, then back. The scroll
     position is read with the other scripts' reads (frame.js), not in the scroll
     event: read there, it made the browser restyle the page in the middle of the
     frame (site scroll fix, 7 Dec 2026). */
  let dy = 0;
  const readScroll = () => { dy = scrollY - lastY; lastY = scrollY; };
  const glanceNow = () => {
    if (!awake() || now() - moved < QUIET || Math.abs(dy) < 2) return;
    look(tx * .4, dy > 0 ? .85 : -.75);
    clearTimeout(glance);
    glance = setTimeout(() => look(0, .15), 750);
  };
  const nextFrame = window.pharmaFrame || ((r, w) => requestAnimationFrame(() => { r(); w(); }));
  addEventListener('scroll', () => {
    if (awake() && now() - moved >= QUIET) nextFrame(readScroll, glanceNow);
  }, {passive: true});

  const lookAround = () => {
    clearTimeout(wander);
    if (!awake()) return;
    const quiet = now() - moved;
    if (quiet >= QUIET) {
      const [nx, ny] = SPOTS[Math.floor(Math.random() * SPOTS.length)];
      near = false; happy();
      tsw = 0;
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
  document.addEventListener('pharmasnap:hold', e => { resting = e.detail; sync(); });
  document.addEventListener('visibilitychange', sync);
  sync();
})();
