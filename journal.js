/* THE JOURNAL CARD, LIVE (founder, 4 Dec 2026: "when the journal is pressed the
   orb animates into a writting written pattern animation and the words spokens
   comes down onto the page", then "don't cover words with words. you can make
   more animation words popping up on the scrits").

   The Journal card's phone screen is HTML (index.html, .calm-phone.jr; styles in
   _functions.css). Press it and the sphere shrinks into a glowing pen that writes
   the sample entry in joined-up script where the sphere was, laid out exactly as
   the lines on the page: a loop per letter, tall for the tall letters, below the
   line for g, j, p, q and y. As the pen finishes each word, the word pops up on
   its own script and the script under it fades. Then the written lines come down
   onto the ruled page together, the bottom line first, and the sphere comes back.
   Press again to see it again.

   🚨 No word ever crosses another word: each pops up in its own place, and the
   lines come down as a block into empty lines ("Listening" sits under them). The
   pen goes back to each new line through that line, still empty. Keep it so.

   🚨 Without this file the screen is the finished page, words written. It runs only
   while motion is welcome and the browser has the Web Animations API, and only then
   does the button show. Nothing listens or records: it is a picture of the app.

   Units: the ink is an SVG in the screen's own 402 x 874 points; k is CSS px per
   point. Everything is measured at each press, so any phone width works. Every
   animation runs on one clock (offset = ms / total), so they keep in step. */
