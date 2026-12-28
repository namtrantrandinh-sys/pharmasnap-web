/* The lower page's motion, round 8 (founder, 4 Dec 2026: "upgraded and updated
   using new updated colurs and better animation if u can"). Progressive only:
   without this file, or under Reduce Motion, the page is the finished still one.
   Sections near the screen get .is-lit, so their slow ambient motion (the
      aurora, the breathing lights, the closing's drifting clouds) runs only there.
   The counting numbers and the leaning glass tiles went with the overview they were
   part of (29 Dec 2026).
   NO CLAIMS LIVE HERE: it adds no words. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!motion.matches || !('IntersectionObserver' in window)) return;

  /* Near the screen. */
  for (const el of document.querySelectorAll('.calm-more, .band, .closing')) {
    new IntersectionObserver(([e]) => el.classList.toggle('is-lit', e.isIntersecting), {rootMargin: '15% 0px'}).observe(el);
  }
})();
