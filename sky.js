/* THE SKY OF THE OPENING, DRAWN IN ONE GO (founder, 30 Dec 2026: "improve scrolling for hero
   page at the start to make it smoother").
   Measured before this file: the sky, three banks of cloud and the marble arch were five
   pictures the size of the screen or more, and every frame of the scroll made them larger, so
   the browser drew all of them again at the new size, piece by piece (about 1,100 pieces a
   second), and unpacked them again at some sizes, which held the page for up to a tenth of a
   second. Here they are unpacked once, handed to the graphics card, and each frame is five
   rectangles. Nothing in the page is measured, styled or painted for it.

   Where everything stands still comes from _hero-app.css: the pictures in the page are laid
   out as before, and this reads their places. Without WebGL, under Reduce Motion, or if the
   graphics card gives up, those pictures are simply shown (hero-app.js moves them).
   hero-app.js says how near you are: pharmaSky.show({sky: [scale, down, opacity], ...}). */
(() => {
  const hero = document.querySelector('.hero--app'), clouds = hero && hero.querySelector('.hero-clouds'), next = window.pharmaFrame;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!clouds || !next || !window.createImageBitmap || !window.fetch) return;
  /* back to front; [how long it takes to drift across, how far it already is, which way first] */
  const PARTS = [['sky', 120, 0, 1], ['far', 90, 20, -1], ['mid', 70, 35, 1], ['arch', 0], ['near', 54, 10, -1]];
  /* how each arrives: [wait, time, from how far below, from what size] */
  const ENTER = {sky: [0, .6, 0, 1], arch: [0, 2.2, 0, .9], far: [.05, 1.9, .04, 1], mid: [.15, 2.2, .08, .96], near: [.28, 2.4, .14, .92]};
  let canvas, gl, at, layers = [], W = 0, H = 0, scale = 1, want = {}, drawn = -1e9, dirty = true, running = false, seen = true, held = false, air = 0, last = 0, slow = 0, quality = 1;
  const api = window.pharmaSky = {on: false, layers: want, frames: 0, show(v) { Object.assign(want, v); dirty = true; go(); }, measure() { place(); dirty = true; go(); }};

  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  function open() {
    canvas = document.createElement('canvas'); canvas.className = 'hero-gl';
    gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'});
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192) return false;
    const p = gl.createProgram();
    gl.attachShader(p, shader(gl.VERTEX_SHADER, 'attribute vec2 c;uniform vec4 box,cut;varying highp vec2 t;varying highp float down;void main(){vec2 q=mix(box.xy,box.zw,c);gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);t=mix(cut.xy,cut.zw,c);down=c.y;}'));
    /* the arch melts at its feet; a grain too fine to see keeps the smooth sky from showing steps */
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, 'precision highp float;uniform sampler2D pic;uniform float light,foot;varying highp vec2 t;varying highp float down;void main(){float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;vec4 k=texture2D(pic,t);gl_FragColor=k*light*(foot<1.?clamp((1.-down)/(1.-foot),0.,1.):1.)+g/255.*k.a*light;}'));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'c'); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = {}; for (const n of ['box', 'cut', 'light', 'foot', 'pic']) at[n] = gl.getUniformLocation(p, n);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(at.pic, 0);
    canvas.addEventListener('webglcontextlost', () => shut());
    return true;
  }
  /* The pictures in the page take over again. */
  function shut() { api.on = false; layers = []; hero.classList.remove('has-gl'); if (canvas) canvas.remove(); gl = null; document.dispatchEvent(new CustomEvent('pharmasnap:sky')); }

  /* Where the page has laid each picture out. Only when the size of the opening changes. */
  function place() {
    if (!gl) return;
    W = clouds.clientWidth; H = clouds.clientHeight; if (!W || !H) return;
    scale = Math.min(devicePixelRatio || 1, W <= 734 ? 3 : 2, Math.sqrt(8e6 / (W * H))) * quality;
    const w = Math.round(W * scale), h = Math.round(H * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    for (const l of layers) {
      const s = getComputedStyle(l.el), i = getComputedStyle(l.img), [ox, oy] = s.transformOrigin.split(' ').map(parseFloat), [px, py] = i.objectPosition.split(' ').map(v => parseFloat(v) / 100), bw = l.el.offsetWidth, bh = l.el.offsetHeight;
      const k = Math.max(bw / l.w, bh / l.h), dw = l.w * k, dh = l.h * k, left = (bw - dw) * px, top = (bh - dh) * py;
      Object.assign(l, {x: l.el.offsetLeft, y: l.el.offsetTop, bw, bh, ox, oy, cut: [-left / dw, -top / dh, (bw - left) / dw, (bh - top) / dh], foot: l.name === 'arch' && s.maskImage !== 'none' && s.maskImage ? .82 : 1});
    }
  }

  const ease = u => 1 - (1 - Math.min(1, Math.max(0, u))) ** 4;
  function draw(now) {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    let coming = false;
    for (const l of layers) {
      if (!l.born) l.born = now;
      const [s = 1, down = 0, o = 1] = want[l.name] || [], [wait, time, below, small] = ENTER[l.name], u = ease((now - l.born) / 1000 / time - wait / time);
      if (u < 1) coming = true;
      const light = o * u; if (light < .004) continue;
      /* its own slow drift, from the middle; then nearer, from the point you fly to */
      let x0 = 0, y0 = 0, x1 = l.bw, y1 = l.bh;
      if (l.drift) { const t = ((air + l.ahead) / l.drift) % 2, f = t > 1 ? 2 - t : t, d = l.way > 0 ? f : 1 - f, z = 1 + .05 * d, tx = (-1.4 + 2.8 * d) / 100 * l.bw; x0 = l.bw * (1 - z) / 2 + tx; x1 = l.bw * (1 + z) / 2 + tx; y0 = l.bh * (1 - z) / 2; y1 = l.bh * (1 + z) / 2; }
      const S = s * (small + (1 - small) * u), dy = l.y + (down + below * (1 - u)) * l.bh;
      gl.uniform4f(at.box, (l.x + l.ox + (x0 - l.ox) * S) / W, (dy + l.oy + (y0 - l.oy) * S) / H, (l.x + l.ox + (x1 - l.ox) * S) / W, (dy + l.oy + (y1 - l.oy) * S) / H);
      gl.uniform4f(at.cut, ...l.cut); gl.uniform1f(at.light, light); gl.uniform1f(at.foot, l.foot);
      gl.bindTexture(gl.TEXTURE_2D, l.pic); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    api.frames++;
    return coming;
  }

  /* Every frame while you scroll or it arrives; its own drift is a third of a pixel a second,
     so twelve pictures a second are more than enough for that. */
  const may = () => api.on && seen && !document.hidden && layers.length;
  function tick(now) {
    if (!may()) { running = false; last = 0; return; }
    const dt = last ? now - last : 16; last = now;
    if (!held) air += Math.min(100, dt) / 1000;
    /* A slow graphics card gets a coarser sky; clouds are soft, so it hardly shows. */
    if (dirty) { slow = dt > 24 ? slow + 1 : Math.max(0, slow - .34); if (slow > 14 && quality > .5) { quality *= .75; slow = 0; place(); } }
    if (dirty || !held && now - drawn > 83) { dirty = false; drawn = now; if (draw(now)) dirty = true; }
    next(null, tick);
  }
  function go() { if (!running && may()) { running = true; next(null, tick); } }

  /* One picture after another, unpacked away from the page, each handed over in a frame of its own. */
  async function load() {
    for (const [name, drift, ahead, way] of PARTS) {
      const el = clouds.querySelector(name === 'arch' ? '.hero-arch' : `.hero-cloud--${name}`), img = el.querySelector('img');
      if (!img.currentSrc) await img.decode().catch(() => {});
      const bits = await createImageBitmap(await (await fetch(img.currentSrc || img.src)).blob(), {premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none'});
      await new Promise(r => requestAnimationFrame(r));
      if (!gl) return;
      const pic = gl.createTexture(), l = {name, el, img, pic, drift, ahead, way, w: bits.width, h: bits.height};
      gl.bindTexture(gl.TEXTURE_2D, pic); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bits); bits.close();
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const wide = el.offsetWidth * Math.min(devicePixelRatio || 1, 3); if (l.w > wide * 1.3) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      layers.push(l); layers.sort((a, b) => PARTS.findIndex(p => p[0] === a.name) - PARTS.findIndex(p => p[0] === b.name)); place(); dirty = true; go();
    }
  }
  function start() {
    if (api.on || calm.matches) return;
    try { if (!open()) return; } catch { return; }
    api.on = true; hero.classList.add('has-gl'); clouds.append(canvas); place();
    load().catch(shut);
  }
  start();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(hero);
  document.addEventListener('visibilitychange', go);
  document.addEventListener('pharmasnap:hold', e => { held = e.detail; });
  calm.addEventListener('change', () => { if (calm.matches && api.on) shut(); else start(); });
  let later = 0;
  if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(later); later = setTimeout(api.measure, 60); }).observe(clouds);
})();
