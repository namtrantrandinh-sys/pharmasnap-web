/* THE RANKINGS' STAGE (30 Dec 2026; its looks are at the foot of _show.css).
   Friends, Australia and World each have their own scene. When one comes in, its steps rise,
   the points count up from 0, the three companions land on them, and the first gets confetti.
   show.js says which step of the phone's story is on (show:step). Paused (hold.js) or under
   Reduce Motion a scene is simply there. NO CLAIMS LIVE HERE: every word and number is in
   index.html, and without this file the first scene stands still. */
(() => {
  const card = document.querySelector('.next-card--stage'), stage = card && card.querySelector('.podiums');
  if (!stage || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const phone = card.querySelector('.show'), podiums = [...stage.querySelectorAll('.podium')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => calm.matches || document.documentElement.classList.contains('is-held');
  const points = new Map([...stage.querySelectorAll('.step i')].map(n => [n, +n.textContent]));
  let moving = [], frame = 0, burst = null, inView = false, waiting = null;

  const settle = () => {                               // everything where it ends up
    cancelAnimationFrame(frame);
    for (const m of moving) m.cancel();
    moving = [];
    for (const [n, last] of points) n.textContent = last;
    if (burst) burst.remove();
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

  const rise = podium => {
    const order = [3, 2, 1].map(n => podium.querySelector(`.place--${n}`)), counts = [];
    order.forEach((place, i) => {
      const delay = i * 170, step = place.querySelector('.step'), number = step.querySelector('i');
      move(step, [{transform: 'translateY(135%)'}, {transform: 'none'}], {duration: 640, delay, easing: 'cubic-bezier(.2, .9, .3, 1.12)'});
      move(place.querySelector('img'), [
        {transform: 'translateY(-62%) scale(.96, 1.04)', opacity: 0, easing: 'cubic-bezier(.5, 0, .9, .6)'},
        {opacity: 1, offset: .22},
        {transform: 'none', offset: .5},
        {transform: 'scale(1.1, .87)', offset: .6, easing: 'ease-out'},
        {transform: 'translateY(-7%) scale(.98, 1.03)', offset: .78, easing: 'ease-in'},
        {transform: 'none', opacity: 1},
      ], {duration: 760, delay: delay + 380});
      counts.push([number, points.get(number), delay + 120]);
      number.textContent = 0;
    });
    move(podium.querySelector('.podium-you'), [{opacity: 0, transform: 'translateY(16px)'}, {opacity: 1, transform: 'none'}], {duration: 420, delay: 980, easing: 'ease-out'});
    confetti(podium.querySelector('.places'), 1080);
    const began = performance.now();
    const count = now => {
      let left = false;
      for (const [n, last, delay] of counts) {
        const t = Math.min(1, Math.max(0, (now - began - delay) / 1000)), to = Math.round(last * (1 - (1 - t) ** 3));
        if (+n.textContent !== to) n.textContent = to;
        left = left || t < 1;
      }
      if (left) frame = requestAnimationFrame(count);
    };
    frame = requestAnimationFrame(count);
  };

  const scene = to => {
    settle();
    card.dataset.scene = to;
    const podium = podiums.find(p => p.dataset.scene === to);
    for (const p of podiums) p.classList.toggle('is-on', p === podium);
    if (inView && !still()) rise(podium);
  };
  phone.addEventListener('show:step', e => { const to = e.detail || 'friends'; if (to !== card.dataset.scene) scene(to); });
  document.addEventListener('pharmasnap:hold', e => { if (e.detail) settle(); });
  calm.addEventListener('change', () => { if (calm.matches) settle(); });

  /* The first time, the steps wait below until somebody is there to see them rise. */
  if (!still() && stage.getBoundingClientRect().top > innerHeight) { waiting = podiums[0]; waiting.classList.add('is-waiting'); }
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting && e.intersectionRatio >= .3;
    if (!inView || !waiting) return;
    const podium = waiting;
    settle();
    if (!still() && podium.classList.contains('is-on')) rise(podium);
  }, {threshold: [0, .3]}).observe(stage);
})();
