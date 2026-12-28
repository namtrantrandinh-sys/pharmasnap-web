/* PAUSE THE MOVEMENT (28 Dec 2026). One button in the opening and one under the
   companions; either stops everything on the page that moves by itself: the companion on
   the phone, the orange orb, the clouds, the night. What you do yourself still answers:
   scrolling, turning, picking. The styles that stop are listed in _hero-app.css
   (.is-held); the scripts listen for pharmasnap:hold. Nothing is stored. Under Reduce
   Motion nothing moves by itself, so there is no button. */
(() => {
  const root = document.documentElement, buttons = [...document.querySelectorAll('.hold-all')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let held = false;
  const show = () => {
    const words = held ? 'Play the movement' : 'Pause the movement';
    root.classList.toggle('is-held', held);
    for (const b of buttons) { b.hidden = calm.matches; if (b.hasAttribute('aria-label')) b.setAttribute('aria-label', words); else b.textContent = words; }
  };
  for (const b of buttons) b.addEventListener('click', () => {
    held = !held; show();
    document.dispatchEvent(new CustomEvent('pharmasnap:hold', {detail: held}));
  });
  calm.addEventListener('change', show);
  show();
})();
