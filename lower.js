/* The lower page's motion, round 8 (founder, 4 Dec 2026: "upgraded and updated
   using new updated colurs and better animation if u can"). Progressive only:
   without this file, or under Reduce Motion, the page is the finished still one.
   1. Sections near the screen get .is-lit, so their slow ambient motion (the
      aurora, the breathing lights, the closing's drifting clouds) runs only there.
   2. The four numbers count up once as they arrive. A copy counts over the real
      number, which keeps its width and stays in the page for screen readers.
   3. With a mouse or trackpad, the overview's glass tiles and number slabs lean
      toward the pointer with a soft glare (the same tilt as the tiles below,
      motion.js; its .is-tiltable and .glare styles).
   NO CLAIMS LIVE HERE: it adds no words. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!motion.matches || !('IntersectionObserver' in window)) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 1. Near the screen. */
  for (const el of document.querySelectorAll('.calm-more, .band, .closing')) {
    new IntersectionObserver(([e]) => el.classList.toggle('is-lit', e.isIntersecting), {rootMargin: '15% 0px'}).observe(el);
  }

  /* 2. The numbers count up. They turn to 0 just before they come on screen, so the
     real numbers never show first and then jump back, and count as soon as a
     quarter of the strip is in view (the numbers sit at the slabs' tops). */
  const strip = document.querySelector('.stat-strip');
  if (strip) {
    const faces = [];
    let armed = false;
    const arm = () => {
      if (armed) return;
      armed = true;
      for (const el of strip.querySelectorAll('.calm-stat strong')) {
        const to = parseInt(el.textContent, 10);
        if (!(to > 1)) continue;
        const face = document.createElement('span');
        face.className = 'stat-count'; face.setAttribute('aria-hidden', 'true'); face.textContent = '0';
        el.append(face); el.classList.add('is-counting');
        faces.push([el, face, to]);
      }
    };
    const count = () => faces.forEach(([el, face, to], i) => {
      // Starts as the slab finishes settling in (functions.js), so the count is seen.
      const start = performance.now() + 420 + i * 130, D = 1150 + to * 14;
      const tick = now => {
        const t = Math.min(1, Math.max(0, (now - start) / D));
        face.textContent = String(Math.round(to * (1 - (1 - t) ** 4)));
        if (t < 1 && motion.matches) requestAnimationFrame(tick);
        else { face.remove(); el.classList.remove('is-counting'); }
      };
      requestAnimationFrame(tick);
    });
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); arm(); } }, {rootMargin: '0px 0px 35% 0px'});
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); near.disconnect(); arm(); count(); } }, {threshold: .25});
    near.observe(strip); seen.observe(strip);
  }

  /* 3. The glass leans toward the pointer. The glare goes in FIRST and is an <i>:
     the tiles' own styles pick their words by `span:last-child` and `.calm-stat
     span`, which an appended span would steal (the lead tile's words went dark). */
  if (fine) {
    for (const t of document.querySelectorAll('.calm-tiles > li, .calm-stat')) {
      const glare = document.createElement('i'); glare.className = 'glare'; glare.setAttribute('aria-hidden', 'true');
      t.prepend(glare); t.classList.add('is-tiltable');
      let raf = 0, last;
      t.addEventListener('pointermove', e => {
        last = e;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = t.getBoundingClientRect(), px = (last.clientX - r.left) / r.width, py = (last.clientY - r.top) / r.height;
          const amp = Math.min(5, Math.max(1.5, 560 / r.width * 4));
          t.style.setProperty('--ry', `${((px - .5) * amp).toFixed(2)}deg`); t.style.setProperty('--rx', `${((.5 - py) * amp).toFixed(2)}deg`);
          t.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`); t.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
          t.classList.add('is-tilt');
        });
      });
      t.addEventListener('pointerleave', () => { t.classList.remove('is-tilt'); t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
    }
  }
})();