(() => {
  const phone = document.querySelector('.calm-phone.jr');
  const motion = window.matchMedia && matchMedia('(prefers-reduced-motion: no-preference)');
  if (!phone || !motion || !Element.prototype.animate) return;
  const $ = sel => phone.querySelector(sel);
  const button = $('.jr-play'), ui = $('.jr-ui'), ink = $('.jr-ink'), strokes = $('.jr-strokes'), nib = $('.jr-nib');
  const orb = $('.jr-orb'), glow = $('.jr-glow'), area = $('.jr-orb-area'), para = $('.jr-words');
  const words = [...phone.querySelectorAll('.jr-w')];
  if (!button || !ui || !ink || !strokes || !nib || !orb || !glow || !area || !para || !words.length) return;
  const SVG = 'http://www.w3.org/2000/svg';

  // Timing, in ms.
  const SHRINK = [240, 640]; // the sphere shrinks into the pen
  const SWOOP = 340;         // the pen swoops round to the first word
  const LETTER = 30;         // each letter of the joined-up script
  const LIFT = 40;           // the pen lifts over the space between words
  const RETURN = 260;        // and goes back to the start of the next line
  const POP = 440;           // a word popping up on its script
  const HOLD = 280;          // the written lines float a moment
  const DROP = 640;          // then come down onto the page
  const STAGGER = 70;        // the bottom line first, so lines only ever part
  const GROW = 540;          // the sphere coming back
  const INK = '#E8590C', PAGE = '#22183A';

  let running = [];
  let playing = false;
  const state = name => {
    phone.classList.remove('is-idle', 'is-playing', 'is-done');
    if (name) phone.classList.add(name);
  };
  const stop = () => {
    running.forEach(a => a.cancel());
    running = [];
    strokes.textContent = '';
    playing = false;
  };

  const bezier = (p0, p1, p2, p3, n) => Array.from({length: n + 1}, (_, j) => {
    const t = j / n, u = 1 - t;
    return [0, 1].map(c => u * u * u * p0[c] + 3 * u * u * t * p1[c] + 3 * u * t * t * p2[c] + t * t * t * p3[c]);
  });
  const lengths = pts => pts.reduce((at, p, j) => {
    if (j) at.push(at[j - 1] + Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1]));
    return at;
  }, [0]);
  const pathOf = pts => pts.map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('');

  // A word in joined-up script, in points, from x0 to x1 on the baseline b: a loop
  // per letter (tall for the tall letters, below the line for g, j, p, q and y, a
  // curl for a full stop), slanted a little as a hand is. 16 points per letter.
  const TALL = /[A-Zbdfhklt0-9]/, LOW = /[gjpqy]/, NARROW = /[ijlrtf.,'’]/, WIDE = /[mwMW]/;
  const script = (text, x0, x1, b, seed) => {
    const chars = [...text];
    const weight = c => (NARROW.test(c) ? .55 : WIDE.test(c) ? 1.45 : 1);
    const total = chars.reduce((n, c) => n + weight(c), 0);
    let x = x0, rnd = seed;
    const wobble = () => (rnd = (rnd * 9301 + 49297) % 233280) / 233280 - .5;
    const pts = [];
    chars.forEach((c, m) => {
      const w = (x1 - x0) * weight(c) / total, r = w / (2 * Math.PI);
      const d = (/[.,]/.test(c) ? 1.3 : TALL.test(c) ? 6.3 : 4.2) * (1 + wobble() * .16);
      const dir = LOW.test(c) ? -1 : 1;
      for (let j = m ? 1 : 0; j <= 16; j++) {
        const u = 2 * Math.PI * j / 16, y = b - dir * d * (1 - Math.cos(u));
        pts.push([x + r * u + .9 * d * Math.sin(u) + (b - y) * .2, y]);
      }
      x += w;
    });
    return pts;
  };

  const play = () => {
    if (playing) return;
    stop();
    playing = true;
    state('is-playing');

    // Measure, in points (z undoes any scale the card is still settling from).
    const k = ui.offsetWidth / 402;
    const U = ui.getBoundingClientRect(), z = U.width / ui.offsetWidth || 1;
    const box = el => {
      const r = el.getBoundingClientRect();
      return {x: (r.left - U.left) / z / k, y: (r.top - U.top) / z / k, w: r.width / z / k, h: r.height / z / k};
    };
    const probe = document.createElement('span'); // sits on the first line's baseline
    probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    para.prepend(probe);
    const baseline = box(probe).y;
    probe.remove();
    const lh = parseFloat(getComputedStyle(para).lineHeight) / k;
    const rows = [];
    words.forEach(el => {
      const word = {el, text: el.textContent, ...box(el)};
      const row = rows.find(r => Math.abs(r.y - word.y) < lh / 2);
      if (row) row.words.push(word); else rows.push({y: word.y, words: [word]});
    });
    rows.sort((a, b) => a.y - b.y).forEach(r => { r.base = baseline + r.y - rows[0].y; });
    // The lines are written where the sphere was, centred on it, then come down by lift.
    const a = box(area), o = box(orb);
    const lift = rows[0].y - (a.y + a.h / 2 - rows.length * lh / 2);
    const air = row => row.base - lift;
    const c = [o.x + o.w / 2, o.y + o.h / 2];

    // The pen's way, [ms, point, size]; the ink, one stroke per word; the pops.
    const pen = [[0, c, 0], [SHRINK[1] - 220, c, 0], [SHRINK[1], c, 1]];
    const inks = [];
    const pops = [];
    let t = SHRINK[1];
    // Out of the sphere and round over the top to the first word.
    const start = [rows[0].words[0].x + .6, air(rows[0])];
    const swoop = bezier(c, [c[0] - 50, c[1] - 60], [start[0] + 6, start[1] - 40], start, 24);
    const swoopAt = swoop.map((_, j) => t + SWOOP * j / 24);
    swoop.forEach((p, j) => pen.push([swoopAt[j], p, 1]));
    inks.push({pts: swoop, times: swoopAt, fadeAt: t + SWOOP + 40, fadeFor: 220});
    t += SWOOP;
    rows.forEach((row, r) => {
      const b = air(row);
      row.words.forEach((word, j) => {
        const pts = script(word.text, word.x + .6, word.x + word.w - .6, b, 11 + 37 * r + 19 * j);
        const dur = [...word.text].length * LETTER;
        const times = pts.map((_, n) => t + dur * n / (pts.length - 1));
        pts.forEach((p, n) => { if (n % 2 === 0 || n === pts.length - 1) pen.push([times[n], p, 1]); });
        t += dur;
        pops.push({el: word.el, at: t + 20, row: r, w: word.w});
        inks.push({pts, times, fadeAt: t + 160, fadeFor: 300});
        const next = row.words[j + 1];
        if (next) {
          t += LIFT;
          pen.push([t, [next.x + .6, b], 1]);
        }
      });
      const below = rows[r + 1];
      if (below) {
        const from = pen[pen.length - 1][1], to = [below.words[0].x + .6, air(below)];
        const back = bezier(from, [from[0] + 10, to[1] + 10], [to[0] - 30, to[1] + 14], to, 16);
        back.forEach((p, n) => { if (n) pen.push([t + RETURN * n / 16, p, 1]); });
        t += RETURN;
      }
    });
    const end = pen[pen.length - 1][1];
    pen.push([t + 110, [end[0] + 12, end[1] - 9], .8], [t + 260, [end[0] + 18, end[1] - 13], 0]);

    // One clock for everything.
    const lastPop = pops[pops.length - 1].at;
    const dropAt = lastPop + POP + HOLD;
    const landed = dropAt + (rows.length - 1) * STAGGER + DROP;
    const growAt = dropAt + (rows.length - 1) * STAGGER + DROP * .62; // once the lines are clear of it
    const D = Math.max(landed, growAt + GROW) + 20;
    const at = ms => Math.min(1, Math.max(0, ms / D));

    const move = (p, s) => `translate(${p[0].toFixed(2)}px, ${p[1].toFixed(2)}px) scale(${s})`;
    running.push(nib.animate(pen.map(([ms, p, s]) => ({offset: at(ms), transform: move(p, s), opacity: s ? 1 : 0}))
      .concat({offset: 1, transform: move(pen[pen.length - 1][1], 0), opacity: 0}), {duration: D, fill: 'both'}));
    inks.forEach(({pts, times, fadeAt, fadeFor}) => {
      const len = lengths(pts), L = len[len.length - 1];
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('class', 'jr-line');
      path.setAttribute('d', pathOf(pts));
      path.style.strokeDasharray = `${L.toFixed(1)}px ${(L + 4).toFixed(1)}px`;
      strokes.appendChild(path);
      const frames = [{offset: 0, strokeDashoffset: `${L.toFixed(1)}px`, opacity: 1}];
      times.forEach((ms, n) => {
        if (n % 2 === 0 || n === times.length - 1) frames.push({offset: at(ms), strokeDashoffset: `${(L - len[n]).toFixed(1)}px`, opacity: 1});
      });
      frames.push(
        {offset: at(fadeAt), strokeDashoffset: '0px', opacity: 1},
        {offset: at(fadeAt + fadeFor), strokeDashoffset: '0px', opacity: 0},
        {offset: 1, strokeDashoffset: '0px', opacity: 0},
      );
      running.push(path.animate(frames, {duration: D, fill: 'both'}));
    });
    running.push(ink.animate([
      {offset: 0, opacity: 0},
      {offset: at(SHRINK[1] - 220), opacity: 0},
      {offset: at(SHRINK[1]), opacity: 1},
      {offset: at(lastPop + 480), opacity: 1},
      {offset: at(lastPop + 620), opacity: 0},
      {offset: 1, opacity: 0},
    ], {duration: D, fill: 'both'}));

    // The sphere gives a little under the press, shrinks into the pen and comes
    // back once the lines have come down past it.
    running.push(orb.animate([
      {offset: 0, transform: 'scale(1)', opacity: 1, easing: 'ease-out'},
      {offset: at(110), transform: 'scale(.9)', opacity: 1, easing: 'ease-in-out'},
      {offset: at(SHRINK[0]), transform: 'scale(1.05)', opacity: 1, easing: 'cubic-bezier(.5, 0, .75, 0)'},
      {offset: at(SHRINK[1]), transform: 'scale(.1)', opacity: 0},
      {offset: at(growAt), transform: 'scale(.1)', opacity: 0, easing: 'cubic-bezier(.34, 1.45, .64, 1)'},
      {offset: at(growAt + GROW), transform: 'scale(1)', opacity: 1},
      {offset: 1, transform: 'scale(1)', opacity: 1},
    ], {duration: D, fill: 'both'}));
    running.push(glow.animate([
      {offset: 0, transform: 'scale(1)', opacity: 1},
      {offset: at(SHRINK[1]), transform: 'scale(.4)', opacity: 0},
      {offset: at(growAt), transform: 'scale(.4)', opacity: 0, easing: 'ease-out'},
      {offset: at(growAt + GROW), transform: 'scale(1)', opacity: 1},
      {offset: 1, transform: 'scale(1)', opacity: 1},
    ], {duration: D, fill: 'both'}));

    // Each word pops up on its script, from its own middle with a little wobble,
    // never growing past the space beside it or into the line above; it floats
    // with its line and comes down onto the page, its orange ink turning to the
    // page's ink as it lands.
    const up = -lift * k;
    const tf = (y, sx, sy, deg) => `translate(0px, ${y.toFixed(2)}px) rotate(${deg}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    pops.forEach(({el, at: ms, row, w}) => {
      const fall = dropAt + (rows.length - 1 - row) * STAGGER;
      const peak = Math.min(1.12, 1 + 6.8 / Math.max(w, 1));
      running.push(el.animate([
        {offset: 0, transform: tf(up, .2, .2, 0), opacity: 0, color: INK},
        {offset: at(ms), transform: tf(up, .2, .2, 0), opacity: 0, easing: 'cubic-bezier(.2, .7, .3, 1)'},
        {offset: at(ms + POP * .34), transform: tf(up, peak, peak, -1.5), opacity: 1, easing: 'ease-in-out'},
        {offset: at(ms + POP * .66), transform: tf(up, .97, .97, .8), opacity: 1, easing: 'ease-out'},
        {offset: at(ms + POP), transform: tf(up, 1, 1, 0), opacity: 1},
        {offset: at(fall), transform: tf(up, 1, 1, 0), opacity: 1, color: INK, easing: 'cubic-bezier(.55, 0, .9, .45)'},
        {offset: at(fall + DROP * .7), transform: tf(0, 1, 1, 0), opacity: 1, easing: 'ease-out'},
        {offset: at(fall + DROP * .85), transform: tf(1.6 * k, 1.03, .93, 0), opacity: 1, easing: 'ease-in-out'},
        {offset: at(fall + DROP), transform: tf(0, 1, 1, 0), opacity: 1, color: PAGE},
        {offset: 1, transform: tf(0, 1, 1, 0), opacity: 1, color: PAGE},
      ], {duration: D, fill: 'both'}));
    });

    // All done: the page keeps its words and the caret blinks (.is-done).
    Promise.all(running.map(an => an.finished)).then(() => {
      state('is-done');
      stop();
    }, () => {});
  };

  button.addEventListener('click', play);

  // The film plays over a page that holds still.
  document.addEventListener('pharmasnap:promo', event => {
    const open = event.detail && event.detail.open;
    running.forEach(an => {
      if (open && an.playState === 'running') an.pause();
      else if (!open && an.playState === 'paused') an.play();
    });
  });

  // Only while motion is welcome; turning Reduce Motion on mid-visit puts the
  // finished page back.
  const apply = () => {
    if (motion.matches) {
      phone.classList.add('is-live');
      button.hidden = false;
      if (!playing && !phone.classList.contains('is-done')) state('is-idle');
    } else {
      stop();
      phone.classList.remove('is-live');
      state('');
      button.hidden = true;
    }
  };
  if (motion.addEventListener) motion.addEventListener('change', apply);
  else if (motion.addListener) motion.addListener(apply);
  apply();
})();
