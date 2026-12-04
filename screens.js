/* THE PHONE SCREENS, LIVE (founder, 5 Dec 2026: "update phone screen for website,
   include animation in there if we can. for example journal shows the written
   patterns on screen from orb changing to the written pattern with words coming up
   on screen").

   Each feature card's phone holds a picture (img/screens/*-660.webp). Those pictures
   were drawn from one HTML page of generic app screens (side-session notes,
   functions-calm-20261204-sources/screens/generic.html). This file draws the same
   screens in HTML, over the picture, and plays each one when its card arrives and
   enough of the screen shows to be seen: the orb listens and your words come up, the
   allergens tick, the pins drop, the dose is marked Taken, and so on. Tap a screen to
   play it again. The Journal has its own
   film (journal.js) and is left as it is.

   🚨 Progressive only. Without this file, without the Web Animations API or Shadow
   DOM, or under Reduce Motion, the pictures stay and nothing moves. The picture stays
   in the page under the drawn screen (opacity 0), so screen readers still read its
   description; the drawn screen is aria-hidden. NO NEW CLAIMS: every word on a drawn
   screen is already on its picture, apart from the sample words typed into a search
   or question box (a question from the Saved chats picture, "Vitamin D" from the
   Price compare picture, and "food" from that same question).

   🚨 Each screen sits in its own shadow root, so the page's styles and the screens'
   styles never meet. Sizes are the app's points (402 x 874); the screen is scaled
   to the phone's width (--k, from a ResizeObserver).

   Timing: one clock per screen. Every moving part is ONE animation over the screen's
   whole run (keyframes at ms marks, fill forwards), so nothing stacks or fights, and
   cancelling a run puts the finished screen back. */
