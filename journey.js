/* THE WAY THROUGH THE PAGE (index.html .journey, _journey.css; founder, 30 Dec 2026).
   It never listens to the scroll: a line across the screen (IntersectionObserver) says which
   part you are in, so it costs nothing while you scroll. A tap goes there: far away it jumps
   close first and only the last bit glides, so the whole page is not drawn on the way.
   Reduce Motion: it is simply there. Adds no words. */
(() => {
  const bar = document.querySelector('.bar'), row = bar && bar.querySelector('.journey');
  if (!row || !('IntersectionObserver' in window)) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), $ = id => document.getElementById(id);
  const links = [...row.querySelectorAll('a')], ids = links.map(a => a.hash.slice(1)), deck = $('features'), first = 'medicine-reminders';
  const pinned = () => !!deck && deck.classList.contains('is-pinned');
  let now = -1, going = 0, card = '';

  const mark = i => {
    if (i === now) return;
    const was = now; now = i;
    if (links[was]) links[was].removeAttribute('aria-current');
    bar.classList.toggle('is-on', i >= 0);
    if (i < 0) return;
    const a = links[i];
    a.setAttribute('aria-current', 'location');
    if (row.scrollWidth > row.clientWidth) row.scrollTo({left: a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: calm.matches || was < 0 ? 'instant' : 'smooth'});
  };

  /* Which parts the line crosses. The last one in the order of the page counts: the journal is a
     card within the medicines. Between two parts it stays with the one you came from. */
  const parts = ids.map((id, i) => !i ? [document.querySelector('.whole .part-head'), $(id)] : [id === first ? deck : $(id)]), hero = document.querySelector('.hero'), on = new Set();
  const see = () => {
    if (going) return;
    let i = -1;
    parts.forEach((els, n) => { if (els.some(el => on.has(el)) && !(ids[n] === 'journal' && pinned() && card !== 'journal')) i = n; });
    const inner = now > i && i >= 0 && parts[now][0];   // past a card at the end of its part: it stays with the card
    if (inner && parts[i][0].contains(inner) && inner.getBoundingClientRect().bottom < innerHeight * .45) return;
    if (i >= 0 || on.has(hero)) mark(i);   // the opening has no name of its own
  };
  const line = new IntersectionObserver(list => {
    for (const e of list) {
      if (e.isIntersecting) on.add(e.target); else on.delete(e.target);
    }
    see();
  }, {rootMargin: '-40% 0px -59% 0px'});
  for (const el of [hero, ...parts.flat()]) if (el) line.observe(el);
  document.addEventListener('pharmasnap:card', e => { card = e.detail; see(); });

  const arrive = () => { clearTimeout(going); going = 0; see(); };
  if ('onscrollend' in window) addEventListener('scrollend', () => { if (going) arrive(); });
  row.addEventListener('click', e => {
    const a = e.target.closest('a'), i = links.indexOf(a), to = $(ids[i]);
    if (!to || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    clearTimeout(going); going = setTimeout(arrive, 1600); mark(i);
    const inDeck = deck && deck.contains(to) && pinned(), el = inDeck ? deck : ids[i] === first ? $('features-title') || to : to;   // (as a list, the medicines start with their heading)
    const top = () => el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0), soft = !calm.matches;
    const far = top() - scrollY, near = innerHeight * .5;
    if (!soft || inDeck) scrollTo({top: top(), behavior: 'instant'});
    else if (Math.abs(far) > innerHeight * 1.5) { scrollTo({top: top() - Math.sign(far) * near, behavior: 'instant'}); requestAnimationFrame(() => scrollTo({top: top(), behavior: 'smooth'})); }
    else scrollTo({top: top(), behavior: 'smooth'});
    if (inDeck) dispatchEvent(new HashChangeEvent('hashchange'));   // functions.js turns to the card
    /* A keyboard or a screen reader goes on from there. */
    if (!to.hasAttribute('tabindex')) { to.tabIndex = -1; to.style.outline = 'none'; }
    to.focus({preventScroll: true});
  });
  /* A link from somewhere else: the opening takes its room only once its own script has run, so
     the browser's jump may have stopped short. Not after a reload, nor once somebody scrolls. */
  const trip = performance.getEntriesByType('navigation')[0], there = location.hash.length > 1 && $(decodeURIComponent(location.hash.slice(1)));
  if (there && (!trip || trip.type === 'navigate')) {
    let mine = true; const land = () => { if (mine && !(deck && deck.contains(there) && pinned())) there.scrollIntoView({behavior: 'instant', block: 'start'}); };
    for (const t of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(t, () => { mine = false; }, {once: true, passive: true});
    requestAnimationFrame(land); addEventListener('load', () => requestAnimationFrame(land), {once: true});
  }
  bar.classList.add('has-journey');
})();
