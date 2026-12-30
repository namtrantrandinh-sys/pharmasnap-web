/* THE PHONE YOU FLY INTO, DRAWN SHARP (founder, 30 Dec 2026).
   Measured on a phone's screen (390 wide, three pixels to a point): the companion was a picture
   960 pixels wide drawn at 1,640, its eyes 384 drawn at 660, and the app's screen 1,206 drawn at
   2,160 while still half there. And a browser may keep the pixels a part had when it was small
   (647 across the whole screen of the phone) and stretch those: iPhones do.
   Here nothing is stretched. While you fly in, the phone, its screen and the companion are
   drawn anew for every frame at the screen's own size, by the graphics card, from the largest
   pictures there are: the app's screen as a phone draws it, 1,206 pixels wide, and the companion
   at 1,920 (img/pals/<key>-z). They are fetched and handed over after the page has loaded,
   while you are still at the top, so nothing is unpacked on the way.

   The phone in the page stays what it is and where it is: hero-app.js moves it as before, and
   it is only hidden while this draws in its place (.has-dive). Without WebGL, under Reduce
   Motion, when saving data, or with the orange orb or a dark one picked, the phone in the page
   is simply shown. hero-app.js says how far you are: pharmaDive.show({size, y, clear, glow}). */
(() => {
  const hero = document.querySelector('.hero--app'), app = hero && hero.querySelector('.hero-app'), phone = hero && hero.querySelector('.hero-phone'), stage = hero && hero.querySelector('.hero-stage');
  const host = hero && hero.querySelector('.hero-pal'), pal = host && host.querySelector('.pal'), home = hero && hero.querySelector('.hero-screen > img'), next = window.pharmaFrame;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!phone || !pal || !home || !next || !window.createImageBitmap || !window.fetch) return;
  const BIG = ['gumdrop', 'frost', 'spark', 'biscuit', 'peppermint'], SCREEN = '/img/app/01-home-pal-1206.webp';
  const saving = navigator.connection && navigator.connection.saveData;
  let canvas, gl, at, W = 0, H = 0, dpr = 1, geo = null, want = null, screen = null, pals = new Map(), lids = {shut: 0, smile: 0}, last = 0, going = false, asked = '';
  const api = window.pharmaDive = {on: false, frames: 0, sizes: {}, show(v) { want = v; draw(performance.now()); }, measure() { geo = null; if (canvas) draw(performance.now()); }};
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), rgb = (hex, a = 1) => [...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), a];

  /* One program: a shape with round corners, filled, ringed or as a soft shadow; or a picture. All
     places are in points of the stage. A picture drawn larger than it is goes through a sharper
     filter than the card's own (Catmull-Rom), one drawn smaller through its smaller copies. */
  const VERT = 'attribute vec2 c;uniform vec4 box;uniform vec2 room;varying highp vec2 p;varying highp vec2 u;void main(){u=c;p=mix(box.xy,box.zw,c);gl_Position=vec4(p.x/room.x*2.-1.,1.-p.y/room.y*2.,0.,1.);}';
  const FRAG = `precision highp float;varying highp vec2 p;varying highp vec2 u;uniform int kind;uniform vec4 shape,hole,tint,tint2,cut;uniform float round,round2,soft,px,light,near;uniform vec2 full;uniform sampler2D pic;
float sd(vec4 b,float r){vec2 q=abs(p-(b.xy+b.zw)*.5)-(b.zw-b.xy)*.5+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float in_(float d){return clamp(.5-d*px,0.,1.);}
vec4 crisp(vec2 uv){vec2 s=uv*full,t=floor(s-.5)+.5,f=s-t,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),c=f*(.5+f*(2.-1.5*f)),d=f*f*(-.5+.5*f),m=b+c,x=(t-1.)/full,y=(t+c/m)/full,z=(t+2.)/full;
 return max(vec4(0.),texture2D(pic,vec2(y.x,x.y))*m.x*a.y+texture2D(pic,vec2(x.x,y.y))*a.x*m.y+texture2D(pic,y)*m.x*m.y+texture2D(pic,vec2(z.x,y.y))*d.x*m.y+texture2D(pic,vec2(y.x,z.y))*m.x*d.y)/(m.x*a.y+a.x*m.y+m.x*m.y+d.x*m.y+m.x*d.y);}
void main(){vec4 o;
 if(kind==0)o=tint*in_(sd(shape,round));
 else if(kind==1)o=tint*(in_(sd(shape,round))*(1.-in_(sd(hole,round2))));
 else if(kind==2){float d=sd(shape,round)/soft;o=tint*(1.-smoothstep(-1.9,1.9,d))*(1.-in_(sd(hole,round2)));}
 else if(kind==4){float d=length((u-vec2(.34,.3))*vec2(1.,1.))/.96;o=mix(tint,tint2,clamp(d/.78,0.,1.))*in_(sd(shape,round));}
 else{vec2 uv=mix(cut.xy,cut.zw,u);o=(near>1.?crisp(uv):texture2D(pic,uv,-.35))*in_(sd(shape,round));}
 gl_FragColor=o*light;}`;
  function open() {
    canvas = document.createElement('canvas'); canvas.className = 'hero-dive'; canvas.setAttribute('aria-hidden', 'true');
    gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'});
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return false;
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const run = gl.createProgram(); gl.attachShader(run, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(run, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(run);
    if (!gl.getProgramParameter(run, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(run); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const c = gl.getAttribLocation(run, 'c'); gl.enableVertexAttribArray(c); gl.vertexAttribPointer(c, 2, gl.FLOAT, false, 0, 0);
    at = {}; for (const n of ['box', 'room', 'kind', 'shape', 'hole', 'tint', 'tint2', 'cut', 'round', 'round2', 'soft', 'px', 'light', 'near', 'full', 'pic']) at[n] = gl.getUniformLocation(run, n);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(at.pic, 0);
    canvas.addEventListener('webglcontextlost', shut);
    return true;
  }
  function shut() { api.on = false; hero.classList.remove('has-dive'); if (canvas) canvas.remove(); canvas = gl = null; screen = null; pals.clear(); }

  /* Where the phone lies in the stage when nothing has moved: its layout, not its moves. */
  function place() {
    W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, W <= 734 ? 3 : 2, Math.sqrt(9e6 / Math.max(1, W * H)));
    const from = el => { let x = 0, y = 0; for (; el && el !== stage; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop; } return [x, y]; };
    const [ax, ay] = from(app), [x, y] = from(phone), w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    canvas.style.cssText = `left:${-ax}px;top:${-ay}px;width:${W}px;height:${H}px`;
    geo = {x, y, w: phone.offsetWidth, h: phone.offsetHeight, o: parseFloat(getComputedStyle(phone).transformOrigin.split(' ')[1]) || phone.offsetHeight / 2};
  }

  const who = () => pal.dataset.pal, ready = () => api.on && screen && pals.get(who()) && !hero.classList.contains('hero--orb');
  function draw(now) {
    if (canvas && want) canvas.style.opacity = want.light;
    if (!want || !ready()) { hero.classList.remove('has-dive'); if (want) fetchPal(); last = 0; return; }
    if (!geo) place();
    const {size: s, y: down, clear, glow} = want, g = geo, hw = g.w, mid = g.x + hw / 2, base = g.y + g.o + down;
    const X = x => mid + (x - hw / 2) * s, Y = y => base + (y - g.o) * s, box = (x, y, w, h, grow = 0) => [X(x - grow), Y(y - grow), X(x + w + grow), Y(y + h + grow)];
    const put = (kind, shape, r, more = {}) => {
      const b = more.box || shape; if (b[2] < 0 || b[3] < 0 || b[0] > W || b[1] > H) return;
      gl.uniform1i(at.kind, kind); gl.uniform4f(at.box, ...b); gl.uniform4f(at.shape, ...shape); gl.uniform1f(at.round, r * s); gl.uniform1f(at.light, more.light ?? 1);
      if (more.hole) { gl.uniform4f(at.hole, ...more.hole); gl.uniform1f(at.round2, (more.r2 ?? r) * s); }
      if (more.tint) { const [R, G, B, A] = more.tint; gl.uniform4f(at.tint, R * A, G * A, B * A, A); }
      if (more.tint2) { const [R, G, B, A] = more.tint2; gl.uniform4f(at.tint2, R * A, G * A, B * A, A); }
      if (more.soft) gl.uniform1f(at.soft, more.soft * s);
      if (more.pic) { gl.bindTexture(gl.TEXTURE_2D, more.pic.t); gl.uniform4f(at.cut, ...more.cut); gl.uniform2f(at.full, more.pic.w, more.pic.h); gl.uniform1f(at.near, (b[2] - b[0]) * dpr / ((more.cut[2] - more.cut[0]) * more.pic.w)); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(at.room, W, H); gl.uniform1f(at.px, dpr);
    const e = hw * .03, all = box(0, 0, hw, g.h), sw = hw - 2 * e, sh = g.h - 2 * e, inner = box(e, e, sw, sh), k = sw / 402, P = (x, y, w, h) => box(e + x * k, e + y * k, w * k, h * k), rs = hw * .148;
    /* its shadow and its glow, then the frame round the screen, which stays a window */
    if (glow > .004) {
      const far = (dx, dy, grow, blur, color, a) => { const f = box(0, dy, hw, g.h, grow), pad = blur * s; put(2, f, Math.max(0, hw * .175 + grow), {box: [f[0] - pad, f[1] - pad, f[2] + pad, f[3] + pad], hole: all, r2: hw * .175, soft: blur / 2, tint: rgb(color, a * glow)}); };
      far(0, 0, -24, 110, '#FF7A1A', .6); far(0, 54, -40, 90, '#0D0420', .95); put(1, box(0, 0, hw, g.h, 1), hw * .175 + 1, {hole: all, r2: hw * .175, tint: rgb('#000000', .3 * glow)});
    }
    put(1, box(e, e, sw, sh, e + 1), rs + e + 1, {hole: inner, r2: rs, tint: rgb('#0F0C16')});
    put(1, inner, rs, {hole: box(e, e, sw, sh, -1), r2: rs - 1, tint: rgb('#FFFFFF', .08)});
    const pic = pals.get(who()), top = pic.w * 1936 / 1920 / pic.h, body = [0, 0, 1, (pic.w - 1) / pic.h]; // the body, a gap, then its three faces
    if (clear > .004) {
      put(3, inner, rs, {pic: screen, cut: [0, 0, 1, sh / sw * screen.w / screen.h], light: clear});
      /* the same companion, small, at the top right */
      const a = P(342, 78.2, 43.8, 43.8), wide = a[2] - a[0], face = getComputedStyle(host).getPropertyValue('--glow').trim();
      const ring = hw * .005 * s; put(0, a.map((v, i) => v + (i < 2 ? -ring : ring)), 21.9 * k + hw * .005, {tint: [1, 1, 1, .85], light: clear});
      const c = /^#[0-9a-f]{6}$/i.test(face) ? rgb(face) : rgb('#85C8F2'), l = rgb('#E9E4FF'), m = c.map((v, i) => i < 3 ? v * .34 + l[i] * .66 : 1);
      put(4, a, 21.9 * k, {tint: [1, 1, 1, .7], tint2: m, light: clear});
      const q = [a[0] - .08 * wide, a[1] - .09 * wide, a[0] + 1.08 * wide, a[1] + 1.07 * wide], Q = (x, y, w, h) => [q[0] + (x - 150 / 960) / .6875 * (q[2] - q[0]), q[1] + (y - 90 / 960) / .6875 * (q[3] - q[1]), q[0] + (x + w - 150 / 960) / .6875 * (q[2] - q[0]), q[1] + (y + h - 90 / 960) / .6875 * (q[3] - q[1])];
      put(3, a, 21.9 * k, {box: Q(0, 0, 1, 1), pic, cut: body, light: clear}); put(3, a, 21.9 * k, {box: Q(.3, .329167, .4, .216667), pic, cut: [0, top, 1 / 3, 1], light: clear});
    }
    put(0, box((hw - hw * .295) / 2, hw * .055, hw * .295, hw * .087), hw * .0435, {tint: rgb('#05040A')});
    /* the companion: its picture, and over it the face it has now; its lids take a blink to close */
    const pb = P(131, 203, 140, 140), pw = pb[2] - pb[0], cl = pal.classList, host_ = host.classList, has = n => cl.contains(n) || host_.contains(n);
    const asleep = has('is-asleep'), happy = has('is-happy') && !asleep, shutting = asleep || has('is-blink') && !happy, dt = last ? Math.min(50, now - last) : 1e3; last = now;
    lids.shut = clamp(lids.shut + clamp((shutting ? 1 : 0) - lids.shut, -dt / 110, dt / 110), 0, 1); lids.smile = clamp(lids.smile + clamp((happy ? 1 : 0) - lids.smile, -dt / 110, dt / 110), 0, 1);
    put(3, pb, 0, {pic, cut: body});
    const mx = parseFloat(host.style.getPropertyValue('--mx')) || 0, my = parseFloat(host.style.getPropertyValue('--my')) || 0, aside = parseFloat(pal.style.getPropertyValue('--aside')) || 1;
    const one = (n, o, ax, ay) => { if (o < .004) return; const x = pb[0] + (.3 + ax * .4) * pw, y = pb[1] + (.329167 + ay * .216667) * pw, f = [x, y, x + .4 * pw, y + .216667 * pw]; put(3, f, 0, {pic, cut: [n / 3 + .0005, top, (n + 1) / 3 - .0005, 1], light: o}); };
    const ax = mx * aside * .099, ay = my * .18, nap = asleep ? .14 : ay; one(0, (1 - lids.shut) * (1 - lids.smile), ax, ay); one(1, lids.shut * (1 - lids.smile), asleep ? 0 : ax, nap); one(2, lids.smile, mx * .042, 0);
    api.frames++; api.sizes = {screen: [Math.round((inner[2] - inner[0]) * dpr), screen.w], pal: [Math.round(pw * dpr), pic.w], face: [Math.round(pw * .4 * dpr), Math.round(pic.w / 3)]};
    hero.classList.add('has-dive');
    if (lids.shut !== (shutting ? 1 : 0) || lids.smile !== (happy ? 1 : 0)) again();
  }
  function again() { if (going) return; going = true; next(null, now => { going = false; if (want) draw(now); }); }
  new MutationObserver(() => { if (want && hero.classList.contains('has-dive')) again(); }).observe(host, {attributes: true, attributeFilter: ['class', 'style']});
  new MutationObserver(() => { if (want) again(); }).observe(pal, {attributes: true, attributeFilter: ['class', 'data-pal']});

  const idle = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, {timeout: 900}) : setTimeout(r, 120));
  async function hand(...files) {
    let bits; for (const f of files) try { const r = await fetch(f); if (r.ok) { bits = await createImageBitmap(await r.blob(), {premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none'}); break; } } catch {}
    if (!bits) throw new Error(files[0]);
    await idle(); await new Promise(r => requestAnimationFrame(r));
    if (!gl) throw new Error('closed');
    const t = gl.createTexture(), w = bits.width, h = bits.height; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bits); bits.close(); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return {t, w, h};
  }
  /* The one that is picked. One at a time stays with the graphics card. */
  async function fetchPal() {
    const key = who(); if (!api.on || asked === key || pals.has(key) || !BIG.includes(key)) return;
    asked = key;
    try { const p = await hand(`/img/pals/${key}-z.avif`, `/img/pals/${key}-z.webp`); if (who() !== key) { gl.deleteTexture(p.t); return; } for (const [k, o] of pals) { gl.deleteTexture(o.t); pals.delete(k); } pals.set(key, p); if (want) again(); } catch {} finally { if (asked === key) asked = ''; }
  }
  async function start() {
    if (api.on || calm.matches || !hero.classList.contains('is-stage')) return;
    if (saving) return;
    /* the phone in the page takes the larger picture too, for when the orange orb is on it */
    try { if (!open()) { home.sizes = '402px'; return; } } catch { home.sizes = '402px'; return; }
    api.on = true; app.append(canvas); place();
    try { await fetchPal(); screen = await hand(SCREEN); if (want) again(); } catch { shut(); home.sizes = '402px'; }
  }
  const begin = () => setTimeout(() => idle().then(start), 700);
  if (document.readyState === 'complete') begin(); else addEventListener('load', begin, {once: true});
  document.addEventListener('pharmasnap:pal', () => { if (hero.classList.contains('hero--orb')) home.sizes = '402px'; fetchPal(); });
  calm.addEventListener('change', () => { if (calm.matches) shut(); else start(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => api.measure()).observe(stage);
})();
