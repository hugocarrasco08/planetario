/* The solar system in 3D, for any date. Positions from Astronomy Engine; drawn on its own canvas over the sky. */
{
const X = window.planetario, { S, T, esc, fmt, num, card, btn, ACT, BODY } = X, A = Astronomy, DAY = 864e5, AU = 149597870.7;
const $ = id => document.getElementById(id), cv = $('orrery'), g = cv.getContext('2d'), D = Math.PI / 180;
// name, colour, drawn radius, length of the year in days, fact
const PL = [
  ['Mercury', '#c9bba6', 4, 87.97, ['By day it is hot enough to melt lead, and by night it falls to 180 °C below zero.', 'De día hace calor suficiente para fundir plomo y de noche baja a 180 °C bajo cero.']],
  ['Venus', '#f3e2b3', 7, 224.7, ['The hottest planet, about 465 °C day and night, under crushing clouds of acid.', 'El planeta más caliente, unos 465 °C de día y de noche, bajo nubes aplastantes de ácido.']],
  ['Earth', '#6fb1e8', 7.500, 365.26, ['The only place where we know that anyone is looking back at the sky.', 'El único sitio donde sabemos que alguien mira al cielo.']],
  ['Mars', '#f0855a', 5.500, 686.98, ['It has the tallest volcano known, Olympus Mons, about 22 km high.', 'Tiene el volcán más alto que se conoce, el monte Olimpo, de unos 22 km.']],
  ['Jupiter', '#e8c79c', 15, 4332.6, ['It weighs more than twice as much as all the other planets together.', 'Pesa más del doble que todos los demás planetas juntos.']],
  ['Saturn', '#ead8a6', 13, 10759, ['It is less dense than water. Its rings are wide but, in most places, only tens of metres thick.', 'Es menos denso que el agua. Sus anillos son anchísimos, pero en casi todas partes solo tienen decenas de metros de grosor.']],
  ['Uranus', '#a6e0e3', 10, 30687, ['It rolls around the Sun on its side, so each pole has decades of light and decades of dark.', 'Gira tumbado alrededor del Sol, así que cada polo pasa décadas de luz y décadas de oscuridad.']],
  ['Neptune', '#7ea6ff', 10, 60190, ['It was found with maths: its pull was noticed before anyone had identified it.', 'Se descubrió con matemáticas: se notó su tirón antes de que nadie lo identificara.']]
];
const nm = b => b === 'Earth' ? T('Earth', 'Tierra') : BODY[b].name, ecl = v => [v.x, v.y * .917482 + v.z * .397777, v.z * .917482 - v.y * .397777];
const cam = { yaw: .6, tilt: .95, dist: 6 }; let on = false, real = false, sel = 2, t0 = 0, run = false, W, H, dpr, orbits, belt, drawn = [], t = 0, sat = null;
const helio = (b, q) => ecl(A.HelioVector(b, new Date(q)));
const place = v => { const r = Math.hypot(...v); if (real || !r) return v.map(x => x * .35); const k = 1.55 * r ** .5 / r; return v.map(x => x * k); };
function see(v) { const [x, y, z] = v, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), a = x * c - y * s, b = x * s + y * c, ct = Math.cos(cam.tilt), st = Math.sin(cam.tilt), Y = b * ct + z * st, d = cam.dist + b * st - z * ct; if (d < .15) return null; const f = Math.min(W, H) * .95 / d; const wide = W > 640; return [(wide ? (W + 340) / 2 : W / 2) + a * f, (wide ? H / 2 : H * .32) - Y * f, d, f]; }
function build() { orbits = PL.map(p => Array.from({ length: 121 }, (_, i) => helio(p[0], t0 + (i / 120 - .5) * p[3] * DAY))); belt ||= Array.from({ length: 700 }, (_, i) => { const r = 2.15 + (Math.sin(i * 91.7) * .5 + .5) * 1.1, a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sin(i * 7.3) * .18]; }); }
function size() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
let fly = null, last = 0;
function draw(now) {
  if (!on) return; requestAnimationFrame(draw); const dt = Math.min(80, now - last); last = now;
  if (run) { t += dt / 1000 * 20 * DAY; if (t > t0 + 1825 * DAY) { t = t0 + 1825 * DAY; run = false; show(); } S.t = t; sync(); }
  if (fly) { const k = Math.min(1, (now - fly.s) / 2200), e = k * k * (3 - 2 * k); cam.dist = Math.exp(Math.log(.5) * (1 - e) + Math.log(6) * e); if (k === 1) fly = null; } else if (!matchMedia('(prefers-reduced-motion:reduce)').matches && !drag) cam.yaw += dt * .000015;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#03080f'; g.fillRect(0, 0, W, H); drawn = [];
  g.fillStyle = '#cfdcff'; for (let i = 0; i < 260; i++) { g.globalAlpha = .15 + (i % 7) * .07; g.fillRect((Math.sin(i * 12.9) * 43758.5 % 1 + 1) % 1 * W, (Math.sin(i * 78.2) * 12543.1 % 1 + 1) % 1 * H, 1.3, 1.3); } g.globalAlpha = 1;
  const P = PL.map(p => helio(p[0], t));
  orbits.forEach((o, i) => { g.beginPath(); let go = 0; for (const v of o) { const p = see(place(v)); if (!p) { go = 0; continue; } go ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); go = 1; } g.strokeStyle = i === sel ? '#ff8f7a' : PL[i][1] + '66'; g.lineWidth = i === sel ? 1.8 : 1; g.stroke(); });
  g.fillStyle = '#b8a88a88'; for (const v of belt) { const p = see(place(v)); if (p) g.fillRect(p[0], p[1], 1.4, 1.4); }
  if (sel !== 2) { const a = see(place(P[2])), b = see(place(P[sel])); if (a && b) { g.setLineDash([5, 6]); g.strokeStyle = '#ffffff99'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); } }
  const sun = see([0, 0, 0]), all = P.map((v, i) => ({ i, p: see(place(v)) })).filter(q => q.p); if (sun) all.push({ i: -1, p: sun }); all.sort((a, b) => b.p[2] - a.p[2]); g.font = '600 14px "Instrument Sans",sans-serif';
  for (const { i, p } of all) {
    const z = Math.min(2.6, Math.max(.45, p[3] / 130)); if (i < 0) { const r = 15 * z, w = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4); w.addColorStop(0, '#fffbe6'); w.addColorStop(.22, '#ffe9a8'); w.addColorStop(.3, '#ffd27a66'); w.addColorStop(1, '#ffd27a00'); g.fillStyle = w; g.beginPath(); g.arc(p[0], p[1], r * 4, 0, 7); g.fill(); continue; }
    const r = PL[i][2] * z, dx = sun ? sun[0] - p[0] : 0, dy = sun ? sun[1] - p[1] : 0, l = Math.hypot(dx, dy) || 1, w = g.createRadialGradient(p[0] + dx / l * r * .55, p[1] + dy / l * r * .55, r * .1, p[0], p[1], r * 1.15); w.addColorStop(0, '#fff'); w.addColorStop(.25, PL[i][1]); w.addColorStop(1, '#0a0f16');
    const ring = (a, b) => { g.strokeStyle = '#d9c48d'; g.lineWidth = r * .32; g.beginPath(); g.ellipse(p[0], p[1], r * 1.85, r * 1.85 * Math.abs(Math.cos(cam.tilt)) + 1, -.25, a, b); g.stroke(); };
    if (i === 5) ring(Math.PI, 2 * Math.PI); g.fillStyle = w; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); if (i === 5) ring(0, Math.PI);
    g.fillStyle = i === sel ? '#ff8f7a' : '#dfe8ea'; if (!real || i > 3 || i === sel || p[3] > 400) g.fillText(nm(PL[i][0]), p[0] + r + 7, p[1] + 5); drawn.push([p[0], p[1], Math.max(22, r + 8), i]);
  }
  if (S.on.red) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ff3a22'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}
