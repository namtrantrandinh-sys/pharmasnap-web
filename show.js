/* THE APP, PLAYING IN THE CARDS (29 Dec 2026; its looks are in _show.css).
   Each phone tells one short story with the app's REAL screens (img/show): a finger taps a
   button, the next page comes in, a page scrolls. Visitors take over by tapping the phone
   or a step beside it; then it waits for them, and a ring shows the button to tap next.
   One phone at a time, the one being looked at. None while the page is out of sight or its
   movement is paused (hold.js). Under Reduce Motion nothing plays by itself and a step
   simply shows its screen.
   NO CLAIMS LIVE HERE: every word is in index.html. Without this file each card has its
   first screen as a still picture and its steps as a plain list. */
(() => {
  const phones = [...document.querySelectorAll('.show[data-show]')];
  if (!phones.length || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const WIDE = 402, TALL = 874;                       // the phone's screen, in its own points

  /* tap: the middle, width and height of a button. push: the next page, from the right.
     swap: the same page, changed. scroll: the page after moving up by so many points; what
     stays put at the top and at the foot, in points. look: where the card shows only a part
     of the phone, the phone glides until that height is in the middle (a tap does it too).
     Each step begins where the last ended. */
  const tap = (x, y, w, h) => ({do: 'tap', x, y, w, h});
  const push = to => ({do: 'push', to});
  const swap = to => ({do: 'swap', to});
  const scroll = (to, by, top = 56, foot = 0) => ({do: 'scroll', to, by, top, foot});
  const look = y => ({do: 'look', y});
  const rest = ms => ({do: 'rest', ms});
  /* The rankings the story doesn't play by itself: they come when somebody picks that activity. */
  const MORE = ['cycling-friends', 'swimming-friends', 'points-friends', 'steps-australia', 'swimming-australia', 'points-australia', 'steps-world', 'running-world'];
  const SHOWS = {
    talk: {first: 'friend', steps: [                  // two real answers, coming up as they do in the app
      [swap('friend-ask'), rest(1500), swap('friend-one'), rest(1500), swap('friend'), rest(3800)],
      [swap('slept-ask'), rest(1500), swap('slept-one'), rest(1500), swap('slept'), rest(3600)],
    ]},
    snap: {first: 'pack', steps: [[rest(1500), tap(201, 773, 84, 84), rest(2600)]]},
    sync: {first: 'health', steps: [                  // (its card shows the top of the phone only)
      [swap('link'), rest(1700), tap(118, 313, 161, 36), swap('health'), rest(5200)],
    ]},
    check: {first: 'page', steps: [
      [rest(1300), tap(328, 417, 62, 44), rest(1900)],
      [tap(109, 714, 172, 48), push('/img/show/snap-pack.webp'), rest(2800)],
    ]},
    friends: {first: 'steps-friends', more: MORE, steps: [   // (an activity and where: rank.js shows the same on the stage)
      [rest(5200), swap('running-friends'), rest(5200)],
      [tap(201, 211, 112, 42), swap('running-australia'), rest(4000), swap('cycling-australia'), rest(4000)],
      [tap(320, 211, 112, 42), swap('cycling-world'), rest(2800), swap('swimming-world'), rest(4000), swap('points-world'), rest(4000)],
      [swap('steps-friends'), rest(900), tap(202, 391, 108, 184), push('person'), rest(3000)],
      [push('card'), rest(3200)],
      [push('choices'), rest(3200)],
    ]},
    journal: {first: 'writing', steps: [
      [look(420), rest(2600), swap('front'), look(0), rest(1300), tap(275, 459, 66, 42), swap('mood'), rest(600), swap('light'), look(440), rest(1700), tap(201, 719, 356, 56), swap('mood'), rest(500), tap(201, 547, 356, 56), swap('talk-1'), look(420), rest(700), swap('talk-2'), rest(700), swap('talk-3'), rest(700), swap('talk-4'), rest(1300)],
      [tap(201, 701, 356, 56), swap('entry'), look(360), rest(900), tap(201, 421, 364, 62), rest(900), scroll('entry-down', 100, 118, 116), tap(201, 501, 364, 52), rest(1900)],
      [swap('foot'), rest(1200), tap(201, 562, 364, 58), swap('saved'), rest(2200)],
    ]},
    goals: {first: 'list', steps: [
      [rest(2800)],
      [push('all'), rest(3800)],
      [push('level'), rest(3400)],
    ]},
    carer: {first: 'list', steps: [
      [rest(1500)],
      [tap(201, 327, 356, 78), push('person'), rest(1700)],
      [tap(201, 462, 356, 78), push('today'), rest(1500), tap(172, 369, 98, 46), swap('week'), rest(2300)],
    ]},
    reminder: {first: 'times', steps: [
      [rest(1200), tap(201, 381, 356, 56), swap('picker'), rest(1300), tap(157, 576, 238, 46), swap('added'), rest(1300)],
      [scroll('sound', 430, 204, 198), rest(1900)],
      [swap('empty'), rest(700), swap('note'), rest(1900), tap(201, 587, 378, 46), swap('empty'), rest(1000)],
      [swap('/img/show/medicine.webp'), look(470), rest(3400)],
    ]},
  };

  const STOP = {};
  const make = phone => {
    const show = SHOWS[phone.dataset.show];
    if (!show) return null;
    const {first, steps} = show, folder = phone.dataset.from || '/img/show/';
    const src = frame => frame[0] === '/' ? frame : `${folder}${phone.dataset.show}-${frame}.webp`;   // a whole path: another story's screen
    const ends = [];
    steps.reduce((frame, acts, i) => ends[i] = acts.reduce((f, a) => a.to || f, frame), first);

    /* ── The screen: two pictures that take turns, a finger, a ring. ── */
    const still = phone.querySelector('img');
    const el = (name, parent, tag = 'span') => { const n = document.createElement(tag); n.className = name; parent.append(n); return n; };
    const screen = el('show-screen', phone);
    screen.setAttribute('aria-hidden', 'true');
    const layer = () => { const n = el('show-layer', screen, 'img'); n.alt = ''; n.draggable = false; n.decoding = 'async'; return n; };
    let front = layer(), back = layer();
    const top = layer(), foot = layer(), over = layer();
    top.classList.add('show-pin'); foot.classList.add('show-pin'); over.classList.add('show-over');
    const press = el('show-press', screen), ring = el('show-ring', screen), finger = el('show-finger', screen);
    front.classList.add('is-front');

    const loaded = new Map();
    const load = frame => {
      if (!loaded.has(frame)) {
        const i = new Image(); i.src = src(frame);
        loaded.set(frame, i.decode().then(() => true, () => { loaded.delete(frame); return false; }));
      }
      return loaded.get(frame);
    };
    const loadAll = () => {                          // only once the card is near: nothing of it loads with the page
      if (!front.getAttribute('src')) front.src = still.currentSrc || src(first);
      load(first); for (const acts of steps) for (const a of acts) if (a.to) load(a.to);
    };

    /* ── Moving. A new step takes the place of the one that runs (turn). ── */
    let turn = 0, shown = first, step = 0, timer = 0, wake = null;
    const going = new Set();
    const check = mine => { if (mine !== turn) throw STOP; };
    const move = async (mine, node, frames, ms, more) => {
      const a = node.animate(frames, {duration: ms, fill: 'both', easing: 'cubic-bezier(.3, .1, .2, 1)', ...more});
      going.add(a);
      await a.finished.catch(() => {});
      check(mine);
    };
    const settle = () => { for (const a of going) a.cancel(); going.clear(); for (const n of [front, back]) n.classList.remove('is-soft', 'is-upward'); };
    const wait = async (mine, ms) => { await new Promise(done => { wake = done; timer = setTimeout(done, ms); }); check(mine); };
    const halt = () => { turn++; clearTimeout(timer); if (wake) wake(); wake = null; settle(); };
    const place = (node, x, y, w, h) => {
      const u = screen.clientWidth / WIDE;
      Object.assign(node.style, {left: `${(x - w / 2) * u}px`, top: `${(y - h / 2) * u}px`, width: `${w * u}px`, height: `${h * u}px`, borderRadius: `${Math.min(h / 2, 26) * u}px`});
    };
    /* The other picture gets the new screen, and once it has come it is the front one. */
    const ready = async (mine, frame) => {
      await load(frame); check(mine);
      back.src = src(frame);
      await back.decode().catch(() => {}); check(mine);
      phone.dispatchEvent(new CustomEvent('show:frame', {detail: frame}));   // rank.js listens
    };
    const turnOver = frame => {
      [front, back] = [back, front];
      front.classList.add('is-front'); back.classList.remove('is-front');
      shown = frame; settle();
    };
    /* How far the phone has glided up, where its card cuts it (the features' deck). */
    let up = 0;
    const farUp = y => {
      const room = phone.parentElement.clientHeight, full = phone.offsetHeight + phone.offsetTop - 6;
      return full <= room ? 0 : Math.min(Math.max(0, y * screen.clientWidth / WIDE + 8 - room / 2), full - room);
    };
    const glide = async (mine, to) => {
      if (Math.abs(to - up) < 2) return;
      const at = n => `${getComputedStyle(phone).translate.split(' ')[0]} ${-n}px`, from = at(up);
      up = to;
      phone.style.translate = at(to);
      if (!calm.matches) await move(mine, phone, [{translate: from}, {translate: at(to)}], 620, {easing: 'cubic-bezier(.4, 0, .2, 1)'});
    };
    const acts = {
      rest: (mine, a) => wait(mine, a.ms),
      look: (mine, a) => glide(mine, farUp(a.y)),
      async tap(mine, a) {
        const room = phone.parentElement.clientHeight, y = a.y * screen.clientWidth / WIDE + 8 - up;
        if (y < 60 || y > room - 50) await glide(mine, farUp(a.y));
        const u = screen.clientWidth / WIDE, at = (dx, dy) => `${(a.x + dx) * u}px ${(a.y + dy) * u}px`;
        place(press, a.x, a.y, a.w, a.h);
        await move(mine, finger, [{translate: at(46, 120), opacity: 0}, {opacity: 1, offset: .35}, {translate: at(a.w * .12, 0), opacity: 1}], 620);
        move(mine, press, [{opacity: 0}, {opacity: 1, offset: .35}, {opacity: 0}], 420).catch(() => {});
        await move(mine, finger, [{scale: 1}, {scale: .78, offset: .45}, {scale: 1}], 300);
        move(mine, finger, [{opacity: 1}, {opacity: 0}], 260, {delay: 120}).catch(() => {});
      },
      async push(mine, a) {
        await ready(mine, a.to);
        back.style.zIndex = 3;
        move(mine, front, [{translate: '0 0', filter: 'brightness(1)'}, {translate: '-26% 0', filter: 'brightness(.94)'}], 460).catch(() => {});
        await move(mine, back, [{translate: '100% 0', visibility: 'visible'}, {translate: '0 0', visibility: 'visible'}], 460);
        back.style.zIndex = '';
        turnOver(a.to);
      },
      async swap(mine, a) {
        await ready(mine, a.to);
        back.style.zIndex = 3;
        await move(mine, back, [{opacity: 0, visibility: 'visible'}, {opacity: 1, visibility: 'visible'}], a.ms || 240, {easing: 'linear'});
        back.style.zIndex = '';
        turnOver(a.to);
      },
      async scroll(mine, a) {
        await ready(mine, a.to);
        const u = screen.clientWidth / WIDE, far = `${a.by * u}px`, pull = Math.min(Math.abs(a.by), 330) * Math.sign(a.by), ms = 1150;
        const strips = [], upward = a.by < 0;
        for (const [pin, high, side] of [[top, a.top, 'top'], [foot, a.foot, 'foot']]) if (high) {
          pin.src = upward && side === 'top' ? back.src : front.src;
          pin.style.setProperty('--cut', `${high / TALL * 100}%`);
          pin.dataset.side = side;
          strips.push(move(mine, pin, [{visibility: 'visible'}, {visibility: 'visible'}], ms));
        }
        const from = [250 * u, (a.by > 0 ? 640 : 330) * u];
        move(mine, finger, [{translate: `${from[0]}px ${from[1]}px`, opacity: 0}, {translate: `${from[0]}px ${from[1]}px`, opacity: 1, offset: .16}, {translate: `${from[0]}px ${from[1] - pull * u}px`, opacity: 1, offset: .62}, {translate: `${from[0]}px ${from[1] - pull * u}px`, opacity: 0}], ms).catch(() => {});
        /* Both pictures show the same things where they overlap, on a background of another
           colour: the new one begins softly there, without its own status bar, and lies
           full over the old one only as the page comes to rest. On the way back up it comes
           from above, so it is solid from its top and soft below. */
        const same = Math.max(a.top + 24, TALL - Math.abs(a.by) - a.foot), soft = {duration: ms, easing: 'cubic-bezier(.45, 0, .15, 1)'};
        for (const n of [back, over]) n.classList.toggle('is-upward', upward);
        back.style.setProperty('--from', `${(upward ? a.top - a.by : a.top) / TALL * 100}%`); back.style.setProperty('--full', `${upward ? 100 : same / TALL * 100}%`);
        over.style.setProperty('--from', `${a.top / TALL * 100}%`); over.style.setProperty('--full', `${(a.top + 40) / TALL * 100}%`);
        over.src = back.src;
        back.classList.add('is-soft');
        for (const n of [back, over]) move(mine, n, [{translate: `0 ${far}`, visibility: 'visible'}, {translate: '0 0', visibility: 'visible'}], ms, soft).catch(() => {});
        move(mine, over, [{opacity: 0}, {opacity: 0, offset: .55}, {opacity: 1}], ms, {easing: 'linear'}).catch(() => {});
        for (const s of strips) s.catch(() => {});
        await move(mine, front, [{translate: '0 0'}, {translate: `0 calc(-1 * ${far})`}], ms, soft);
        turnOver(a.to);
      },
    };

    /* ── The steps beside the phone, and the ring on the button to tap next. ── */
    const card = phone.closest('li, article') || phone.parentElement;
    const lists = [...card.querySelectorAll('.show-steps')], list = lists[0];
    const items = lists.flatMap(l => [...l.children]);
    const buttons = items.map((li, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.append(...li.childNodes);
      li.append(b);
      b.addEventListener('click', () => {
        take(i);
        const part = (li.dataset.scene && card.querySelector('.podiums')) || phone;   // what the step changes most
        const box = part.getBoundingClientRect();      // it is mostly past the screen's edge
        if (box.bottom > innerHeight + box.height * .3 || box.top < -box.height * .2) part.scrollIntoView({block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth'});
      });
      return b;
    });
    for (const how of card.querySelectorAll('.show-how')) how.hidden = false;
    const say = list ? el('show-say', list.parentElement, 'p') : null;
    if (say) say.setAttribute('aria-live', 'polite');
    const mark = i => { step = i; buttons.forEach((b, n) => n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); };
    const hint = i => {
      const next = steps[i] && steps[i].find(a => a.do === 'tap');
      ring.classList.toggle('is-on', !!next);
      if (next) place(ring, next.x, next.y, next.w + 10, next.h + 10);
    };

    let mine = false, live = false, done = false, rounds = 0;     // mine: the visitor has taken over
    const begin = async i => {
      halt();
      const now = turn;
      ring.classList.remove('is-on');
      mark(i); done = false;
      try {
        const from = i ? ends[i - 1] : first;
        if (shown !== from) await acts.swap(now, {to: from, ms: 260});
        for (const a of steps[i]) await acts[a.do](now, a);
        done = true;
        if (mine) { hint(i + 1); return; }
        if (i === steps.length - 1) { rounds++; choose(); }     // the one beside it may be next
        if (live && rounds < 2 && now === turn) begin((i + 1) % steps.length);   // twice through is enough: then it stands still
      } catch (error) { if (error !== STOP) throw error; }
    };
    const jump = async i => {                          // Reduce Motion: the step's last screen, at once
      halt();
      const now = turn;
      mark(i); done = true;
      const last = steps[i].filter(a => a.do === 'look').pop();
      try { await ready(now, ends[i]); turnOver(ends[i]); if (last) glide(now, farUp(last.y)); hint(i + 1); } catch (error) { if (error !== STOP) throw error; }
    };
    const go = i => (calm.matches ? jump(i) : begin(i));
    const take = i => {
      mine = true; loadAll(); want(phone); go(i);
      if (say && items[i]) say.textContent = items[i].dataset.say;
    };
    phone.addEventListener('click', () => take((step + 1) % steps.length));
    phone.addEventListener('show:to', async e => {     // rank.js: the visitor picks an activity
      const {to, step: i, words} = e.detail;
      mine = true; loadAll(); want(phone); halt(); ring.classList.remove('is-on'); mark(i); done = true;
      if (say) say.textContent = words;
      try { await acts.swap(turn, {to, ms: calm.matches ? 1 : 240}); } catch (error) { if (error !== STOP) throw error; }
    });
    mark(0);

    return {
      phone, card, ratio: 0, middle: 0, loadAll,
      get rounds() { return rounds; }, get taken() { return mine; },
      again() { if (rounds < 2) return; rounds = 0; if (live && !mine) begin(0); },
      start() { if (live || calm.matches) return; live = true; if (!mine && rounds < 2) { loadAll(); begin(done ? (step + 1) % steps.length : step); } },
      stop() { if (!live) return; live = false; if (!mine) { halt(); ring.classList.remove('is-on'); front.classList.add('is-front'); } },
      left() { mine = false; rounds = 0; },
    };
  };

  /* wanted: the phone the visitor tapped or points at. */
  let wanted = null;
  const want = phone => { wanted = phone; choose(); };
  const shows = phones.map(make).filter(Boolean);
  /* The features' deck keeps all its cards in one place and shows one of them. */
  const seen = s => { const deck = s.card.closest('.is-pinned'); return !deck || s.card.classList.contains('is-active'); };
  let held = document.documentElement.classList.contains('is-held'), playing = null;
  /* The one tapped or pointed at, else the one most in view, else the one nearest the middle;
     side by side, the one that has played less. */
  const before = (a, b) => (a.phone === wanted || b.phone === wanted ? a.phone === wanted
    : Math.abs(a.ratio - b.ratio) > .1 ? a.ratio > b.ratio
    : Math.abs(a.middle - b.middle) > 8 ? a.middle < b.middle : a.rounds < b.rounds);
  const choose = () => {
    let best = null;
    if (!held && !document.hidden) for (const s of shows) if (s.ratio >= .45 && seen(s) && (!best || before(s, best))) best = s;
    if (best === playing) return;
    if (playing) playing.stop();
    playing = best;
    if (best) best.start();
  };
  /* The rankings play while their stage is in view too: on a small screen it stands above the phone. */
  const of = new Map(), parts = new Map();
  for (const s of shows) for (const part of [s.phone, s.card.querySelector('.podiums')]) if (part) { of.set(part, s); parts.set(part, 0); }
  const watch = new IntersectionObserver(entries => {
    for (const e of entries) {
      const s = of.get(e.target);
      parts.set(e.target, e.isIntersecting ? e.intersectionRatio : 0);
      s.ratio = Math.max(...[...of].filter(([, x]) => x === s).map(([part]) => parts.get(part)));
      const box = s.phone.parentElement.getBoundingClientRect();   // (the phone itself glides, where its card cuts it)
      s.middle = Math.abs(box.top + box.height / 2 - innerHeight / 2);
      if (!s.ratio) { s.left(); if (wanted === s.phone) wanted = null; }
    }
    choose();
  }, {threshold: [0, .2, .45, .6, .75, .9, 1]});
  const near = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { of.get(e.target).loadAll(); near.unobserve(e.target); }
  }, {rootMargin: '70% 0px'});
  for (const s of shows) {
    for (const [part, x] of of) if (x === s) watch.observe(part);
    near.observe(s.phone);
    if (s.card.matches('.whole-tile')) {
      s.card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && wanted !== s.phone) { s.again(); want(s.phone); } });
      s.card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && wanted === s.phone && !s.taken) want(null); });
    }
    if (s.card.closest('#features')) new MutationObserver(choose).observe(s.card, {attributes: true, attributeFilter: ['class']});
  }
  document.addEventListener('visibilitychange', choose);
  document.addEventListener('pharmasnap:hold', e => { held = e.detail; choose(); });
})();
