/* THE RANKINGS' STAGE (30 Dec 2026; its looks are at the foot of _show.css).
   Friends, Australia and World each have their own scene, and in each of them every activity
   its own ranking (founder, 31 Dec 2026: "should be showing which specific activity"). When
   one comes in, its steps rise, the amounts count up from 0 as they do each Monday, and the
   three companions land on them; among friends you then climb one place (founder, 31 Dec:
   "name the activities and show the progress"). The phone beside it (show.js) says which ranking its
   screen shows (show:frame); an activity picked here is asked of the phone (show:to), so both
   always show the same. Paused (hold.js) or under Reduce Motion a ranking is simply there.
   NO CLAIMS LIVE HERE: every name and amount is in index.html (.ranks), and without this file
   the first ranking stands still. */
(() => {
  const card = document.querySelector('.next-card--stage'), stage = card && card.querySelector('.podiums');
  if (!stage || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const phone = card.querySelector('.show'), scenes = [...card.querySelectorAll('.show-steps li[data-scene]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => calm.matches || document.documentElement.classList.contains('is-held');

  /* Every ranking, read from the page: "QuietKoala18 18.4 km, You 14.2 km, SunnyWombat27 12.6 km.
     You’re 2nd of 5. 4.2 km to 1st". Among friends you begin one place lower and climb. */
  const worth = amount => +amount.replace(/,/g, '');
  const written = (n, amount) => { const after = (amount.split('.')[1] || '').length; return n.toLocaleString('en-AU', {minimumFractionDigits: after, maximumFractionDigits: after}); };
  const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const boards = new Map([...stage.querySelectorAll('.ranks li')].map(li => {
    const words = li.textContent, [three, rest] = words.split('. You’re '), [you, after] = rest.split(/\. (.*)/), looks = li.dataset.looks.split(' ');
    const person = (x, look) => { const [who, amount, unit] = x.split(' '); return {who, amount, unit, look}; };
    const places = three.split(', ').map((x, i) => person(x, looks[i])), at = places.findIndex(p => p.who === 'You'), [place, people] = you.match(/\d+/g).map(Number);
    const board = {words, places, at, place, people, after, full: at > 0 ? worth(places[at].amount) / worth(places[at - 1].amount) : at ? worth(after.split(' ')[0]) / worth(places[0].amount) : 1};
    if (at >= 0) {
      const [look, ...who] = (li.dataset.fourth || '').split(' '), other = places[at + 1] || person(who.join(' '), look), less = worth(other.amount) * .94;
      const mine = {...places[at], amount: written(less, other.amount)}, early = [...places];
      early[at] = other; if (at < 2) early[at + 1] = mine;
      board.before = {places: early, place: place + 1, people, after: '', full: .94, other, from: less};
    }
    return [li.dataset.board, board];
  }));
  const kinds = [...stage.querySelectorAll('.kinds li')], nameOf = kind => kinds.find(k => k.dataset.kind === kind);
  /* A scene each for Friends, Australia and World; the page has the first. */
  const podiums = scenes.map(({dataset: {scene}}) => {
    const there = stage.querySelector(`.podium[data-scene="${scene}"]`);
    if (there) return there;
    const more = stage.querySelector('.podium').cloneNode(true);
    more.classList.remove('is-on'); more.dataset.scene = scene;
    stage.append(more);
    return more;
  });
  const parts = who => who.split(/(?<=[a-z])(?=[A-Z])/).flatMap((x, i) => i ? [document.createElement('wbr'), x] : [x]);   // a long name breaks between its words
  const fill = (podium, {places, place, people, after, full}) => {
    places.forEach(({who, amount, unit, look}, i) => {
      const at = podium.querySelector(`.place--${i + 1}`), img = at.querySelector('img'), src = `/img/rank/${look}.webp`;
      if (img.getAttribute('src') !== src) img.src = src;
      at.querySelector('em').replaceChildren(...parts(who));
      at.querySelector('small').lastChild.data = ` ${unit}`;
      at.querySelector('i').textContent = amount;
    });
    const said = podium.querySelector('.podium-you'), li = nameOf(podium.dataset.kind);
    said.querySelector('use').setAttribute('href', li.querySelector('use').getAttribute('href'));
    said.querySelector('b').textContent = li.textContent;
    said.querySelector('span').textContent = `You’re ${ordinal(place)} of ${people} this week`;
    said.querySelector('small').textContent = after;
    said.querySelector('.meter i').style.setProperty('--to', full.toFixed(3));
  };

  let kind = 'steps', picked = false, shown = null, later = 0, ticks = [];
  let moving = [], frame = 0, burst = null, inView = false, waiting = null;

  const settle = () => {                               // everything where it ends up
    cancelAnimationFrame(frame); clearTimeout(later);
    for (const m of moving) m.cancel();
    moving = []; ticks = [];
    if (shown) fill(...shown);
    shown = null;
    for (const n of stage.querySelectorAll('.burst, .leaver')) n.remove();
    burst = null;
    if (waiting) waiting.classList.remove('is-waiting');
    waiting = null;
  };
  const move = (what, frames, how) => { const m = what.animate(frames, {fill: 'backwards', ...how}); moving.push(m); return m; };

  const COLOURS = ['#FFC95C', '#FF7A9C', '#63E2BC', '#86CBFF', '#FFFFFF', '#FF9A5C'];
  const confetti = (places, delay) => {
    burst = document.createElement('span');
    burst.className = 'burst';
    for (let i = 0; i < 30; i++) {
      const bit = document.createElement('i'), side = i % 2 ? 1 : -1, far = side * (22 + Math.random() * 190), up = -(50 + Math.random() * 130), turn = side * (160 + Math.random() * 420);
      bit.style.cssText = `width:${5 + i % 4}px;height:${8 + i % 5}px;background:${COLOURS[i % COLOURS.length]}`;
      burst.append(bit);
      move(bit, [
        {transform: 'translate(0, 0) scale(.4)', opacity: 0, easing: 'cubic-bezier(.12, .8, .4, 1)'},
        {transform: `translate(${far * .7}px, ${up}px) rotate(${turn * .5}deg)`, opacity: 1, offset: .32, easing: 'cubic-bezier(.45, .05, .8, .6)'},
        {transform: `translate(${far}px, ${up + 300}px) rotate(${turn}deg)`, opacity: 0},
      ], {duration: 1700 + Math.random() * 700, delay: delay + Math.random() * 120});
    }
    places.append(burst);
  };

  /* What counts up: each gets how far it is, from 0 to 1. */
  const run = more => {
    const began = performance.now();
    ticks = more;
    const tick = now => {
      let left = false;
      for (const {delay = 0, ms = 1000, at} of ticks) { const t = Math.min(1, Math.max(0, (now - began - delay) / ms)); at(1 - (1 - t) ** 3); left = left || t < 1; }
      if (left) frame = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  };
  const say = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const amountTo = (podium, i, from, amount) => { const n = podium.querySelector(`.place--${i + 1} .step i`); return t => say(n, t < 1 ? written(from + (worth(amount) - from) * t, amount) : amount); };
  const bar = (podium, from, to, how) => move(podium.querySelector('.meter i'), [{transform: `translateX(${(from - 1) * 100}%)`}, {transform: `translateX(${(to - 1) * 100}%)`}], {duration: 1000, easing: 'cubic-bezier(.2, .7, .3, 1)', ...how});

  const rise = (podium, board) => {
    shown = [podium, board];
    const first = board.before || board, said = podium.querySelector('.podium-you span');
    fill(podium, first);
    [3, 2, 1].forEach((n, i) => {
      const place = podium.querySelector(`.place--${n}`), delay = i * 170;
      move(place.querySelector('.step'), [{transform: 'translateY(135%)'}, {transform: 'none'}], {duration: 640, delay, easing: 'cubic-bezier(.2, .9, .3, 1.12)'});
      move(place.querySelector('img'), [
        {transform: 'translateY(-62%) scale(.96, 1.04)', opacity: 0, easing: 'cubic-bezier(.5, 0, .9, .6)'},
        {opacity: 1, offset: .22},
        {transform: 'none', offset: .5},
        {transform: 'scale(1.1, .87)', offset: .6, easing: 'ease-out'},
        {transform: 'translateY(-7%) scale(.98, 1.03)', offset: .78, easing: 'ease-in'},
        {transform: 'none', opacity: 1},
      ], {duration: 760, delay: delay + 380});
      podium.querySelector(`.place--${n} .step i`).textContent = 0;
    });
    bar(podium, 0, first.full, {delay: 420});
    const from = Math.min(board.people, board.place + 9);
    run([...first.places.map(({amount}, i) => ({delay: 120 + (2 - i) * 170, at: amountTo(podium, i, 0, amount)})),
      ...board.before ? [] : [{delay: 300, ms: 1500, at: t => say(said, `You’re ${ordinal(Math.round(from + (board.place - from) * t))} of ${board.people} this week`)}]]);
    if (board.before) later = setTimeout(climb, 1750, podium, board);
    else confetti(podium.querySelector('.places'), 1080);
  };
  /* Your week goes on: you pass the one in front of you and hop up a step. */
  const climb = (podium, board) => {
    const {at, before} = board, up = podium.querySelector(`.place--${at + 1}`), down = podium.querySelector(`.place--${at + 2}`), img = up.querySelector('img');
    fill(podium, board);
    const tall = img.offsetHeight, hop = {duration: 780, easing: 'cubic-bezier(.35, .1, .3, 1)'};
    if (down) {
      const dx = down.offsetLeft - up.offsetLeft, dy = up.querySelector('.step').offsetHeight - down.querySelector('.step').offsetHeight, grow = down.querySelector('img').offsetWidth / img.offsetWidth;
      move(img, [{transform: `translate(${dx}px, ${dy}px) scale(${grow})`}, {transform: `translate(${dx * .5}px, ${-tall * .42}px)`, offset: .48}, {transform: 'none', offset: .84}, {transform: 'scale(1.08, .9)', offset: .91}, {transform: 'none'}], hop);
      move(down.querySelector('img'), [{transform: `translate(${-dx}px, ${-dy}px) scale(${1 / grow})`}, {transform: `translate(${-dx * .4}px, ${tall * .06}px)`, offset: .55}, {transform: 'none'}], hop);
    } else {                                           // from 4th: the one who stood here steps down beside the stage
      const leaver = img.cloneNode();
      leaver.src = `/img/rank/${before.other.look}.webp`; leaver.className = 'leaver';
      up.append(leaver);
      move(leaver, [{transform: 'none', opacity: 1}, {transform: `translate(60%, ${-tall * .1}px)`, opacity: 1, offset: .5}, {transform: `translate(96%, ${tall * .62}px)`, opacity: 0}], {...hop, fill: 'both'}).onfinish = () => leaver.remove();
      move(img, [{transform: `translate(96%, ${tall * .62}px)`, opacity: 0}, {opacity: 1, offset: .16}, {transform: `translate(42%, ${-tall * .42}px)`, offset: .5}, {transform: 'none', offset: .84}, {transform: 'scale(1.08, .9)', offset: .91}, {transform: 'none', opacity: 1}], hop);
    }
    bar(podium, .3, board.full, {delay: 300});
    move(podium.querySelector('.podium-you span'), [{transform: 'scale(1.12)'}, {transform: 'none'}], {duration: 520, easing: 'ease-out'});
    run([{ms: 1100, at: amountTo(podium, at, before.from, board.places[at].amount)}]);
    confetti(podium.querySelector('.places'), 520);
  };

  const scene = (to, where) => {
    settle();
    kind = to; card.dataset.scene = where;
    const podium = podiums.find(p => p.dataset.scene === where);
    podium.dataset.kind = kind;
    const board = boards.get(`${kind}-${where}`);
    fill(podium, board);
    for (const p of podiums) p.classList.toggle('is-on', p === podium);
    for (const k of kinds) k.firstChild.setAttribute('aria-pressed', k.dataset.kind === kind);
    if (inView && !still()) rise(podium, board);
  };
  phone.addEventListener('show:frame', e => {          // a screen that is no ranking leaves the stage as it is
    if (!boards.has(e.detail)) return;
    const [to, where] = e.detail.split('-');
    if (to !== kind || where !== card.dataset.scene) scene(to, where);
  });
  /* An activity somebody picks stays when they go on to Australia or the world. */
  const ask = (to, where) => {
    picked = true;
    phone.dispatchEvent(new CustomEvent('show:to', {detail: {to: `${to}-${where}`, step: scenes.findIndex(s => s.dataset.scene === where), words: `${nameOf(to).textContent}, ${{friends: 'among friends', australia: 'in Australia', world: 'in the world'}[where]}, this week: ${boards.get(`${to}-${where}`).words}.`}}));
    scene(to, where);
  };
  for (const k of kinds) {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(...k.childNodes);
    b.setAttribute('aria-pressed', k.dataset.kind === kind);
    b.addEventListener('click', () => ask(k.dataset.kind, card.dataset.scene));
    k.append(b);
  }
  card.addEventListener('click', e => {
    const li = picked && e.target.closest('.show-steps li[data-scene]');   // (the card itself has a scene too)
    if (li) { e.stopPropagation(); ask(kind, li.dataset.scene); }
  }, true);
  document.addEventListener('pharmasnap:hold', e => { if (e.detail) settle(); });
  calm.addEventListener('change', () => { if (calm.matches) settle(); });

  /* The first time, the steps wait below until somebody is there to see them rise. */
  if (!still() && stage.getBoundingClientRect().top > innerHeight) { waiting = podiums[0]; waiting.classList.add('is-waiting'); }
  let fetched = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !fetched) { fetched = true; for (const look of new Set([...boards.values()].flatMap(b => b.places.map(p => p.look)))) new Image().src = `/img/rank/${look}.webp`; }
    inView = e.isIntersecting && e.intersectionRatio >= .3;
    if (!inView || !waiting) return;
    const podium = waiting;
    settle();
    if (!still() && podium.classList.contains('is-on')) rise(podium, boards.get(`${kind}-${podium.dataset.scene}`));
  }, {threshold: [0, .3]}).observe(stage);
})();
