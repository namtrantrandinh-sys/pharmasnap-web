/* GOALS, FRIENDS AND MORE (index.html #goals, _next.css). Progressive only: without this
   file, or under Reduce Motion, the part is a plain, still list. It adds no words. */
(() => {
  const sec = document.getElementById('goals');
  if (!sec || !('IntersectionObserver' in window)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* The cards settle in as they arrive, once. */
  if (calm.matches) return;
  const come = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); come.unobserve(e.target); }
  }, {rootMargin: '0px 0px -8% 0px'});
  for (const card of sec.querySelectorAll('.next-card')) come.observe(card);
  sec.classList.add('is-moving');
  /* The drawing of the first levels moves only while it is on the screen. */
  const rise = sec.querySelector('.rise');
  if (rise) new IntersectionObserver(([e]) => rise.classList.toggle('is-seen', e.isIntersecting), {threshold: .3}).observe(rise);
})();