function sync() { const s = $('sdate'); if (s) { s.value = Math.round((t - t0) / DAY); $('sday').textContent = fmt(t, { day: 'numeric', month: 'long', year: 'numeric' }); facts(); } }
function facts() { const [b] = PL[sel], v = helio(b, t), e = helio('Earth', t), r = Math.hypot(...v), d = Math.hypot(v[0] - e[0], v[1] - e[1], v[2] - e[2]), km = x => T(`${num(x * AU / 1e6, 0)} million km`, `${num(x * AU / 1e6, 0)} millones de km`); $('sfacts').innerHTML = `<dt>${T('From the Sun', 'Del Sol')}</dt><dd>${km(r)}</dd>${sel === 2 ? '' : `<dt>${T('From Earth', 'De la Tierra')}</dt><dd>${km(d)}</dd>`}<dt>${T('Its year', 'Su año')}</dt><dd>${PL[sel][3] < 800 ? `${Math.round(PL[sel][3])} ${T('days', 'días')}` : `${num(PL[sel][3] / 365.25, 0)} ${T('years', 'años')}`}</dd>`; }
function show() {
  card(`<h2>${esc(nm(PL[sel][0]))}</h2><p>${esc(X.L(PL[sel][4]))}</p><dl id="sfacts"></dl><div><label for="sdate" id="sday"></label><input id="sdate" class="slide" type="range" min="-1825" max="1825" step="1"></div><div class="row">${btn('srun', run ? T('Pause', 'Pausa') : T('Run', 'Avanzar'))}${btn('stoday', T('Today', 'Hoy'))}${btn('sreal', real ? T('Compact view', 'Vista compacta') : T('Real distances', 'Distancias reales'))}</div>`, (sel === 2 ? '' : btn('ssee', T('See it from my sky', 'Verlo en mi cielo'), 'go')) + btn('sback', T('Back to Earth', 'Volver a la Tierra'), sel === 2 ? 'go' : ''));
  $('sdate').oninput = e => { run = false; t = S.t = t0 + e.target.value * DAY; sync(); }; sync();
}
ACT.solar = () => { X.leave(); if (!sat) sat = S.t; t0 = t = S.t = Date.now(); S.mode = 'panel'; S.solar = on = true; cv.hidden = false; $('bar').hidden = true; document.body.classList.add('space'); size(); build(); sel = 2; real = false; Object.assign(cam, { tilt: .95, dist: .5 }); fly = { s: performance.now() }; last = performance.now(); show(); requestAnimationFrame(draw); };
ACT.srun = () => { run = !run; show(); }; ACT.stoday = () => { run = false; t = S.t = t0; show(); }; ACT.sreal = () => { real = !real; cam.dist = real ? 9 : 6; show(); };
function close() { if (!on) return; on = S.solar = run = false; cv.hidden = true; $('bar').hidden = false; document.body.classList.remove('space'); S.t = sat; sat = null; }
X.onLeave.push(close); ACT.sback = () => { X.leave(); ACT.tour(); };
ACT.ssee = () => { const b = PL[sel][0], q = t, o = BODY[b]; X.leave(); let n = Math.abs(q - Date.now()) < DAY ? X.nightOf(q) : X.noonBefore(q), best = null; for (let i = 20; i < 125; i++) { const u = n + i * 6e5, M = X.matAt(u), h = X.altaz(M, X.bodyAt(b, u).v).alt, s = X.altaz(M, X.bodyAt('Sun', u).v).alt; if (s < -5 && (!best || h > best.h)) best = { u, h }; } const u = best?.u ?? q; X.showObj(o, false); X.jump(o, u, 45); };
let drag = null, moved = 0; const pts = new Map(); let pinch = 0;
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); drag = true; moved = 0; fly = null; });
cv.addEventListener('pointermove', e => { const q = pts.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; } cam.yaw -= dx * .006; cam.tilt = Math.min(1.5, Math.max(.05, cam.tilt - dy * .005)); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { pts.delete(e.pointerId); pinch = 0; drag = null; if (n === 'pointerup' && moved < 6) { let b = null, m = 1e9; for (const [x, y, r, i] of drawn) { const d = Math.hypot(x - e.clientX, y - e.clientY); if (d < r && d < m) { m = d; b = i; } } if (b != null) { sel = b; show(); } } });
const zoom = k => { fly = null; cam.dist = Math.min(30, Math.max(.8, cam.dist * k)); };
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [.1, 0], ArrowRight: [-.1, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k) { cam.yaw += k[0]; cam.tilt = Math.min(1.5, Math.max(.05, cam.tilt + k[1])); } else if (e.key === '+') zoom(.85); else if (e.key === '-') zoom(1.18); else return; e.preventDefault(); });
addEventListener('resize', () => on && size());
X.solarPick = i => { sel = i; show(); };
}
