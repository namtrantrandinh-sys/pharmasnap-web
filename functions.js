/* THE FUNCTIONS, CALM SCROLL (founder, 4 Dec 2026). Motion for #features, after
   the Dribbble mindfulness landing page the founder picked: the heading settles
   line by line; on screens tall enough to hold the heading and a whole card,
   both stay put while the cards change as you scroll (.is-pinned); on shorter
   ones the heading scrolls by and the card alone stays put (.is-deck); phones
   get the list (.is-list), each card settling as it arrives. The sky drifts.
   Progressive enhancement only: without this file, or under Reduce Motion, the
   section is the finished list of cards (_functions.css base styles).
   Hidden cards stay readable to screen readers (opacity, not visibility), and
   tabbing into one scrolls the page to it, so nobody is left on a blank card.
   NO CLAIMS LIVE HERE: this file moves the vetted copy and adds no words. */
(() => {
  const sec = document.querySelector('#features.calm');
  if (!sec || !matchMedia('(prefers-reduced-motion: no-preference)').matches || !('IntersectionObserver' in window)) return;
  const root = document.documentElement;
  const track = sec.querySelector('.calm-track');
  const stage = sec.querySelector('.calm-stage');
  const head = sec.querySelector('.calm-head');
  const h2 = head.querySelector('h2');
  const sub = head.querySelector('.calm-sub');
  const deck = sec.querySelector('.calm-deck');
  const clouds = sec.querySelector('.calm-clouds');
  const bar = document.querySelector('.bar');
  const sky = sec.querySelector('.calm-sky');
  const cards = [...deck.children].filter(el => el.classList.contains('service-card'));
  const N = cards.length;
  const WIDE = 900;  // two-column cards; narrower screens get the list
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const px = (el, prop) => parseFloat(getComputedStyle(el)[prop]) || 0;
  let pinned = false, listed = false, deckOnly = false, step = 0, pinStart = 0, cur = -1, raf = 0;
  let near = false, filmOpen = false, lastW = 0, lastH = 0;

  sec.classList.add('is-moving');

  /* The heading arrives line by line, once. */
  const headIO = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    sec.classList.add('is-head-in');
    headIO.disconnect();
  }, {threshold: .35});
  headIO.observe(head);

  /* List mode and the overview below the deck: each piece settles as it arrives, once.
     Threshold 0 with a bottom margin works for pieces taller than the screen. */
  const revealIO = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      revealIO.unobserve(e.target);
    }
  }, {rootMargin: '0px 0px -12% 0px'});
  for (const el of [...cards, ...sec.querySelectorAll('.calm-intro, .calm-stat, .feature-overview > h3, .calm-tiles > li, .feature-fine, .service-limit')]) revealIO.observe(el);

  /* One card at a time. The card going out shrinks a little while its words blur
     away; the next one grows into place as its words come into focus. */
  const show = (i, instant) => {
    if (i === cur) return;
    document.dispatchEvent(new CustomEvent('pharmasnap:card', {detail: cards[i].id}));   // (journey.js marks where you are)
    const prev = cards[cur];
    for (const c of cards) c.classList.remove('is-leaving');
    if (prev) {
      prev.classList.remove('is-active');
      if (!instant) prev.classList.add('is-leaving');
    }
    cards[i].style.setProperty('--calm-wait', prev && !instant ? '.26s' : '0s');
    cards[i].classList.add('is-active');
    cur = i;
  };
  deck.addEventListener('animationend', e => {
    if (e.animationName === 'calm-card-out') e.target.classList.remove('is-leaving');
  });

  const setMode = (pin, deck) => {
    deck = pin && !!deck;
    if (pin === pinned && listed === !pin && deck === deckOnly) return;
    pinned = pin;
    listed = !pin;
    deckOnly = deck;
    sec.classList.toggle('is-pinned', pin);
    sec.classList.toggle('is-deck', deck);
    sec.classList.toggle('is-list', !pin);
    for (const c of cards) c.classList.remove('is-active', 'is-leaving');
    cur = -1;
  };

  /* The cards change over the scroll after the stage (or the deck) settles:
     pinStart is where the track's top is at that moment, step is one card. */
  const trackY = () => track.getBoundingClientRect().top + scrollY;
  /* Scroll position that shows card i: the first right where it settles,
     the others a third of the way into their stretch of scrolling. */
  const jumpTo = (i, behavior = 'instant') => scrollTo({top: Math.round(trackY() - pinStart + (i && (i + .3) * step)), behavior});
  const nearest = () => {
    let best = 0, gap = Infinity;
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - lastH / 2);
      if (d < gap) { gap = d; best = i; }
    });
    return best;
  };
  /* Height the pinned stage needs: its padding, the heading and the tallest card. */
  const need = () => deck.getBoundingClientRect().bottom - head.getBoundingClientRect().top + px(stage, 'paddingTop') + px(stage, 'paddingBottom');

  const measure = (force, anchor) => {
    const w = root.clientWidth, h = Math.min(innerHeight, root.clientHeight);
    if (!force && w === lastW && h === lastH) return;
    // A phone's browser bars come and go while you scroll: the list only cares about width.
    if (!force && listed && w === lastW && w < WIDE) { lastH = h; return; }
    const box = track.getBoundingClientRect();
    const inside = anchor && box.top < lastH && box.bottom > 0;
    const keep = pinned ? Math.max(cur, 0) : nearest();
    lastW = w; lastH = h;
    track.style.height = '';
    sec.style.setProperty('--calm-fit', '1');
    let mode = 'list', deckTop = 0;
    if (w >= WIDE) {
      setMode(true, false);
      const full = need();
      if (full > h) {
        // Shrink the heading (and the space around it) until heading and card fit.
        const scalable = h2.offsetHeight + px(sub, 'marginTop') + px(deck, 'marginTop');
        sec.style.setProperty('--calm-fit', clamp(1 - (full - h) / scalable, .62, 1).toFixed(3));
      }
      if (need() <= h + 1) mode = 'stage';
      else {
        // Too short for both: the card alone holds still, centred under the bar.
        sec.style.setProperty('--calm-fit', '1');
        const top = bar ? bar.offsetHeight : 0, room = h - top, tall = deck.offsetHeight;
        if (tall + 16 <= room) { mode = 'deck'; deckTop = Math.round(top + Math.max(8, (room - tall) / 2)); }
      }
    }
    setMode(mode !== 'list', mode === 'deck');
    if (mode === 'list') {
      pinStart = 0;
    } else {
      step = clamp(Math.round(h * .54), 340, 660);
      pinStart = 0;
      if (mode === 'deck') {
        sec.style.setProperty('--calm-deck-top', `${deckTop}px`);
        pinStart = deckTop - (deck.getBoundingClientRect().top - stage.getBoundingClientRect().top);
      }
      track.style.height = `${stage.offsetHeight + N * step}px`;
    }
    if (inside && track.getBoundingClientRect().height !== box.height) {
      if (pinned) jumpTo(keep);
      else cards[keep].scrollIntoView({block: 'center', behavior: 'instant'});
    }
  };

  // Reads first, writes after (frame.js, site scroll fix 7 Dec 2026), and a value is
  // written only when it changed.
  let c = null, t = null, deckTop = 0, cWas = '', pWas = '';
  const read = () => {
    c = clouds.getBoundingClientRect();
    t = track.getBoundingClientRect();
    deckTop = pinned && cur < 0 ? deck.getBoundingClientRect().top : 0;
  };
  const frame = () => {
    raf = 0;
    if (!t) return;
    const h = lastH;
    const cv = c.height ? clamp((h - c.top) / (h + c.height), 0, 1).toFixed(4) : cWas;
    if (cv !== cWas) clouds.style.setProperty('--calm-c', cWas = cv);
    const pv = clamp((h - t.top) / (h + t.height), 0, 1).toFixed(4);
    if (pv !== pWas) sky.style.setProperty('--calm-p', pWas = pv);
    if (!pinned) return;
    const i = clamp(Math.floor((pinStart - t.top) / step), 0, N - 1);
    // The first card waits until the deck is on screen, so its arrival is seen.
    if (cur < 0 && i === 0 && deckTop > h * .85) return;
    show(i);
  };
  const nextFrame = window.pharmaFrame || ((r, w) => requestAnimationFrame(() => { r(); w(); }));
  const kick = () => {
    if (!raf && near && !filmOpen && !document.hidden) { raf = 1; nextFrame(read, frame); }
  };

  /* A link or a reload straight to one card (/#ingredients) lands on that card. */
  const goHash = behavior => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    const card = el && cards.find(c => c.contains(el));
    if (pinned && card) jumpTo(cards.indexOf(card), behavior);
  };

  measure(true, false);
  if (location.hash) {
    goHash();
    addEventListener('load', () => goHash(), {once: true});
  }
  addEventListener('hashchange', () => goHash('smooth'));
  deck.addEventListener('focusin', e => {
    const card = cards.find(c => c.contains(e.target));
    if (!pinned || !card || card === cards[cur]) return;
    const i = cards.indexOf(card);
    jumpTo(i);
    show(i, true);
  });

  /* Work only while the section is near the screen and the film is closed. */
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    sec.classList.toggle('is-near', near);
    kick();
  }, {rootMargin: '25% 0px'}).observe(sec);
  addEventListener('scroll', kick, {passive: true});
  document.addEventListener('visibilitychange', kick);
  document.addEventListener('pharmasnap:promo', e => {
    filmOpen = !!(e.detail && e.detail.open);
    if (filmOpen) raf = 0;
    kick();
  });
  let resizing = 0;
  addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => { measure(false, true); kick(); }, 120);
  });
  // Geist arriving can change the heading's height.
  if (document.fonts) document.fonts.ready.then(() => { measure(true, true); kick(); });
})();