(() => {
  const motion = window.matchMedia && matchMedia('(prefers-reduced-motion: no-preference)');
  const sec = document.getElementById('features');
  if (!motion || !sec || !Element.prototype.animate || !Element.prototype.attachShadow || !('ResizeObserver' in window) || !('MutationObserver' in window)) return;

  /* ── The look: generic.html's styles, as they were when the pictures were made. ── */
  const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.screen { --ink: #22183A; --muted: #6F6688; --line: #E9E3F5; --orange: #F26B1D; --orange2: #FF8A3D; --tint: #FFEBDD; --lav: #EEEAFE; --card: #FFFFFF;
  position: absolute; left: 0; top: 0; width: 402px; height: 874px; overflow: hidden; transform-origin: 0 0; transform: scale(var(--k, 1));
  background: radial-gradient(130% 55% at 0% 0%, #FFE2CC 0%, #FFE2CC00 62%), radial-gradient(120% 70% at 100% 34%, #E9E3FF 0%, #E9E3FF00 66%), #FBFAFF;
  font-family: "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; color: var(--ink); line-height: normal; text-align: left;
  letter-spacing: -.01em; -webkit-font-smoothing: antialiased; -webkit-user-select: none; user-select: none; }
.sb { position: absolute; z-index: 2; left: 0; right: 0; top: 0; height: 54px; }
.sb .t { position: absolute; left: 50px; top: 17px; font-size: 17px; font-weight: 600; letter-spacing: -.02em; }
.sb svg { position: absolute; top: 20px; }
.pad { position: absolute; left: 22px; right: 22px; top: 62px; }
.row { display: flex; align-items: center; justify-content: space-between; }
.who { display: flex; align-items: center; gap: 9px; font-size: 15px; font-weight: 560; }
.round { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: #FFFFFFCC; box-shadow: inset 0 0 0 1.5px var(--line); }
.round svg { width: 20px; height: 20px; stroke: var(--ink); fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
h1 { margin: 30px 0 0; font-size: 38px; line-height: 1.02; font-weight: 520; letter-spacing: -.045em; }
h1.sm { font-size: 34px; }
.sub { margin: 12px 0 0; font-size: 15.5px; line-height: 1.4; color: var(--muted); }
.btn { position: relative; display: flex; align-items: center; justify-content: center; height: 56px; border-radius: 18px; font-size: 17px; font-weight: 600; letter-spacing: -.015em; }
.btn.o { background: linear-gradient(180deg, var(--orange2), var(--orange)); color: #fff; box-shadow: 0 10px 22px -12px #F26B1DAA, inset 0 1px 0 #FFFFFF55; }
.btn.l { background: #fff; color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--line); }
.card { background: var(--card); border-radius: 22px; box-shadow: 0 14px 30px -22px #3A2A7A55, inset 0 0 0 1px var(--line); }
.chip { position: relative; display: inline-flex; align-items: center; gap: 7px; height: 42px; padding: 0 16px; border-radius: 14px; background: #fff; box-shadow: inset 0 0 0 1.5px var(--line); font-size: 16px; font-weight: 520; }
.chip.on { background: var(--tint); color: #A43F00; box-shadow: inset 0 0 0 1.5px #F7B48A; }
.chip.dark { background: var(--ink); color: #fff; box-shadow: none; }
.ic { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: var(--lav); flex: none; }
.ic svg { width: 22px; height: 22px; stroke: #4B3FA8; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.ic.or { background: var(--tint); } .ic.or svg { stroke: #C4520C; }
.li { position: relative; display: flex; align-items: center; gap: 14px; padding: 14px 16px; }
.li + .li { border-top: 1px solid var(--line); }
.li b { display: block; font-size: 16.5px; font-weight: 580; letter-spacing: -.02em; }
.li small { display: block; margin-top: 3px; font-size: 13.5px; color: var(--muted); }
.li .end { margin-left: auto; font-size: 16px; font-weight: 600; }
.pill { position: relative; display: inline-flex; align-items: center; height: 28px; padding: 0 11px; border-radius: 99px; font-size: 12.5px; font-weight: 600; background: var(--lav); color: #4B3FA8; }
.pill.or { background: var(--tint); color: #A43F00; }
.orb { position: relative; display: inline-block; flex: none; background: url("/img/orb-idle.png") center / contain no-repeat; }
.orb i { position: absolute; top: 44%; width: 6.6%; height: 10.5%; border-radius: 50%; background: radial-gradient(circle at 64% 26%, #fff 0 20%, #fff0 22%), #24120A; }
.orb i:first-child { left: 39%; } .orb i:last-child { right: 39%; }
.pin { position: absolute; width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(180deg, #FF8A3D, #F26B1D); box-shadow: 0 6px 12px -4px #A43F0088, 0 0 0 3px #fff; }
.pin::before, .pin::after { content: ""; position: absolute; left: 50%; top: 50%; background: #fff; border-radius: 1px; translate: -50% -50%; }
.pin::before { width: 14px; height: 4px; } .pin::after { width: 4px; height: 14px; }
/* The moving parts. */
.swap { display: inline-grid; } .swap > span { grid-area: 1 / 1; text-align: center; }
.swap > .was { opacity: 0; }
.ck { white-space: pre; }
.field { position: relative; flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; }
.typed { position: absolute; left: 0; top: 50%; translate: 0 -50%; color: var(--ink); white-space: nowrap; }
.typed .w, .typed .ch { display: inline-block; opacity: 0; }
.mic path { transform-box: fill-box; transform-origin: center; }
.heard { position: absolute; left: 0; right: 0; top: 0; color: var(--ink); font-size: 17px; font-weight: 520; letter-spacing: -.02em; }
.heard .w { display: inline-block; opacity: 0; }
.wave { position: absolute; left: 50%; top: 50%; width: 190px; height: 190px; margin: -95px 0 0 -95px; border-radius: 50%; box-shadow: 0 0 0 2px #FFB27A; opacity: 0; }
.tap { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; background: #22183A24; box-shadow: 0 0 0 2px #FFFFFFB3; opacity: 0; pointer-events: none; }
.pulse { position: absolute; inset: -6px; border-radius: 50%; background: #3A7BF233; opacity: 0; }
.shine { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
.shine i { position: absolute; top: 0; bottom: 0; left: -40%; width: 40%; background: linear-gradient(100deg, #FFFFFF00, #FFFFFF73, #FFFFFF00); }
.bars rect { transform-box: fill-box; transform-origin: 50% 100%; }
.mark, .avg { transform-box: fill-box; }
.mark { transform-origin: 50% 0; } .avg { transform-origin: 0 50%; }
`;

  const SB = `<div class="sb"><span class="t">9:41</span>
<svg style="right:84px" width="19" height="12" viewBox="0 0 19 12"><rect x="0" y="8" width="3.2" height="4" rx="1" fill="#22183A"/><rect x="5" y="5.5" width="3.2" height="6.5" rx="1" fill="#22183A"/><rect x="10" y="3" width="3.2" height="9" rx="1" fill="#22183A"/><rect x="15" y="0" width="3.2" height="12" rx="1" fill="#22183A"/></svg>
<svg style="right:60px" width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 11.5 6 8.6a3.6 3.6 0 0 1 5 0Z" fill="#22183A"/><path d="M3.6 6.2a7 7 0 0 1 9.8 0" stroke="#22183A" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M1 3.5a10.8 10.8 0 0 1 15 0" stroke="#22183A" stroke-width="1.9" fill="none" stroke-linecap="round"/></svg>
<svg style="right:22px" width="29" height="13" viewBox="0 0 29 13"><rect x=".7" y=".7" width="24" height="11.6" rx="3.6" fill="none" stroke="#22183A" stroke-opacity=".4" stroke-width="1.2"/><rect x="2.4" y="2.4" width="18" height="8.2" rx="2.2" fill="#22183A"/><path d="M26.6 4.6v3.8c.8-.3 1.3-1.1 1.3-1.9s-.5-1.6-1.3-1.9Z" fill="#22183A" fill-opacity=".5"/></svg></div>`;
  const PERSON = '<span class="round"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></span>';
  const BACK = '<span class="round"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></span>';
  const CAPSULE = '<svg viewBox="0 0 24 24"><g transform="rotate(-45 12 12)"><rect x="2.5" y="8" width="19" height="8" rx="4"/><path d="M12 8v8"/></g></svg>';
  const CROSS = '<span class="ic or"><svg viewBox="0 0 24 24"><path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/></svg></span>';
  const CHAT = '<span class="ic"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg></span>';
  const SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6F6688" stroke-width="2" stroke-linecap="round" style="flex:none"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
  const words = text => text.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
  const letters = text => [...text].map(c => `<span class="ch">${c}</span>`).join('');
  const TAP = '<i class="tap"></i>';

  /* ── The screens: generic.html's markup, with the moving parts marked. ── */
  const SCREENS = {
    'voice-questions': {D: 4600, html: `<div class="pad">
  <div class="row"><span class="who"><span class="orb" style="width:30px;height:30px"><i></i><i></i></span>PharmaSNAP AI</span>${PERSON}</div>
  <h1>What would you like to understand?</h1>
  <div style="position:relative"><p class="sub hint">Ask about a medicine, a script or a health report.</p><p class="sub heard">${words('Can I take this with food?')}</p></div>
  <div style="position:relative;height:300px;display:grid;place-items:center;margin-top:8px">
    <div class="glow" style="position:absolute;width:250px;height:250px;border-radius:50%;background:radial-gradient(closest-side,#FFB27A66,#FFB27A00)"></div>
    <i class="wave"></i><i class="wave"></i>
    <span class="orb big" style="width:190px;height:190px"><i></i><i></i></span>
  </div>
  <div class="card" style="display:flex;align-items:center;gap:10px;height:62px;padding:0 9px 0 20px;border-radius:31px">
    <span class="field" style="font-size:16.5px;color:var(--muted)"><span class="ph">Ask a question…</span><span class="typed">${words('Can I take this with food?')}</span></span>
    <span class="mic" style="position:relative;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:linear-gradient(180deg,#FF8A3D,#F26B1D)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v4"/><path d="M8 7v10"/><path d="M12 4v16"/><path d="M16 7v10"/><path d="M20 10v4"/></svg>${TAP}</span>
  </div>
  <p class="sub" style="text-align:center;font-size:14px">Type or speak. Ask follow-up questions any time.</p>
</div>`},
    'ingredients': {D: 3600, html: `<div class="pad">
  <div class="row">${BACK}${PERSON}</div>
  <h1>What do you avoid?</h1>
  <p class="sub">Choose one or more. You get a result for each.</p>
  <div class="card li med" style="margin-top:22px"><span class="ic or">${CAPSULE}</span><span><small style="margin:0 0 2px">Medicine</small><b>Vitamin D 1000 IU capsule</b></span></div>
  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:22px">
    <span class="chip on pick"><span><span class="ck">✓ </span>Gluten</span>${TAP}</span><span class="chip on pick"><span><span class="ck">✓ </span>Lactose</span>${TAP}</span><span class="chip">Gelatin</span><span class="chip">Vegan</span><span class="chip">Other allergens</span>
  </div>
  <div class="btn o go swap" style="margin-top:28px;display:grid;place-items:center"><span class="now">Check 2 concerns</span><span class="was">Check 1 concern</span>${TAP}</div>
  <p class="sub" style="text-align:center;font-size:13.5px">Answers need evidence for this exact product.</p>
</div>`},
    'nearby-products': {D: 3900, html: `<div class="pad">
  <div class="row" style="gap:10px"><span class="card" style="flex:1;display:flex;align-items:center;gap:10px;height:46px;padding:0 16px;border-radius:23px;font-size:15.5px;color:var(--muted)">${SEARCH}<span class="field"><span class="ph">Search medicines</span><span class="typed">${words('Vitamin D')}</span></span></span>${PERSON}</div>
  <div class="card" style="position:relative;height:236px;margin-top:16px;overflow:hidden;border-radius:24px;background:#F4EFE7">
    <svg width="358" height="236" viewBox="0 0 358 236" style="position:absolute;inset:0">
      <path d="M0 150 C 80 130, 140 175, 220 150 S 330 120, 358 132 V 236 H 0Z" fill="#DCEBFA"/>
      <ellipse cx="292" cy="54" rx="58" ry="34" fill="#DCEFD9"/>
      <g stroke="#FFFFFF" stroke-width="9" fill="none" stroke-linecap="round"><path d="M-10 92 L 370 70"/><path d="M120 -10 L 150 250"/><path d="M250 -10 L 230 250"/><path d="M-10 30 L 370 14"/></g>
      <g stroke="#FFFFFF" stroke-width="4" fill="none"><path d="M60 -10 L 76 250"/><path d="M-10 196 L 370 182"/><path d="M310 -10 L 296 250"/></g>
    </svg>
    <span class="me" style="position:absolute;left:162px;top:104px;width:22px;height:22px;border-radius:50%;background:#3A7BF2;box-shadow:0 0 0 6px #3A7BF233,0 0 0 2px #fff inset"><i class="pulse"></i></span>
    <span class="pin" style="left:78px;top:52px"></span><span class="pin" style="left:226px;top:118px"></span><span class="pin" style="left:108px;top:150px"></span><span class="pin" style="left:262px;top:36px"></span>
  </div>
  <h1 class="sm" style="margin-top:22px">Pharmacies near you</h1>
  <div style="display:flex;gap:10px;margin-top:14px"><span class="chip dark sort"><span><span class="ck">✓ </span>Cheapest</span>${TAP}</span><span class="chip">Nearest</span></div>
  <div class="card" style="margin-top:16px">
    <div class="li">${CROSS}<span><b>Station Pharmacy</b><small>1.2 km · listed online</small></span><span class="end">$9.49</span></div>
    <div class="li">${CROSS}<span><b>Village Pharmacy</b><small>2.6 km · listed online</small></span><span class="end">$10.99</span></div>
  </div>
</div>`},
    'medicine-reminders': {D: 3700, html: `<div class="pad">
  <div class="row"><span class="who"><span class="orb" style="width:30px;height:30px"><i></i><i></i></span>Reminder</span><span class="round"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></span></div>
  <div class="clock" style="margin-top:34px;font-size:84px;line-height:.9;font-weight:450;letter-spacing:-.06em"><span class="d" style="display:inline-block">8</span><span class="d" style="display:inline-block">:</span><span class="d" style="display:inline-block">0</span><span class="d" style="display:inline-block">0</span><span class="am" style="display:inline-block;font-size:30px;letter-spacing:-.02em;margin-left:8px;color:var(--muted)">am</span></div>
  <h1 class="sm" style="margin-top:18px">Time for your medicine</h1>
  <div class="card li dose" style="margin-top:26px;padding:16px 18px"><span class="ic or">${CAPSULE}</span><span><b>Vitamin D</b><small>1000 IU capsule</small></span><span class="pill or swap due" style="margin-left:auto"><span class="now">Due now</span><span class="was">Taken</span></span></div>
  <div class="btn o taken" style="margin-top:22px">Taken${TAP}</div>
  <div class="btn l" style="margin-top:12px">Not now</div>
  <p class="sub" style="text-align:center;font-size:13.5px">You choose the times.</p>
</div>`},
    'save-medicines': {D: 3500, html: `<div class="pad">
  <div class="row"><span style="font-size:15px;font-weight:560;color:var(--muted)">Cabinet</span>${PERSON}</div>
  <h1 style="margin-top:14px">My medicines</h1>
  <p class="sub">With reminders and a Taken button for each dose.</p>
  <div class="btn o add" style="margin-top:22px;gap:10px"><span style="font-size:26px;font-weight:400;margin-top:-3px">+</span>Add medicine or vitamin<span class="shine"><i></i></span></div>
  <div class="card" style="margin-top:18px">
    <div class="li"><span class="ic or">${CAPSULE}</span><span><b>Vitamin D</b><small>1000 IU capsule</small></span><span class="pill swap dose" style="margin-left:auto"><span class="now">Taken today</span><span class="was">8:00 am</span>${TAP}</span></div>
    <div class="li"><span class="ic"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4v16"/></svg></span><span><b>Paracetamol</b><small>500 mg tablet</small></span><span class="pill" style="margin-left:auto">When needed</span></div>
    <div class="li"><span class="ic">${CAPSULE}</span><span><b>Fish oil</b><small>1000 mg capsule</small></span><span class="pill or" style="margin-left:auto">8:00 pm</span></div>
  </div>
</div>`},
    'saved-chats': {D: 4600, html: `<div class="pad">
  <div class="row">${BACK}<span class="chip" style="background:linear-gradient(180deg,#FF8A3D,#F26B1D);color:#fff;box-shadow:none;border-radius:21px">New chat</span></div>
  <h1>Saved chats</h1>
  <p class="sub">Questions, answers and sources, saved privately to your account.</p>
  <div class="card find" style="position:relative;display:flex;align-items:center;gap:10px;height:48px;margin-top:20px;padding:0 16px;border-radius:16px;font-size:15.5px;color:var(--muted)">${SEARCH}<span class="field"><span class="ph">Search chat titles</span><span class="typed">${letters('food')}</span></span>${TAP}</div>
  <div class="card" style="margin-top:14px">
    <div class="li">${CHAT}<span><b>What helps a sore throat?</b><small>Today, 9:12 am</small></span></div>
    <div class="li hit">${CHAT}<span><b>Can I take this with food?</b><small>Yesterday</small></span></div>
    <div class="li">${CHAT}<span><b>Does this contain gluten?</b><small>Monday</small></span></div>
    <div class="li">${CHAT}<span><b>How should I store this?</b><small>Last week</small></span></div>
  </div>
</div>`},
    'health-details': {D: 3400, html: `<div class="pad">
  <div class="row"><span style="font-size:15px;font-weight:560;color:var(--muted)">Health</span><span style="display:flex;gap:10px"><span class="chip" style="background:linear-gradient(180deg,#FF8A3D,#F26B1D);color:#fff;box-shadow:none;border-radius:21px;height:40px">+ Add</span>${PERSON}</span></div>
  <h1 style="margin-top:14px">My health</h1>
  <p class="sub">Your allergies, conditions and medicines, kept in one place.</p>
  <div class="card" style="margin-top:20px;padding:16px">
    <div style="display:flex;align-items:center;gap:12px"><span class="orb" style="width:40px;height:40px"><i></i><i></i></span><span><b style="display:block;font-size:17px;font-weight:600;letter-spacing:-.02em">I check these first</b><small style="display:block;margin-top:2px;font-size:13.5px;color:var(--muted)">Before every answer about a medicine</small></span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px">
      <div class="tile" style="padding:14px;border-radius:18px;background:#FFE4EC"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:14.5px;font-weight:600;color:#A3264F">Allergies</b><span class="n" style="display:inline-block;font-size:26px;font-weight:600;color:#A3264F">1</span></div><span class="chip" style="height:34px;margin-top:10px;font-size:14px;padding:0 12px">Penicillin</span></div>
      <div class="tile" style="padding:14px;border-radius:18px;background:#F1EEFF"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:14.5px;font-weight:600;color:#4B3FA8">Conditions</b><span class="n" style="display:inline-block;font-size:26px;font-weight:600;color:#4B3FA8">1</span></div><span class="chip" style="height:34px;margin-top:10px;font-size:14px;padding:0 12px">Asthma</span></div>
    </div>
    <div class="tile" style="margin-top:10px;padding:14px;border-radius:18px;background:#FFF1E6"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:14.5px;font-weight:600;color:#A43F00">Taking now</b><span class="n" style="display:inline-block;font-size:26px;font-weight:600;color:#A43F00">2</span></div><div style="display:flex;gap:8px;margin-top:10px"><span class="chip" style="height:34px;font-size:14px;padding:0 12px">Vitamin D</span><span class="chip" style="height:34px;font-size:14px;padding:0 12px">Paracetamol</span></div></div>
  </div>
</div>`},
    'apple-health': {D: 3800, html: `<div class="pad">
  <div class="row">${BACK}<span class="pill" style="height:36px;padding:0 15px;font-size:14px">Read only</span></div>
  <h1 style="margin-top:22px">Your readings</h1>
  <p class="sub">From Apple Health, beside your medicines.</p>
  <div class="card" style="margin-top:20px;padding:18px 18px 16px">
    <div class="row" style="align-items:flex-start"><span><b style="display:block;font-size:17.5px;font-weight:600;letter-spacing:-.02em">Sleep</b><small style="display:block;margin-top:3px;font-size:13px;color:var(--muted)">From Apple Watch, last 7 days</small></span><span class="sum" style="text-align:right"><b style="display:block;font-size:24px;line-height:1.1;font-weight:600;letter-spacing:-.035em">7 h 5 m</b><small style="display:block;margin-top:2px;font-size:12.5px;color:var(--muted)">average</small></span></div>
    <svg width="322" height="138" viewBox="0 0 322 138" style="display:block;margin-top:14px;overflow:visible">
      <path d="M0 116.5H322" stroke="#E9E3F5" stroke-width="1"/>
      <path class="avg" d="M0 56.2H322" stroke="#B9B2D6" stroke-width="1.5" stroke-dasharray="3 5"/>
      <g class="bars" fill="#9A92E3">
        <rect x="14" y="55" width="22" height="61.5" rx="7"/>
        <rect x="61" y="80" width="22" height="36.5" rx="7"/>
        <rect x="108" y="40" width="22" height="76.5" rx="7"/>
        <rect x="155" y="60" width="22" height="56.5" rx="7"/>
        <rect x="202" y="70" width="22" height="46.5" rx="7"/>
        <rect x="249" y="35" width="22" height="81.5" rx="7"/>
        <rect x="296" y="50" width="22" height="66.5" rx="7" fill="#7C72D8"/>
      </g>
      <path class="mark" d="M166 14V116" stroke="#F26B1D" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>
      <circle class="dot" cx="166" cy="9" r="5" fill="#F26B1D"/>
    </svg>
    <div style="display:grid;grid-template-columns:repeat(7,47px);margin-top:6px;font-size:12px;font-weight:560;color:var(--muted);text-align:center"><span>S</span><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span></div>
    <div class="legend" style="display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13.5px;color:var(--ink)"><span style="width:18px;border-top:2px dashed #F26B1D;flex:none"></span>Vitamin D 1000 IU capsule, started Tue 1 Dec</div>
  </div>
  <div class="btn l" style="margin-top:14px;gap:9px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#22183A" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>Ask about this</div>
  <div class="card li heart" style="margin-top:14px"><span class="ic"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></span><span><b>Resting heart rate</b><small>From Apple Watch, last 7 days</small></span><span class="end">58 bpm</span></div>
</div>`},
  };

  /* ── The moves. ── */
  const EASE = 'cubic-bezier(.2, .7, .2, 1)', SPRING = 'cubic-bezier(.3, 1.4, .5, 1)', INOUT = 'ease-in-out';
  const hidden = (y = 14) => ({opacity: 0, transform: `translateY(${y}px)`});
  const shown = {opacity: 1, transform: 'none'};
  const OFF = {backgroundColor: '#FFFFFF', color: '#22183A', boxShadow: 'inset 0 0 0 1.5px #E9E3F5'};

  // One animation per moving part over the screen's whole run: marks are [ms, keyframe, easing to the next].
  const track = (run, D, el, marks) => {
    if (!el) return;
    const frames = marks.map(([ms, kf, easing]) => ({...kf, offset: Math.max(0, Math.min(1, ms / D)), ...(easing ? {easing} : {})}));
    if (frames[0].offset > 0) frames.unshift({...frames[0], offset: 0});
    if (frames[frames.length - 1].offset < 1) frames.push({...frames[frames.length - 1], offset: 1, easing: 'linear'});
    run.push(el.animate(frames, {duration: D, fill: 'forwards'}));
  };
  const tapAt = (run, D, el, ms) => track(run, D, el, [[ms - 1, {opacity: 0, transform: 'scale(1.6)'}, EASE], [ms + 170, {opacity: 1, transform: 'scale(1)'}, INOUT], [ms + 300, {opacity: 1, transform: 'scale(.86)'}, EASE], [ms + 560, {opacity: 0, transform: 'scale(1.3)'}]]);
  const press = (run, D, el, ms) => track(run, D, el, [[ms, {transform: 'none'}, INOUT], [ms + 140, {transform: 'scale(.96)'}, SPRING], [ms + 420, {transform: 'none'}]]);
  const arrive = (run, D, el, ms, y = 14, dur = 520) => track(run, D, el, [[ms, hidden(y), EASE], [ms + dur, shown]]);
  const pop = (run, D, el, ms, dur = 420) => track(run, D, el, [[ms, {opacity: 0, transform: 'translateY(5px) scale(.6)'}, EASE], [ms + dur * .6, {opacity: 1, transform: 'translateY(-1px) scale(1.08)'}, INOUT], [ms + dur, shown]]);
  const blink = (run, D, orb, ms) => orb && orb.querySelectorAll('i').forEach(i => track(run, D, i, [[ms, {transform: 'none'}, INOUT], [ms + 90, {transform: 'scaleY(.1)'}, INOUT], [ms + 200, {transform: 'none'}]]));
  // A chip, pill or label going from one look to another at ms.
  const turn = (run, D, el, ms, from, to, dur = 240) => track(run, D, el, [[ms, from, EASE], [ms + dur, to]]);
  // The check mark grows in front of the word (font-size, so the word slides over as in the app).
  const check = (run, D, ck, ms) => track(run, D, ck, [[ms, {fontSize: '0px', opacity: 0}, EASE], [ms + 260, {fontSize: '16px', opacity: 1}]]);
  // Words or letters coming up in a box, the box's hint going first.
  const type = (run, D, root, ms, step) => {
    track(run, D, root.querySelector('.ph'), [[ms, {opacity: 1}], [ms + 160, {opacity: 0}]]);
    root.querySelectorAll('.typed > span').forEach((w, i) => pop(run, D, w, ms + 120 + i * step, 360));
  };

  const PLAYS = {
    'voice-questions'(run, D, $, $$) {
      const orb = $('.orb.big');
      track(run, D, orb, [[0, {opacity: 0, transform: 'scale(.82)'}, EASE], [460, {opacity: 1, transform: 'scale(1.04)'}, INOUT], [700, shown], [3900, shown, INOUT], [4150, {opacity: 1, transform: 'translateY(-6px) scale(1.05)'}, INOUT], [4450, shown]]);
      track(run, D, $('.glow'), [[100, {opacity: 0, transform: 'scale(.7)'}, EASE], [1000, shown], [1500, shown, INOUT], [2200, {opacity: 1, transform: 'scale(1.12)'}, INOUT], [2900, shown, INOUT], [3600, {opacity: 1, transform: 'scale(1.12)'}, INOUT], [4300, shown]]);
      blink(run, D, orb, 1000);
      tapAt(run, D, $('.mic .tap'), 1200);
      // It listens: rings go out from the sphere while your words come up where the hint was.
      $$('.wave').forEach((w, i) => {
        const marks = [[1300 + i * 380, {opacity: 0, transform: 'scale(1)'}]];
        for (let t = 1300 + i * 380; t < 3300; t += 760) marks.push([t + 1, {opacity: .7, transform: 'scale(1)'}, 'ease-out'], [t + 740, {opacity: 0, transform: 'scale(1.55)'}]);
        track(run, D, w, marks);
      });
      track(run, D, $('.hint'), [[1350, {opacity: 1}], [1550, {opacity: 0}]]);
      $$('.heard .w').forEach((w, i) => pop(run, D, w, 1500 + i * 300, 380));
      // The mic's bars move with the voice while the words come up.
      $$('.mic path').forEach((p, i) => {
        const marks = [[1350, {transform: 'none'}, INOUT]];
        for (let t = 1350, k = 0; t < 3500; t += 170, k++) marks.push([t + 85, {transform: `scaleY(${[.4, 1.25, .6, 1.1, .5][(i + k) % 5]})`}, INOUT]);
        marks.push([3640, {transform: 'none'}]);
        track(run, D, p, marks);
      });
      type(run, D, $('.field'), 1500, 300); // the box, on screens tall enough to show it
    },
    'ingredients'(run, D, $, $$) {
      arrive(run, D, $('.med'), 100);
      $$('.pick').forEach((chip, i) => {
        const at = 760 + i * 780;
        tapAt(run, D, chip.querySelector('.tap'), at - 140);
        turn(run, D, chip, at, OFF, {backgroundColor: '#FFEBDD', color: '#A43F00', boxShadow: 'inset 0 0 0 1.5px #F7B48A'});
        check(run, D, chip.querySelector('.ck'), at);
      });
      // The button comes once a concern is chosen and counts them.
      const go = $('.go');
      track(run, D, go, [[760, {opacity: 0, transform: 'translateY(8px) scale(.96)'}, EASE], [1180, shown], [2560, shown, INOUT], [2700, {opacity: 1, transform: 'scale(.96)'}, SPRING], [3000, shown]]);
      track(run, D, go.querySelector('.was'), [[1540, {opacity: 1}], [1700, {opacity: 0}]]);
      track(run, D, go.querySelector('.now'), [[1540, {opacity: 0}], [1700, {opacity: 1}]]);
      tapAt(run, D, go.querySelector('.tap'), 2560);
    },
    'nearby-products'(run, D, $, $$) {
      type(run, D, $('.field'), 250, 330);
      track(run, D, $('.pulse'), [[1000, {opacity: 0, transform: 'scale(.6)'}], [1001, {opacity: .9, transform: 'scale(.6)'}, 'ease-out'], [2000, {opacity: 0, transform: 'scale(2.4)'}], [2001, {opacity: .9, transform: 'scale(.6)'}, 'ease-out'], [3000, {opacity: 0, transform: 'scale(2.4)'}]]);
      $$('.pin').forEach((pin, i) => track(run, D, pin, [[1050 + i * 150, {opacity: 0, transform: 'translateY(-28px)'}, 'cubic-bezier(.5, 0, .9, .5)'], [1050 + i * 150 + 300, {opacity: 1, transform: 'translateY(3px)'}, 'ease-out'], [1050 + i * 150 + 460, shown]]));
      const sort = $('.sort');
      tapAt(run, D, sort.querySelector('.tap'), 2000);
      turn(run, D, sort, 2140, OFF, {backgroundColor: '#22183A', color: '#FFFFFF', boxShadow: 'inset 0 0 0 0px #E9E3F5'});
      check(run, D, sort.querySelector('.ck'), 2140);
      $$('.li').forEach((li, i) => arrive(run, D, li, 2420 + i * 170));
    },
    'medicine-reminders'(run, D, $, $$) {
      $$('.clock .d').forEach((d, i) => track(run, D, d, [[80 + i * 80, {opacity: 0, transform: 'translateY(30px)'}, EASE], [80 + i * 80 + 520, shown]]));
      arrive(run, D, $('.am'), 460, 8);
      arrive(run, D, $('h1'), 560);
      arrive(run, D, $('.dose'), 720);
      const due = $('.due');
      track(run, D, due, [[1300, {transform: 'none', backgroundColor: '#FFEBDD', color: '#A43F00'}, INOUT], [1450, {transform: 'scale(1.1)', backgroundColor: '#FFEBDD', color: '#A43F00'}, INOUT], [1600, {transform: 'none', backgroundColor: '#FFEBDD', color: '#A43F00'}, INOUT], [1750, {transform: 'scale(1.1)', backgroundColor: '#FFEBDD', color: '#A43F00'}, INOUT], [1900, {transform: 'none', backgroundColor: '#FFEBDD', color: '#A43F00'}], [2520, {transform: 'none', backgroundColor: '#FFEBDD', color: '#A43F00'}, EASE], [2760, {transform: 'none', backgroundColor: '#EEEAFE', color: '#4B3FA8'}]]);
      track(run, D, due.querySelector('.now'), [[2520, {opacity: 1}], [2700, {opacity: 0}]]);
      track(run, D, due.querySelector('.was'), [[2520, {opacity: 0}], [2700, {opacity: 1}]]);
      tapAt(run, D, $('.taken .tap'), 2200);
      press(run, D, $('.taken'), 2280);
    },
    'save-medicines'(run, D, $, $$) {
      arrive(run, D, $('.add'), 60, 10);
      $$('.li').forEach((li, i) => arrive(run, D, li, 280 + i * 140));
      track(run, D, $('.shine i'), [[900, {transform: 'none'}, INOUT], [1700, {transform: 'translateX(360%)'}]]);
      const dose = $('.dose');
      tapAt(run, D, dose.querySelector('.tap'), 1900);
      turn(run, D, dose, 2050, {backgroundColor: '#FFEBDD', color: '#A43F00'}, {backgroundColor: '#EEEAFE', color: '#4B3FA8'});
      track(run, D, dose.querySelector('.was'), [[2050, {opacity: 1}], [2230, {opacity: 0}]]);
      track(run, D, dose.querySelector('.now'), [[2050, {opacity: 0, transform: 'scale(.8)'}, SPRING], [2330, shown]]);
    },
    'saved-chats'(run, D, $, $$) {
      // The chats come in; "food" is typed and the one that matches stays lit while
      // the rest step back; then the search clears and they all come back.
      $$('.li').forEach((li, i) => {
        const at = 80 + i * 110;
        if (li.classList.contains('hit')) {
          arrive(run, D, li, at);
          track(run, D, li, [[1700, {backgroundColor: '#FFF1E600'}, EASE], [1900, {backgroundColor: '#FFF1E6'}], [3500, {backgroundColor: '#FFF1E6'}, EASE], [3800, {backgroundColor: '#FFF1E600'}]]);
        } else track(run, D, li, [[at, hidden(), EASE], [at + 520, shown], [1700, shown, EASE], [1900, {opacity: .28, transform: 'none'}], [3500, {opacity: .28, transform: 'none'}, EASE], [3800, shown]]);
      });
      tapAt(run, D, $('.find .tap'), 900);
      const field = $('.field');
      track(run, D, field.querySelector('.ph'), [[1050, {opacity: 1}], [1210, {opacity: 0}], [3500, {opacity: 0}], [3700, {opacity: 1}]]);
      field.querySelectorAll('.typed > span').forEach((c, i) => pop(run, D, c, 1170 + i * 90, 300));
      track(run, D, field.querySelector('.typed'), [[3400, {opacity: 1}], [3600, {opacity: 0}]]);
    },
    'health-details'(run, D, $, $$) {
      const orb = $('.orb');
      track(run, D, orb, [[0, {opacity: 0, transform: 'scale(.6)'}, SPRING], [420, shown]]);
      blink(run, D, orb, 700);
      $$('.tile').forEach((t, i) => {
        arrive(run, D, t, 500 + i * 220, 16, 560);
        pop(run, D, t.querySelector('.n'), 900 + i * 220, 460);
        t.querySelectorAll('.chip').forEach((c, j) => pop(run, D, c, 1150 + i * 220 + j * 120, 420));
      });
      blink(run, D, orb, 2600);
    },
    'apple-health'(run, D, $, $$) {
      $$('.bars rect').forEach((r, i) => track(run, D, r, [[200 + i * 110, {transform: 'scaleY(0)'}, 'cubic-bezier(.3, 1.25, .5, 1)'], [200 + i * 110 + 560, {transform: 'none'}]]));
      track(run, D, $('.avg'), [[1150, {opacity: 0, transform: 'scaleX(0)'}, EASE], [1750, {opacity: 1, transform: 'none'}]]);
      arrive(run, D, $('.sum'), 1300, 8);
      track(run, D, $('.dot'), [[1700, {opacity: 0, transform: 'translateY(-12px)'}, 'cubic-bezier(.5, 0, .9, .5)'], [1950, {opacity: 1, transform: 'translateY(2px)'}, 'ease-out'], [2080, shown]]);
      track(run, D, $('.mark'), [[1950, {transform: 'scaleY(0)'}, EASE], [2500, {transform: 'none'}]]);
      arrive(run, D, $('.legend'), 2300, 8);
      arrive(run, D, $('.heart'), 2700);
    },
  };

  /* ── Building, sizing and playing. ── */
  const live = [], watchers = [];
  const build = () => {
    for (const [id, spec] of Object.entries(SCREENS)) {
      const card = document.getElementById(id);
      const phone = card && card.querySelector('.calm-phone');
      const img = phone && phone.querySelector(':scope > img');
      if (!img || phone.querySelector('.calm-live')) continue;
      const host = document.createElement('div');
      host.className = 'calm-live';
      host.setAttribute('aria-hidden', 'true');
      const root = host.attachShadow({mode: 'open'});
      root.innerHTML = `<style>${CSS}</style><section class="screen">${SB}${spec.html}</section>`;
      const screen = root.querySelector('.screen');
      phone.append(host);
      const item = {id, card, phone, host, screen, D: spec.D, run: [], playing: false};
      const sized = new ResizeObserver(() => screen.style.setProperty('--k', String(host.clientWidth / 402 || 1)));
      sized.observe(host);
      watchers.push(sized);
      host.addEventListener('click', () => { item.on = true; play(item); });
      live.push(item);
    }
  };
  const stop = item => { clearTimeout(item.timer); item.timer = 0; item.run.forEach(a => a.cancel()); item.run = []; item.playing = false; };
  const play = (item, wait = 0) => {
    stop(item);
    const $ = s => item.screen.querySelector(s), $$ = s => [...item.screen.querySelectorAll(s)];
    PLAYS[item.id](item.run, item.D, $, $$);
    item.run = item.run.filter(Boolean);
    item.run.forEach(a => { if (wait) { a.pause(); a.currentTime = 0; } });
    item.playing = true;
    if (wait) item.timer = setTimeout(() => { item.timer = 0; item.run.forEach(a => a.play()); }, wait);
    Promise.all(item.run.map(a => a.finished)).then(() => { item.playing = false; }, () => {});
  };

  // A screen plays once its card has arrived (in the deck when it becomes the one shown, in
  // the list as it scrolls in) and enough of it is on screen to be seen: in place, the card
  // shows 51% (a small phone) to 79% (a tablet) of the screen, so it starts at 41%. In the deck
  // it stops as its card goes, to play again when the card comes back.
  const listed = () => sec.classList.contains('is-list');
  const arrived = item => (listed() ? item.card.classList.contains('is-in') : item.card.classList.contains('is-active'));
  const ready = item => {
    if (!item.on && item.seen && arrived(item)) { item.on = true; play(item, listed() ? 450 : 650); }
    else if (item.on && !arrived(item) && !listed()) { item.on = false; stop(item); }
  };
  const watch = () => {
    const shown = new IntersectionObserver(entries => {
      for (const e of entries) {
        const item = live.find(x => x.host === e.target);
        if (item) { item.seen = e.isIntersecting && e.intersectionRatio >= .41; ready(item); }
      }
    }, {threshold: [0, .42]});
    watchers.push(shown);
    for (const item of live) {
      item.on = false; item.seen = false;
      shown.observe(item.host);
      const moved = new MutationObserver(() => ready(item));
      moved.observe(item.card, {attributes: true, attributeFilter: ['class']});
      watchers.push(moved);
    }
  };

  // The film plays over a page that holds still.
  document.addEventListener('pharmasnap:promo', e => {
    const open = e.detail && e.detail.open;
    for (const item of live) item.run.forEach(a => { if (open && a.playState === 'running') a.pause(); else if (!open && a.playState === 'paused' && !item.timer) a.play(); });
  });

  let on = false;
  const start = () => {
    if (on) return;
    on = true;
    build();
    // Shown once the screens can be drawn in the page's own type, so nothing jumps.
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      if (!on) return;
      for (const item of live) item.phone.classList.add('has-live');
      watch();
    });
  };
  const end = () => {
    on = false;
    watchers.forEach(w => w.disconnect());
    watchers.length = 0;
    for (const item of live) { stop(item); item.phone.classList.remove('has-live'); item.host.remove(); }
    live.length = 0;
  };
  // Drawn as the features come near; Reduce Motion turned on mid-visit puts the pictures back.
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && motion.matches) { near.disconnect(); start(); } }, {rootMargin: '100% 0px'});
  if (motion.matches) near.observe(sec);
  const apply = () => { if (motion.matches) { if (!on) near.observe(sec); } else end(); };
  if (motion.addEventListener) motion.addEventListener('change', apply); else if (motion.addListener) motion.addListener(apply);
})();
