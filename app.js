/* Planetarium. Positions come from Astronomy Engine; stars from sky.json; words from tour.js. */
{
const A = Astronomy, D = Math.PI / 180, MIN = 6e4, DAY = 864e5;
const HRS2 = 72e5, $ = id => document.getElementById(id), cv = $('sky'), g = cv.getContext('2d');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mod = (x, n) => ((x % n) + n) % n;
const lerp = (a, b, k) => a + (b - a) * k;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const vec = (ra, dec) => [Math.cos(dec * D) * Math.cos(ra * D), Math.cos(dec * D) * Math.sin(ra * D), Math.sin(dec * D)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const xyz = v => [v.x, v.y, v.z];

// ---------- state ----------
const LAYERS = [['lines', 'Constellation lines', 'Líneas de constelaciones', 1], ['names', 'Names', 'Nombres', 1], ['milky', 'Milky Way', 'Vía Láctea', 1], ['deep', 'Galaxies and clusters', 'Galaxias y cúmulos', 1], ['ground', 'Horizon', 'Horizonte', 1], ['real', 'Real mountains', 'Montañas reales', 1], ['myth', 'Mythology figures', 'Figuras mitológicas', 0], ['grid', 'Height and direction grid', 'Cuadrícula de altura y rumbo', 0], ['ecl', 'Path of the Sun and planets', 'Camino del Sol y los planetas', 0], ['trails', 'Star trails', 'Estelas de estrellas', 0], ['city', 'City light pollution', 'Contaminación lumínica', 0], ['red', 'Red light, for use outdoors', 'Luz roja, para usar fuera', 0], ['sound', 'Stars make a sound', 'Las estrellas suenan', 0]];
const S = { city: null, t: Date.now(), live: false, playing: false, az: 180, alt: 30, fov: 80, track: null, sel: null, mode: 'tour', stop: 0, lang: /^es/i.test(navigator.language) ? 'es' : 'en', on: {}, mine: [], scope: false, auto: false, voice: false, speed: 600, stopAt: null, after: null, solar: false, compass: false };
const hooks = { sky: [], back: [] }, onLeave = [], onPlace = [];
for (const l of LAYERS) S.on[l[0]] = !!l[3];
const T = (en, es) => S.lang === 'es' ? es : en, L = p => p[S.lang === 'es' ? 1 : 0];
try { const s = JSON.parse(localStorage.planetario || '{}'); if (s.city) S.city = s.city; if (s.lang) S.lang = s.lang; Object.assign(S.on, s.on); S.mine = s.mine || []; } catch {}
const save = () => { try { localStorage.planetario = JSON.stringify({ city: S.city, lang: S.lang, on: S.on, mine: S.mine }); } catch {} };
if (!S.city) {
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone, pick = { 'Europe/Madrid': 'Palma', 'America/New_York': 'New York', 'America/Los_Angeles': 'Los Angeles' }[z];
  S.city = CITIES.find(c => c.name === pick) || CITIES.find(c => c.tz === z) || CITIES.find(c => c.name === 'London');
}
const cityName = () => S.city.custom ? `${Math.abs(S.city.lat).toFixed(1)}° ${S.city.lat < 0 ? 'S' : 'N'}, ${Math.abs(S.city.lon).toFixed(1)}° ${S.city.lon < 0 ? T('W', 'O') : 'E'}` : T(S.city.name, CITY_ES[S.city.name] || S.city.name);
const fmt = (t, o) => new Intl.DateTimeFormat(S.lang === 'es' ? 'es-ES' : 'en-GB', { timeZone: S.city.tz, ...o }).format(t);
const hm = t => fmt(t, { hour: '2-digit', minute: '2-digit', hour12: false });

let stars, cons, lines, milky, obs, N, stops = [], catalog = [], dirty = true, W = 0, H = 0, dpr = 1;

// ---------- astronomy ----------
const matAt = t => { const r = A.Rotation_EQJ_HOR(A.MakeTime(new Date(t)), obs).rot; return [0, 1, 2].map(j => [r[0][j], r[1][j], r[2][j]]); };
const altaz = (M, v) => ({ alt: Math.asin(clamp(dot(M[2], v), -1, 1)) / D, az: mod(Math.atan2(-dot(M[1], v), dot(M[0], v)) / D, 360) });
const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const RAD = { Sun: 695700, Moon: 1737.4, Mercury: 2439.7, Venus: 6051.8, Mars: 3396.2, Jupiter: 71492, Saturn: 60268, Uranus: 25559, Neptune: 24764 };
const TINT = { Sun: '#fff6d8', Moon: '#e9e6da', Mercury: '#cfc4b4', Venus: '#fdf6df', Mars: '#ff9d6b', Jupiter: '#f6e3c2', Saturn: '#efd9a0', Uranus: '#a9e4e6', Neptune: '#8db4ff' };
const bodyAt = (b, t) => { const e = A.Equator(b, new Date(t), obs, false, true), v = xyz(e.vec); return { v: unit(v), dist: e.dist, ra: e.ra, dec: e.dec }; };
let P = {}, Pt = -1e15, It = -1e15;
function bodies(t) {
  if (Math.abs(t - Pt) < 15e3) return; Pt = t;
  const ill = Math.abs(t - It) > 36e5; if (ill) It = t;
  for (const b of BODIES) {
    const p = P[b] = Object.assign(P[b] || {}, bodyAt(b, t));
    p.rad = Math.asin(RAD[b] / 149597870.7 / p.dist) / D;
    if (ill || p.mag == null) { const i = A.Illumination(b, new Date(t)); p.mag = i.mag; p.phase = i.phase_angle; p.lit = i.phase_fraction; p.north = xyz(A.RotationAxis(b, new Date(t)).north); }
  }
  const J = P.Jupiter, m = A.JupiterMoons(new Date(t - J.dist * 499.005e3));
  J.moons = [['Io', m.io], ['Europa', m.europa], [T('Ganymede', 'Ganímedes'), m.ganymede], [T('Callisto', 'Calisto'), m.callisto]].map(([n, q]) => ({ n, v: unit([q.x + J.v[0] * J.dist, q.y + J.v[1] * J.dist, q.z + J.v[2] * J.dist]) }));
}
const noonBefore = t => +A.SearchHourAngle('Sun', obs, 0, new Date(t - DAY)).time.date;
const noonAfter = t => +A.SearchHourAngle('Sun', obs, 0, new Date(t + DAY / 2)).time.date;

// Everything about one night, sampled every 10 minutes from noon to noon
const STEP = 10 * MIN;
function makeNight(noon) {
  N = { noon, M: [], tr: {} };
  for (let i = 0; i <= 144; i++) N.M.push(matAt(noon + i * STEP));
  N.sun = path({ body: 'Sun' }).map(p => p.alt);
  N.set = cross0(N.sun, -.83, -1); N.rise = cross0(N.sun, -.83, 1);
  N.th = [-12, -6, -1].find(h => N.sun.some(a => a < h));
  if (N.th == null) { const k = N.sun.indexOf(Math.min(...N.sun)); N.a = k - 6; N.b = k + 6; }
  else { const c = (h, d, f) => N.sun[d < 0 ? 0 : 144] < h ? f : cross0(N.sun, h, d) ?? f; N.a = c(N.th, -1, 0); N.b = c(N.th, 1, 144); N.dawn = N.sun[144] < -6 ? 144 : cross0(N.sun, -6, 1) ?? N.b; }
  N.a = Math.max(0, N.a); N.b = Math.min(144, N.b); N.dawn ??= N.b;
}
function cross0(a, h, dir) { // index at which a[] crosses h, falling (-1) or rising (1)
  for (let i = 1; i < a.length; i++) if (dir < 0 ? a[i - 1] >= h && a[i] < h : a[i - 1] < h && a[i] >= h) return i - 1 + (h - a[i - 1]) / (a[i] - a[i - 1]);
  return null;
}
function path(o) {
  if (!o.body) return N.M.map(M => altaz(M, o.v));
  return N.tr[o.body] ||= N.M.map((M, i) => altaz(M, bodyAt(o.body, N.noon + i * STEP).v));
}
const at = i => N.noon + i * STEP;
function best(p, a, b, cap = 50) { // earliest time in [a,b] at which the object is as high as it usefully gets
  let k = Math.ceil(a), top = -99;
  for (let i = Math.ceil(a); i <= b; i++) { const h = Math.min(p[i].alt, cap); if (h > top + .05) { top = h; k = i; } }
  return { i: k, alt: top };
}

// height of the real skyline (when known) in a direction, in degrees
const ridge = az => { const p = window.planetario.profile; if (!p) return -90; const a = mod(az, 360), i = Math.floor(a), k = a - i; return lerp(p[i % 360], p[(i + 1) % 360], k); };
const hidden = p => S.on.ground && p.alt > 0 && p.alt < ridge(p.az);

// ---------- words ----------
const DIRS = [['north', 'norte'], ['north-east', 'noreste'], ['east', 'este'], ['south-east', 'sureste'], ['south', 'sur'], ['south-west', 'suroeste'], ['west', 'oeste'], ['north-west', 'noroeste']];
const dir = az => L(DIRS[Math.round(az / 45) % 8]);
function whereText(p) {
  if (p.alt < 0) return T('Below the horizon', 'Bajo el horizonte');
  if (p.alt > 75) return T('Almost straight overhead', 'Casi en lo más alto del cielo');
  const f = Math.max(1, Math.round(p.alt / 10));
  return T(`Look ${dir(p.az)}, ${f} ${f > 1 ? 'fists' : 'fist'} above the horizon`, `Mira al ${dir(p.az)}, ${f} ${f > 1 ? 'puños' : 'puño'} sobre el horizonte`);
}
function moonName(t) {
  const a = A.MoonPhase(new Date(t)), k = a < 7 || a > 353 ? 0 : a < 83 ? 1 : a < 97 ? 2 : a < 173 ? 3 : a < 187 ? 4 : a < 263 ? 5 : a < 277 ? 6 : 7;
  return L([['New Moon', 'Luna nueva'], ['Waxing crescent', 'Luna creciente'], ['First quarter', 'Cuarto creciente'], ['Waxing gibbous', 'Gibosa creciente'], ['Full Moon', 'Luna llena'], ['Waning gibbous', 'Gibosa menguante'], ['Last quarter', 'Cuarto menguante'], ['Waning crescent', 'Luna menguante']][k]);
}
const conName = id => (cons.find(c => c[0] === id) || [])[S.lang === 'es' ? 6 : 1] || id;
const inCon = b => conName(A.Constellation(b.ra, b.dec).symbol);
const num = (x, d = 1) => x.toLocaleString(S.lang === 'es' ? 'es-ES' : 'en-GB', { maximumFractionDigits: d, minimumFractionDigits: d });
function light(dist) { const m = dist * 8.3167; return m < 1 ? T(`${num(m * 60)} light-seconds`, `${num(m * 60)} segundos luz`) : m > 90 ? T(`${num(m / 60)} light-hours`, `${num(m / 60)} horas luz`) : T(`${Math.round(m)} light-minutes`, `${Math.round(m)} minutos luz`); }

// ---------- objects ----------
const bodyObj = b => ({ id: b, kind: 'body', body: b, get name() { return b === 'Moon' ? T('The Moon', 'La Luna') : b === 'Sun' ? T('The Sun', 'El Sol') : T(b, BODY_ES[b]); }, get sub() { return b === 'Moon' ? moonName(S.t) : b === 'Sun' ? T('Our star', 'Nuestra estrella') : T('Planet', 'Planeta'); }, get v() { return P[b].v; }, get mag() { return P[b].mag; }, get scope() { return clamp({ Sun: .9, Moon: .75, Uranus: .004, Neptune: .003 }[b] ?? PLANETS[b].zoom, .012, 1); } });
const BODY = Object.fromEntries(BODIES.map(b => [b, bodyObj(b)]));
const starName = s => T(s.name, STAR_ES[s.name] || s.name);
const starObj = s => s.o ||= { id: 's' + s.i, kind: 'star', name: starName(s) || s.des || T('Unnamed star', 'Estrella sin nombre'), des: s.des, sub: T('Star', 'Estrella'), v: s.v, mag: s.mag, bv: s.bv, scope: 2 };
const dsoObj = DSOS.map(([n, k, d, ra, dec, mag, size, note], i) => ({ id: 'd' + i, kind: 'dso', type: k, get name() { return L(n); }, get sub() { return L(KINDS[k]) + (d ? ', ' + d : ''); }, v: vec(ra, dec), mag, size, get note() { return L(note); }, scope: clamp(size * 2, .8, 14) }));
const conObj = c => ({ id: 'c' + c[0], kind: 'con', con: c[0], name: conName(c[0]), latin: c[1], sub: T('Constellation', 'Constelación'), v: vec(c[4], c[5]), scope: 25 });

// ---------- tour ----------
function buildTour() {
  const now = (Date.now() - N.noon) / STEP, live = now > N.a && now < N.b - 3;
  const a = live ? now : N.a, b = Math.max(a, Math.min(N.b, a + 33)), out = [];
  const add = (o, k) => out.push({ i: k.i, ...o });
  { const k = best(path(BODY.Moon), a, b); if (k.alt > 8) add({ id: 'moon', obj: BODY.Moon, fov: 40, w: 9 }, k); }
  for (const p of ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) {
    const tr = path(BODY[p]); let k = best(tr, a, b);
    if (k.alt < 12) { const lo = Math.min(a, Math.max(cross0(N.sun, -6, -1) ?? a, live ? now : 0)), e = best(tr, lo, b), d = best(tr, b, N.dawn); k = e.alt > 8 ? e : d.alt > k.alt ? d : k; }
    if (k.alt > 8) add({ id: p.toLowerCase(), obj: BODY[p], planet: p, fov: 42, w: 8 }, k);
  }
  for (const s of SHOWERS) {
    const y = new Date(N.noon).getUTCFullYear(), off = Math.min(...[y - 1, y, y + 1].map(q => Math.abs(Date.UTC(q, s[1] - 1, s[2], 23) - N.noon - DAY / 2)));
    if (off > 1.6 * DAY) continue;
    const v = vec(s[3], s[4]), k = best(path({ v }), a, N.b, 80);
    if (k.alt > 20) add({ id: 'shower', shower: s, obj: { id: 'sh', kind: 'point', name: L(s[0]), v }, fov: 75, w: 8 }, k);
  }
  const picks = STOPS.filter(s => S.city.lat >= (s.minLat ?? -91)).map(s => { const obj = { id: s.id, kind: 'point', v: vec(s.ra, s.dec) }, k = best(path(obj), a, b); return { s, obj, k, score: s.w * (Math.min(k.alt, 55) - 12) }; }).filter(x => x.k.alt > 18).sort((x, y) => y.score - x.score);
  for (const { s, obj, k } of picks.slice(0, Math.max(4, 9 - out.length))) add({ id: s.id, obj, stop: s, fov: s.fov, w: s.w }, k);
  const azOf = o => path(o.obj)[o.i].az;
  out.sort((x, y) => x.i - y.i || Math.abs(azOf(x) - 270) - Math.abs(azOf(y) - 270));
  stops = [{ id: 'home', i: clamp(live ? now : N.a, 0, 144), fov: 85 }, ...out];
  drawBar();
}
const title = s => s.id === 'moon' ? BODY.Moon.name : s.planet ? BODY[s.planet].name : s.shower ? T('The ' + s.shower[0][0], 'Las ' + s.shower[0][1]) : L(s.stop.title);
function details(s) {
  const t = at(s.i), M = matAt(t), v = s.obj.body ? bodyAt(s.obj.body, t) : null, p = altaz(M, v ? v.v : s.obj.v);
  const moon = altaz(M, bodyAt('Moon', t).v), lit = A.Illumination('Moon', new Date(t)).phase_fraction;
  let text, see;
  if (s.id === 'moon') {
    const full = A.SearchMoonPhase(180, new Date(t - DAY), 40);
    see = T('Naked eye, craters in binoculars', 'A simple vista, cráteres con prismáticos');
    text = T(`${moonName(t)}, ${Math.round(lit * 100)}% lit, in ${inCon(v)}. The dark patches are plains of old lava. The Moon was full or will be full on ${fmt(full.date, { day: 'numeric', month: 'long' })}. Its light left it ${num(v.dist * 499)} seconds ago.`, `${moonName(t)}, iluminada al ${Math.round(lit * 100)} %, en ${inCon(v)}. Las manchas oscuras son llanuras de lava antigua. Luna llena: ${fmt(full.date, { day: 'numeric', month: 'long' })}. Su luz salió hace ${num(v.dist * 499)} segundos.`).replace('was full or will be full', +full.date < t ? 'was full' : 'will be full');
  } else if (s.planet) {
    const q = PLANETS[s.planet]; see = L(q.see);
    text = `${L(q.text)} ${T(`Tonight it is in the constellation ${inCon(v)}, and its light takes ${light(v.dist).replace('light-', '')} to arrive.`, `Esta noche está en la constelación de ${inCon(v)} y su luz tarda ${light(v.dist).replace(' luz', '')} en llegar.`)}`;
  } else if (s.shower) {
    const h = s.shower; see = T('Naked eye, lying back', 'A simple vista, tumbado');
    text = T(`This meteor shower is at or near its peak. All its streaks seem to spread from this point. Under a perfect sky with the point overhead you might count about ${h[5]} an hour, so expect fewer. ${h[6][0]} Watch a wide stretch of sky, not just this spot.`, `Esta lluvia de meteoros está en su máximo o cerca. Todos los trazos parecen salir de este punto. Con un cielo perfecto y el punto en lo más alto contarías unos ${h[5]} por hora, así que espera menos. ${h[6][1]} Mira una zona amplia del cielo, no solo este punto.`);
  } else { text = L(s.stop.text); see = L(s.stop.see); }
  if ((s.shower || s.stop?.faint) && moon.alt > 0 && lit > .45) text += T(` The ${Math.round(lit * 100)}% lit Moon is up at this hour and will drown out the faintest light.`, ` A esta hora está alta la Luna, iluminada al ${Math.round(lit * 100)} %, y tapará la luz más débil.`).replace('está alta', 'ha salido');
  if (hidden(p)) text += T(' From here a mountain hides it at this hour.', ' A esta hora lo tapa una montaña desde aquí.');
  return { t, p, text, see };
}

// ---------- camera ----------
let anim = null, PM = null, F = 1, cx = 0, cy = 0, M0 = null;
const minAlt = () => S.on.ground ? 4 : -89;
function layout() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr;
  const c = $('card').getBoundingClientRect(), bar = $('bar').getBoundingClientRect();
  if (W > 640) { cx = (c.right + W) / 2; cy = bar.top / 2 + 20; } else { cx = W / 2; cy = (120 + c.top) / 2; }
  dirty = true;
}
const span = () => W > 640 ? Math.min(H, W - 330) * .9 : Math.min(W, H * .6);
function camera() {
  F = span() / 2 / Math.tan(S.fov * D / 4);
  const a = S.az * D, h = S.alt * D, C = [[-Math.sin(a), -Math.cos(a), 0], [-Math.sin(h) * Math.cos(a), Math.sin(h) * Math.sin(a), Math.cos(h)], [Math.cos(h) * Math.cos(a), -Math.cos(h) * Math.sin(a), Math.sin(h)]];
  const mul = M => C.map(c => [0, 1, 2].map(j => c[0] * M[0][j] + c[1] * M[1][j] + c[2] * M[2][j]));
  PM = mul(M0); return { C, mul };
}
function proj(m, v) { const z = dot(m[2], v); if (z < -.96) return null; const k = F / (1 + z); return [cx + k * dot(m[0], v), cy - k * dot(m[1], v), z]; }
const seen = p => p && p[2] > -.5 && p[0] > -40 && p[0] < W + 40 && p[1] > -40 && p[1] < H + 40;
const hor = (az, alt) => [Math.cos(alt * D) * Math.cos(az * D), -Math.cos(alt * D) * Math.sin(az * D), Math.sin(alt * D)];
function skyAt(x, y) { // screen -> altitude and azimuth
  const a = (x - cx) / F, b = (cy - y) / F, s = a * a + b * b, v = [2 * a / (1 + s), 2 * b / (1 + s), (1 - s) / (1 + s)], { C } = camera();
  const h = [0, 1, 2].map(j => v[0] * C[0][j] + v[1] * C[1][j] + v[2] * C[2][j]);
  return { alt: Math.asin(clamp(h[2], -1, 1)) / D, az: mod(Math.atan2(-h[1], h[0]) / D, 360) };
}
const aimAlt = (alt, fov) => clamp(Math.max(alt, fov < 10 ? -89 : fov * .24), minAlt(), 90);
function fly(o, { fov = S.fov, t = anim ? anim.to.t : S.t, ms = 2600, az, alt } = {}) {
  let to = { az, alt };
  if (o) { const p = altaz(matAt(t), o.body ? bodyAt(o.body, t).v : o.v); to = { az: p.az, alt: p.alt }; }
  to.alt = aimAlt(to.alt, fov); const d = mod(to.az - S.az + 180, 360) - 180;
  S.live = false; S.track = o || null;
  anim = { s: performance.now(), ms: calm.matches ? 1 : ms, f: { az: S.az, alt: S.alt, fov: S.fov, t: S.t }, d, to: { ...to, fov, t } };
  dirty = true;
}

// ---------- drawing ----------
const COL = ['#a9c4ff', '#cfdcff', '#f7f6ff', '#fff1da', '#ffd9a8', '#ffb582'], bin = bv => bv < -.1 ? 0 : bv < .15 ? 1 : bv < .45 ? 2 : bv < .8 ? 3 : bv < 1.25 ? 4 : 5;
const glow = (c, r = 64) => { const q = document.createElement('canvas'); q.width = q.height = r; const x = q.getContext('2d'), h = r / 2, w = x.createRadialGradient(h, h, 0, h, h, h); w.addColorStop(0, c); w.addColorStop(.12, c); w.addColorStop(.3, c + '55'); w.addColorStop(1, c + '00'); x.fillStyle = w; x.fillRect(0, 0, r, r); return q; };
const haze = c => { const q = document.createElement('canvas'); q.width = q.height = 64; const x = q.getContext('2d'), w = x.createRadialGradient(32, 32, 0, 32, 32, 32); w.addColorStop(0, c + 'ff'); w.addColorStop(.5, c + '66'); w.addColorStop(1, c + '00'); x.fillStyle = w; x.fillRect(0, 0, 64, 64); return q; };
const SPR = COL.map(c => glow(c)), HAZE = haze('#b9cfd6'), PINK = haze('#ff9fae'), WHITE = glow('#ffffff');
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k)), css = c => `rgb(${c.map(Math.round)})`;
//        sun altitude, zenith, horizon away from the sun, horizon towards it, hills far, hills near
const SKY = [[-18, '#050b18', '#123039', '#143640', '#0a1d22', '#030a0c'], [-12, '#081425', '#17404a', '#3b5358', '#0a2026', '#030b0d'], [-6, '#12304c', '#3b6476', '#d9836a', '#12303a', '#05131a'], [0, '#2d6590', '#9db9c4', '#f7b48c', '#2b4d52', '#0f2a2c'], [10, '#3a7fb8', '#b5d6e4', '#cfe3e6', '#4d7a74', '#234a40']].map(r => [r[0], ...r.slice(1).map(hex)]);
function palette(h) { let i = SKY.findIndex(r => r[0] > h); if (i < 0) return SKY.at(-1).slice(1); if (!i) return SKY[0].slice(1); const a = SKY[i - 1], b = SKY[i], k = (h - a[0]) / (b[0] - a[0]); return a.slice(1).map((c, j) => mix(c, b[j + 1], k)); }
const hill = (a, s) => s ? 1.1 + .8 * Math.sin(3 * a * D + 1) + .5 * Math.sin(7 * a * D) + .3 * Math.sin(17 * a * D + 2) : 3 + 1.6 * Math.sin(2 * a * D + .6) + .9 * Math.sin(5 * a * D + 2) + .5 * Math.sin(11 * a * D);
const tree = a => { const k = Math.sin(a * 12.9) * 43758.5; return (k - Math.floor(k)); };
let labels = [], headBox = null;
const headSize = () => { const r = $('head').getBoundingClientRect(); headBox = [r.left, r.top, r.right, r.bottom]; };
function label(s, x, y, size, color, align = 'left', weight = 400) {
  g.font = `${weight} ${size}px "Instrument Sans",sans-serif`; const w = g.measureText(s).width, l = align === 'center' ? x - w / 2 : x, r = [l - 4, y - size, l + w + 4, y + 5];
  if (labels.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return; labels.push(r);
  g.textAlign = 'left'; g.fillStyle = color; g.fillText(s, l, y);
}
function seg(vs, m) { let on = false; for (const v of vs) { const p = proj(m, v); if (!p || p[2] < -.6) { on = false; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } }
const MARIA = [[-16, 33, 19], [18, 28, 11], [31, 8, 13], [59, 17, 8], [51, -8, 12], [35, -15, 6], [-17, -21, 12], [-39, -24, 7], [-55, 18, 21], [-48, 2, 14], [-20, 7, 9], [3, 57, 7], [-20, 57, 7]];
function drawBody(b) {
  const p = P[b], s = proj(PM, p.v); if (!seen(s)) return;
  const true_ = p.rad * D * F / 2 * (1 + 0), dim = clamp((sunAlt + 9) / 10, 0, 1);
  const small = ecl && (b === 'Sun' || b === 'Moon');
  let R = Math.max(true_, small ? 3 : b === 'Sun' ? 13 : b === 'Moon' ? 10 : clamp(3.6 - p.mag * .55, 1.3, 5.5));
  const faint = p.mag > 5 && S.fov > 25; if (faint) return;
  if (b !== 'Sun' && b !== 'Moon' && p.mag > -3 && sunAlt > -3 && true_ < 6) return;
  const G = b === 'Sun' ? 190 : b === 'Moon' ? R * 5.500 * (.35 + p.lit * .65) : R * 4.5;
  if (true_ < 60) { g.globalAlpha = b === 'Moon' ? .5 * (1 - dim * .8) : b === 'Sun' ? .9 : .75 * clamp(1.4 - true_ / 8, 0, 1); g.drawImage(b === 'Mars' ? SPR[5] : b === 'Sun' || b === 'Moon' ? WHITE : SPR[3], s[0] - G, s[1] - G, 2 * G, 2 * G); g.globalAlpha = 1; }
  const put = q => { const a = dot(PM[0], q), c = dot(PM[1], q), l = R; return [s[0] + a * l, s[1] - c * l]; }; // offset in units of the body's radius
  const n = p.north, u = unit(cross(n, p.v)), w = cross(u, n), tilt = dot(n, p.v);
  const ring = front => { // each band is a filled half-ellipse, so the disc can sit between back and front
    const from = (dot(w, p.v) < 0) === front ? 0 : Math.PI, pt = (r, a) => put(u.map((x, j) => r * (x * Math.cos(a) + w[j] * Math.sin(a))));
    for (const [r1, r2, c] of [[1.24, 1.52, '#8f8061cc'], [1.52, 1.95, '#ead8ab'], [2.03, 2.27, '#c9b689']]) { g.beginPath(); for (let k = 0; k <= 40; k++) g.lineTo(...pt(r2, from + k / 40 * Math.PI)); for (let k = 40; k >= 0; k--) g.lineTo(...pt(r1, from + k / 40 * Math.PI)); g.fillStyle = c; g.fill(); }
  };
  if (b === 'Saturn' && true_ > 3) ring(false);
  g.save(); g.beginPath(); g.arc(s[0], s[1], R, 0, 7); g.fillStyle = b === 'Moon' && ecl ? '#05080c' : TINT[b]; g.fill();
  if (R > 8 && b !== 'Sun' && !(b === 'Moon' && ecl)) {
    g.clip();
    if (b === 'Moon') for (const [lo, la, r] of MARIA) { // near side faces us: x axis points back to Earth
      const X = w.map(c => dot(w, p.v) > 0 ? -c : c), Y = cross(n, X), q = X.map((c, j) => Math.cos(la * D) * (Math.cos(lo * D) * c + Math.sin(lo * D) * Y[j]) + Math.sin(la * D) * n[j]), e = put(q), z = -dot(q, p.v);
      g.fillStyle = '#b3b3ab'; g.beginPath(); g.ellipse(e[0], e[1], r * .85 * D * R * Math.max(.2, z), r * .85 * D * R, Math.atan2(e[1] - s[1], e[0] - s[0]), 0, 7); g.fill();
    }
    if (b === 'Jupiter' || b === 'Saturn') for (const [la, wd, c] of b === 'Jupiter' ? [[14, .2, '#c08e63'], [-15, .22, '#b98058'], [38, .08, '#cfae86'], [-40, .08, '#cfae86']] : [[20, .12, '#d3b877'], [-25, .12, '#d3b877']]) { g.strokeStyle = c; g.lineWidth = wd * R; g.beginPath(); let on = 0; for (let k = 0; k <= 60; k++) { const a = k * 6 * D, q = u.map((x, j) => Math.cos(la * D) * (x * Math.cos(a) + w[j] * Math.sin(a)) + Math.sin(la * D) * n[j]); if (dot(q, p.v) > 0) { on = 0; continue; } const e = put(q); on ? g.lineTo(...e) : g.moveTo(...e); on = 1; } g.stroke(); }
    if (b === 'Mars') { const e = put(n.map(x => x * .93 * (tilt < 0 ? 1 : -1))); g.fillStyle = '#fff4ea'; g.beginPath(); g.arc(e[0], e[1], R * .2, 0, 7); g.fill(); }
    const su = P.Sun.v.map((x, j) => x - p.v[j] * dot(P.Sun.v, p.v)), an = Math.atan2(-dot(PM[1], su), dot(PM[0], su)), c = Math.cos(p.phase * D); // night side
    g.translate(s[0], s[1]); g.rotate(an); g.beginPath(); g.arc(0, 0, R + 1, Math.PI / 2, 3 * Math.PI / 2); g.ellipse(0, 0, Math.abs(c) * R, R + 1, 0, -Math.PI / 2, Math.PI / 2, c > 0); g.fillStyle = b === 'Moon' ? css(mix(hex('#1a2c33'), pal[0], dim)) : '#0a1013ee'; g.fill();
  }
  g.restore();
  if (b === 'Moon' && shadow) { // the Earth's shadow during a lunar eclipse
    const e = put(shadow.off.map(x => x / (p.rad * D))), q = (r, c) => { g.beginPath(); g.arc(e[0], e[1], r / p.rad * R, 0, 7); g.fillStyle = c; g.fill(); };
    g.save(); g.beginPath(); g.arc(s[0], s[1], R + .5, 0, 7); g.clip(); q(shadow.pen, '#1a0d0a55'); q(shadow.umb, '#5a1c0edd'); g.restore();
  }
  if (b === 'Saturn' && true_ > 3) ring(true);
  if (b === 'Jupiter' && S.fov < 6) for (const m of p.moons) { const e = proj(PM, m.v); if (!seen(e) || Math.hypot(e[0] - s[0], e[1] - s[1]) < R) continue; g.fillStyle = '#fff'; g.beginPath(); g.arc(e[0], e[1], clamp(R * .06, 1.8, 5), 0, 7); g.fill(); if (S.fov < 1) label(m.n, e[0], e[1] + 22, 13, ink.dim, 'center'); }
  if (S.on.names && !quiet()) label(BODY[b].name, s[0] + R * (b === 'Saturn' && true_ > 3 ? 2.4 : 1) + 8, s[1] + 5, 15, ink.main, 'left', 600);
}
let ecl = false, shadow = null, sunAlt = 0, pal, ink = { main: '#eef3ee', dim: '#a9bdbf', hot: '#ff8f7a' }, meteors = [], lastM = 0;
const quiet = () => S.mode === 'game' && !game.done;
function drawDso(o) {
  const s = proj(PM, o.v); if (!seen(s)) return; const r = Math.max(7, o.size * D * F / 4 * 1.3), a = clamp((-6 - sunAlt) / 8, 0, 1) * (S.on.city ? .35 : 1); if (!a) return;
  g.globalAlpha = a * clamp(.75 - o.mag * .06, .3, .7); g.save(); g.translate(s[0], s[1]); if (o.type === 'galaxy') { g.rotate(.7); g.scale(1, o.size > 3 ? .8 : .4); } g.drawImage(o.type === 'nebula' ? PINK : HAZE, -r, -r, 2 * r, 2 * r); g.restore();
  if (S.fov < 12 && (o.type === 'globular' || o.type === 'open')) { // illustrative star scatter
    o.dots ||= Array.from({ length: o.type === 'globular' ? 420 : 45 }, (_, i) => { const q = tree(i + 3.1), w = tree(i * 1.7 + 9), d = o.type === 'globular' ? q ** 2 : Math.sqrt(q); return [Math.cos(w * 6.283) * d, Math.sin(w * 6.283) * d, .5 + tree(i + 77) * 1.1]; });
    g.globalAlpha = a * .8; g.fillStyle = '#eaf1ff'; for (const [x, y, z] of o.dots) { g.beginPath(); g.arc(s[0] + x * r * .8, s[1] + y * r * .8, z, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  if (S.on.names && !quiet() && S.fov < 60 && a > .3) label(o.name, s[0], s[1] + Math.min(r * .7, 90) + 16, 13, ink.dim, 'center');
}
function eclipses() {
  const s = P.Sun, m = P.Moon, sep = Math.acos(clamp(dot(s.v, m.v), -1, 1)) / D, cover = clamp((s.rad + m.rad - sep) / (2 * s.rad), 0, 1.05); ecl = sep < 1.5;
  if (sunAlt > -6) sunAlt = lerp(sunAlt, Math.min(sunAlt, -9), clamp((cover - .97) / .03, 0, 1)); // the sky only goes dark near totality
  shadow = null; const v = A.GeoVector('Moon', new Date(S.t), true), d = v.Length() * 149597870.7, q = unit(xyz(v)), sv = unit(xyz(A.GeoVector('Sun', new Date(S.t), true))), off = q.map((x, i) => -sv[i] - x);
  if (Math.hypot(...off) / D < 1.8) { const par = Math.asin(6378.1 / d) / D; shadow = { off, umb: 1.02 * (par + .0024 - .2666), pen: 1.02 * (par + .0024 + .2666) }; }
}
function draw(now) {
  if (S.solar) return;
  M0 = matAt(S.t); bodies(S.t); const { mul, C } = camera();
  const sa = altaz(M0, P.Sun.v), ma = altaz(M0, P.Moon.v); sunAlt = sa.alt; eclipses(); pal = palette(sunAlt); labels = headBox ? [headBox] : []; // no sky names behind the title
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  // sky
  const near = (1 + Math.cos((S.az - sa.az) * D)) / 2, hz = mix(pal[1], pal[2], near ** 2), grd = g.createLinearGradient(0, 0, 0, H), moonlit = clamp(ma.alt / 25, 0, 1) * P.Moon.lit;
  for (let i = 0; i <= 10; i++) { const h = Math.max(0, skyAt(cx, H * i / 10).alt); let c = mix(hz, pal[0], 1 - Math.exp(-h / 17)); if (sunAlt < 0) c = mix(c, [58, 88, 104], moonlit * .22); if (S.on.city) c = mix(c, [92, 84, 82], .42 * Math.exp(-h / 40)); grd.addColorStop(i / 10, css(c)); }
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const dark = clamp((-5 - sunAlt) / 11, 0, 1), lim = S.on.city ? Math.min(3.6, lerp(-2, 3.6, dark)) : lerp(-2, 6.6, clamp((-1 - sunAlt) / 14, 0, 1)) + (S.fov < 20 ? .5 : 0);
  // Milky Way
  if (S.on.milky && dark > .3) { const r = 3.4 * D * F / 2, k = (dark - .3) * (1 - moonlit * .55) * (S.on.city ? .08 : 1) * .16; for (const [v, l] of milky) { const p = proj(PM, v); if (!p || p[2] < -.2 || p[0] < -r || p[0] > W + r || p[1] < -r || p[1] > H + r) continue; g.globalAlpha = k * (.45 + l * .42); const q = r / (1 + p[2]) * 2; g.drawImage(HAZE, p[0] - q, p[1] - q, 2 * q, 2 * q); } g.globalAlpha = 1; }
  // grids
  if (S.on.grid) { g.beginPath(); for (let h = 15; h < 90; h += 15) seg(Array.from({ length: 73 }, (_, i) => hor(i * 5, h)), C); for (let a = 0; a < 360; a += 30) seg(Array.from({ length: 17 }, (_, i) => hor(a, i * 5)), C); g.strokeStyle = '#8fb4bb44'; g.lineWidth = 1; g.stroke(); for (let h = 15; h < 90; h += 15) { const p = proj(C, hor(S.az, h)); if (seen(p)) label(h + '°', p[0] + 4, p[1] - 4, 13, ink.dim); } }
  if (S.on.ecl) { g.beginPath(); seg(Array.from({ length: 121 }, (_, i) => { const a = i * 3 * D; return [Math.cos(a), Math.sin(a) * .91748, Math.sin(a) * .39778]; }), PM); g.setLineDash([6, 6]); g.strokeStyle = '#f0d58c99'; g.lineWidth = 1.3; g.stroke(); g.setLineDash([]); }
  const H_ = { proj: v => proj(PM, v), projH: v => proj(C, v), seen, label, ink, sunAlt, white: WHITE, quiet: quiet() };
  for (const f of hooks.back) f(g, H_);
  // constellation figures
  const cur = S.mode === 'tour' ? stops[S.stop]?.stop?.cons || [] : S.mode === 'obj' && S.sel?.con ? [S.sel.con] : S.mode === 'game' && (game.hint || game.done) && game.q?.con ? [game.q.con] : [];
  const la = clamp((-3 - sunAlt) / 6, 0, 1);
  for (const [id, ls] of lines) { const hot = cur.includes(id); if (!hot && (!S.on.lines || quiet() || S.mode === 'draw')) continue; g.beginPath(); for (const l of ls) seg(l, PM); g.globalAlpha = la || (hot ? .5 : 0); g.strokeStyle = hot ? ink.hot : '#7fa9b355'; g.lineWidth = hot ? 1.8 : 1; g.stroke(); g.globalAlpha = 1; }
  for (const m of S.mine) { g.beginPath(); for (const q of m.segs) seg(q, PM); g.strokeStyle = '#f0d58c'; g.lineWidth = 1.6; g.stroke(); const p = proj(PM, unit(m.segs.flat().reduce((a, b) => a.map((x, i) => x + b[i]), [0, 0, 0]))); if (seen(p) && !quiet()) label(m.name, p[0], p[1], 15, '#f0d58c', 'center', 600); }
  if (S.mode === 'draw') { g.beginPath(); for (const q of pen.segs) seg(q, PM); g.strokeStyle = ink.hot; g.lineWidth = 2; g.stroke(); for (const v of pen.segs.flat()) { const p = proj(PM, v); if (p) { g.beginPath(); g.arc(p[0], p[1], 8, 0, 7); g.stroke(); } } }
  // star trails: where each star was over the last four hours
  if (S.on.trails && dark > 0) { const ms = Array.from({ length: 25 }, (_, k) => mul(matAt(S.t - k * STEP))); g.lineWidth = 1.2; for (const s of stars) { if (s.mag > (S.fov > 40 ? 3.7 : 5)) break; g.beginPath(); let on = 0; for (const m of ms) { const p = proj(m, s.v); if (!p || p[2] < -.4) { on = 0; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = 1; } g.globalAlpha = dark * clamp(.75 - s.mag * .12, .2, .9); g.strokeStyle = COL[s.c]; g.stroke(); } g.globalAlpha = 1; }
  if (S.on.deep) dsoObj.forEach(drawDso);
  // stars
  const zoom = clamp(1.25 - S.fov / 200, .8, 1.25), tw = !calm.matches; let n = 0;
  for (const s of stars) {
    if (s.mag > lim) break; const p = proj(PM, s.v); if (!seen(p)) { s.p = null; continue; } s.p = p;
    const h = dot(M0[2], s.v), ext = h > 0 ? clamp(.35 + h * 2.6, 0, 1) : .35, r = clamp((6.6 - s.mag) * .5, .7, 4.2) * zoom; let a = clamp((lim - s.mag) * .6 + .3, 0, 1) * ext;
    if (tw && s.mag < 3) a *= 1 - (.32 * (1 - clamp(h * 1.4, 0, .8))) * (1 + Math.sin(now * .006 * (1 + (s.i % 7) / 7) + s.i)) / 2;
    g.globalAlpha = a; if (s.mag < 3.2) { const q = r * 4.2; g.drawImage(SPR[s.c], p[0] - q, p[1] - q, 2 * q, 2 * q); } else { g.fillStyle = COL[s.c]; if (r < .9) g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); else { g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); } }
  }
  g.globalAlpha = 1;
  for (const b of BODIES) if (b !== 'Moon') drawBody(b); drawBody('Moon');
  // shooting stars
  const sh = S.mode === 'tour' && stops[S.stop]?.shower;
  if (sh && !calm.matches && !anim) {
    const o = proj(PM, stops[S.stop].obj.v);
    if (o) { if (now - lastM > 1500) { lastM = now + Math.random() * 1500; meteors.push({ a: Math.random() * 6.283, d: 60 + Math.random() * 220, l: 90 + Math.random() * 130, s: now }); } g.setLineDash([3, 5]); g.strokeStyle = ink.hot; g.beginPath(); g.arc(o[0], o[1], 16, 0, 7); g.stroke(); g.setLineDash([]); }
    meteors = meteors.filter(m => now - m.s < 700); for (const m of meteors) { const k = Math.max(0, (now - m.s) / 700), e = m.d + m.l * k, b = Math.max(m.d, e - m.l * .5), c = Math.cos(m.a), q = Math.sin(m.a), G = g.createLinearGradient(o[0] + c * b, o[1] + q * b, o[0] + c * e, o[1] + q * e); G.addColorStop(0, '#fff0'); G.addColorStop(1, '#fff'); g.globalAlpha = 1 - k; g.strokeStyle = G; g.lineWidth = 2; g.beginPath(); g.moveTo(o[0] + c * b, o[1] + q * b); g.lineTo(o[0] + c * e, o[1] + q * e); g.stroke(); } g.globalAlpha = 1;
  }
  // labels
  const upv = v => !S.on.ground || dot(M0[2], v) > .02;
  if (S.on.names && !quiet() && la > .4) {
    const top = S.fov > 70 ? 1.3 : S.fov > 35 ? 2.2 : S.fov > 12 ? 3.6 : 7;
    for (const s of stars) { if (s.mag > Math.min(top, lim)) break; if (s.p && upv(s.v) && (s.name || S.fov < 20)) label(starName(s) || s.des || '', s.p[0] + 9, s.p[1] + 4, 13, '#c5d6d8'); }
    if (S.mode !== 'draw') for (const c of cons) { if (c[3] > (S.fov > 75 ? 1 : S.fov > 45 ? 2 : 3) && !cur.includes(c[0])) continue; const p = proj(PM, c.v ||= vec(c[4], c[5])); if (seen(p) && upv(c.v) && S.fov > 8) label(conName(c[0]), p[0], p[1], 15, cur.includes(c[0]) ? ink.hot : '#7fa9b3', 'center'); }
  }
  for (const f of hooks.sky) f(g, H_);
  // selection ring
  const t = S.mode === 'obj' ? S.sel : S.mode === 'game' && game.done ? game.q : null;
  if (t && t.kind !== 'con') { const p = proj(PM, t.v); if (seen(p) && S.fov > 1.2) { g.strokeStyle = ink.hot; g.lineWidth = 1.8; g.beginPath(); g.arc(p[0], p[1], 19, 0, 7); g.stroke(); } }
  // ground
  const far = window.planetario.profile ? ridge : a => hill(a, 0), nearH = window.planetario.profile ? a => hill(a, 1) - 2.2 : a => hill(a, 1);
  if (S.on.ground && S.fov < 3) { if (S.alt < Math.max(far(S.az), nearH(S.az))) { g.fillStyle = css(pal[3]); g.fillRect(0, 0, W, H); } }
  else if (S.on.ground && S.alt - S.fov * 1.6 < 26) {
    const shape = (f, c, st) => { g.beginPath(); g.rect(-10, -10, W + 20, H + 20); let on = 0; for (let a = 0; a < 360; a += st) { const v = hor(a, f(a)), z = dot(C[2], v), k = F / (1 + Math.max(z, -.99995)); const x = cx + k * dot(C[0], v), y = cy - k * dot(C[1], v); on ? g.lineTo(x, y) : g.moveTo(x, y); on = 1; } g.closePath(); g.fillStyle = css(c); g.fill('evenodd'); };
    shape(far, pal[3], 1); shape(a => nearH(a) + (tree(Math.round(a * 2)) ** 3) * 1.1 * (Math.round(a * 4) % 2), pal[4], .25);
    { // a small observatory on the hill
      const q = 152, b = nearH(q), d = [[-2, -.8], [-2, 1.4]]; for (let k = 0; k <= 12; k++) d.push([-2.2 * Math.cos(k * 15 * D), 1.4 + 2.1 * Math.sin(k * 15 * D)]); d.push([2, 1.4], [2, -.8]); const pt = ([x, y]) => proj(C, hor(q + x, b + y));
      const poly = (ps, c) => { ps = ps.map(pt); if (ps.some(p => !p || p[2] < 0)) return; g.beginPath(); ps.forEach(p => g.lineTo(p[0], p[1])); g.fillStyle = c; g.fill(); };
      poly(d, css(mix(pal[4], pal[3], .55))); poly([[.2, 3.5], [.9, 3.35], [.9, 1.5], [.2, 1.5]], css(pal[4])); if (sunAlt < 0) poly([[-1.2, .9], [-.6, .9], [-.6, -.1], [-1.2, -.1]], '#ffd59a');
    }
    const cardinal = T('N NE E SE S SW W NW', 'N NE E SE S SO O NO').split(' ');
    cardinal.forEach((c, i) => { const p = proj(C, hor(i * 45, -2.6)); if (seen(p)) label(c, p[0], p[1], i % 2 ? 14 : 20, i % 2 ? ink.dim : ink.main, 'center', 600); });
  }
  if (S.scope) { const r = Math.min(span() * .56, W * .46); g.fillStyle = '#010405'; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 2 * Math.PI, true); g.fill('evenodd'); g.strokeStyle = '#2b4a52'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  if (S.on.red) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ff3a22'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}

// ---------- the night bar and clock ----------
function drawBar() {
  $('strip').style.background = `linear-gradient(90deg,${N.sun.filter((_, i) => i % 3 === 0).map((h, i, a) => { const p = palette(h); return css(mix(p[0], p[2], .45)) + ' ' + (i / (a.length - 1) * 100).toFixed(1) + '%'; })})`;
  const m = path(BODY.Moon); $('moonup').style.background = `linear-gradient(90deg,${m.map((p, i) => (p.alt > -.8 ? '#f3ecd2' : '#0000') + ` ${i / 1.44}% ${(i + 1) / 1.44}%`)})`; $('moonup').title = T('Moon above the horizon', 'Luna sobre el horizonte');
  const hrs = []; for (let t = Math.ceil(N.noon / 36e5) * 36e5; t < N.noon + DAY; t += 36e5) { const h = +fmt(t, { hour: '2-digit', hour12: false }).slice(0, 2) % 24; if (h % (innerWidth < 640 ? 6 : 3) === 0) { const x = (t - N.noon) / DAY * 100; if (x > 3 && x < 94) hrs.push(`<span style="left:${x}%">${hm(t)}</span>`); } } $('hours').innerHTML = hrs.join('');
  $('ticks').innerHTML = stops.map((s, i) => i ? `<button data-i="${i}" style="left:${s.i / 1.44}%" title="${esc(title(s))}" aria-label="${esc(title(s))}"></button>` : '').join('');
}
let lastClock = '';
function clock() {
  const s = `${fmt(S.t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${hm(S.t)}${S.live ? T(', live', ', en directo') : ''}`;
  if (s !== lastClock) { $('clock').textContent = lastClock = s; headSize(); $('t').setAttribute('aria-valuetext', hm(S.t)); }
  $('t').value = (S.t - N.noon) / MIN;
}
function setNight(noon) { makeNight(noon); buildTour(); $('title').textContent = T(`The night over ${cityName()}`, `La noche en ${cityName()}`); }
function setPlace(when) {
  obs = new A.Observer(S.city.lat, S.city.lon, 0); Pt = It = -1e15; setNight(nightOf(when)); onPlace.forEach(f => f());
}
// The night to show for a moment: the coming one if it is morning and the Sun is already up
function nightOf(when) {
  let n = noonBefore(when);
  makeNight(n); const k = (when - n) / STEP; if (when - n > DAY / 2 && N.sun[Math.min(144, Math.floor(k))] > -.8) n = noonAfter(n);
  return n;
}

// ---------- cards ----------
const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l12-7.500z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>', voice: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>', prev: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>' };
let words = '', autoAt = 0, autoMs = 0, speaking = false;
function leave(keep) { // stop whatever the previous card had running
  stopAnim(); S.playing = false; S.speed = 600; S.stopAt = S.after = null; S.scope = false; cv.className = ''; if (!keep) { S.auto = false; hush(); } for (const f of onLeave) f(); icons();
}
function jump(o, t, fov, to) { // go to any date, near or far
  stopAnim(); if (t < N.noon || t > N.noon + DAY) setNight(noonBefore(t)); S.t = Math.max(N.noon, t - 75 * MIN); fly(o, { t, fov, az: S.az, alt: 38, ms: 2400, ...to });
}
function hush() { speaking = false; try { speechSynthesis.cancel(); } catch {} }
function say(s, end) { hush(); try { const u = new SpeechSynthesisUtterance(s); u.lang = S.lang === 'es' ? 'es-ES' : 'en-GB'; speaking = true; u.onend = u.onerror = () => { if (speaking) { speaking = false; end?.(); } }; speechSynthesis.speak(u); } catch { speaking = false; } }
const btn = (act, txt, cls = '', al = '') => `<button data-act="${act}" class="${cls}"${al ? ` aria-label="${esc(al)}" title="${esc(al)}"` : ''}>${txt}</button>`;
function card(html, foot) { $('body').innerHTML = html; $('foot').innerHTML = foot; $('foot').hidden = !foot; $('body').scrollTop = 0; layout(); }
function showStop(i, move = true) {
  leave(true); S.mode = 'tour'; S.stop = i = clamp(i, 0, stops.length - 1); S.sel = null; S.scope = false; const s = stops[i]; meteors = []; cv.className = '';
  if (!i) {
    S.auto = false; hush(); const lit = A.Illumination('Moon', new Date(at(72))).phase_fraction, up = stops.filter(q => q.planet).map(title);
    card(`<h2>${T("Tonight's tour", 'La visita de esta noche')}</h2><dl><dt>${T('Sunset', 'Puesta de sol')}</dt><dd>${N.set == null ? T('none', 'no hay') : hm(at(N.set))}</dd><dt>${T('Dark from', 'Oscuro desde')}</dt><dd>${N.th === -12 ? `${hm(at(N.a))} ${T('to', 'a')} ${hm(at(N.b))}` : T('no full darkness', 'no oscurece del todo')}</dd><dt>${T('Moon', 'Luna')}</dt><dd>${moonName(at(72))}, ${Math.round(lit * 100)}${T('%', ' %')}</dd><dt>${T('Planets', 'Planetas')}</dt><dd>${up.join(', ') || T('none in view', 'ninguno a la vista')}</dd></dl><ol>${stops.map((q, k) => k ? `<li><button data-go="${k}"><span>${hm(at(q.i))}</span><span>${esc(title(q))}</span></button></li>` : '').join('')}</ol>`, btn('next', T('Start the tour', 'Empezar la visita'), 'go') + btn('auto', ICON.play, 'icon', T('Play the tour by itself', 'Que avance sola')));
    if (move) { const first = stops[1]; const p = first ? path(first.obj)[first.i] : { az: S.city.lat < 0 ? 0 : 180 }; fly(null, { az: Math.abs(mod(p.az, 360) - 180) < 100 || S.city.lat < 0 ? p.az : 180, alt: 28, fov: s.fov, t: at(s.i) }); }
    return;
  }
  const d = details(s); words = `${title(s)}. ${whereText(d.p)}. ${d.text}`;
  card(`<small class="dim">${T(`Stop ${i} of ${stops.length - 1}, at ${hm(d.t)}`, `Parada ${i} de ${stops.length - 1}, a las ${hm(d.t)}`)}</small><h2>${esc(title(s))}</h2><p class="where">${whereText(d.p)}</p><div class="row">${s.obj.body || s.id === 'andromeda' ? btn('scope', T('Telescope', 'Telescopio')) : ''}${window.planetario.seenBtn(window.planetario.keyOfStop(s))}</div><p>${esc(d.text)}</p><p class="dim">${esc(d.see)}</p>`,
    btn('prev', ICON.prev, 'icon', T('Previous stop', 'Parada anterior')) + btn('next', i < stops.length - 1 ? T('Next', 'Siguiente') : T('Finish', 'Terminar'), 'go') + btn('auto', S.auto ? ICON.pause : ICON.play, 'icon', S.auto ? T('Pause the tour', 'Pausar la visita') : T('Play the tour by itself', 'Que avance sola')) + ('speechSynthesis' in window ? btn('voice', ICON.voice, 'icon', T('Read aloud', 'Leer en voz alta')) : ''));
  document.querySelector('[data-act=voice]')?.setAttribute('aria-pressed', S.voice);
  if (move) fly(s.obj, { fov: s.fov, t: d.t, ms: 3000 });
  autoAt = performance.now(); autoMs = 5000 + d.text.split(' ').length * 330;
  if (S.voice) say(words, () => S.auto && step(1)); else hush();
}
const step = k => showStop(S.stop + k >= stops.length ? 0 : S.stop + k);
function showObj(o, go = true) {
  if (S.mode !== 'obj') leave();
  bodies(S.t);
  if (S.mode === 'game' || S.mode === 'draw') cv.className = ''; hush(); S.auto = false; S.mode = 'obj'; S.sel = o; const tr = path(o), now = altaz(matAt(S.t), o.v), hs = tr.map(p => p.alt), r0 = cross0(hs, -.6, 1), s0 = cross0(hs, -.6, -1), k = best(tr, N.a, N.b, 90), b = o.body && P[o.body];
  const rows = [[T('Now', 'Ahora'), now.alt < 0 ? T('Below the horizon', 'Bajo el horizonte') : hidden(now) ? T('Behind the mountains', 'Tras las montañas') : `${Math.round(now.alt)}° ${T('up', 'de altura')}, ${dir(now.az)}`]];
  if (r0 != null) rows.push([T('Rises', 'Sale'), hm(at(r0))]); if (s0 != null) rows.push([T('Sets', 'Se pone'), hm(at(s0))]);
  if (window.planetario.profile && k.alt > 0) { const over = tr.map(p => p.alt - Math.max(0, ridge(p.az))), a = cross0(over, 0, 1), z = cross0(over, 0, -1); if (a != null && r0 != null && a - r0 > 1) rows.push([T('Clears the hills', 'Asoma del monte'), hm(at(a))]); if (z != null && s0 != null && s0 - z > 1) rows.push([T('Behind the hills', 'Tras el monte'), hm(at(z))]); }
  if (r0 == null && s0 == null) rows.push([T('Tonight', 'Esta noche'), hs[0] > 0 ? T('Never sets', 'No se pone') : T('Never rises here', 'No sale en este lugar')]);
  if (k.alt > 0 && o.body !== 'Sun') rows.push([T('Best at', 'Mejor hora'), `${hm(at(k.i))}, ${Math.round(k.alt)}°`]);
  if (o.mag != null) rows.push([T('Magnitude', 'Magnitud'), num(o.mag)]);
  if (o.des && o.des !== o.name) rows.push([T('Designation', 'Designación'), o.des]);
  if (b) { rows.push([T('Distance', 'Distancia'), light(b.dist)]); if (o.body !== 'Sun') rows.push([T('Lit', 'Iluminado'), Math.round(b.lit * 100) + T('%', ' %')]); }
  if (o.kind !== 'con') { const e = o.v, c = A.Constellation(mod(Math.atan2(e[1], e[0]) / D, 360) / 15, Math.asin(e[2]) / D); rows.push([T('Constellation', 'Constelación'), conName(c.symbol)]); }
  if (o.kind === 'star') rows.push([T('Colour', 'Color'), L([['Blue-white', 'Blanco azulado'], ['White', 'Blanco'], ['White', 'Blanco'], ['Yellow-white', 'Blanco amarillento'], ['Orange', 'Naranja'], ['Orange-red', 'Naranja rojizo']][bin(o.bv)])]);
  card(`<div><h2>${esc(o.name)}</h2><small class="dim">${esc(o.sub)}</small></div>${o.note ? `<p>${esc(o.note)}</p>` : ''}${o.con && MYTHS[o.con] ? `<p>${esc(L(MYTHS[o.con]))}</p>` : ''}<dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><div class="row">${o.kind === 'con' ? '' : btn('scope', S.scope ? T('Leave the telescope', 'Salir del telescopio') : T('Telescope', 'Telescopio'))}${k.alt > 5 && o.body !== 'Sun' ? btn('best', T('Go to its best hour', 'Ir a su mejor hora')) : ''}${o.body === 'Sun' ? '' : window.planetario.seenBtn(window.planetario.keyOf(o))}</div>`, btn('tour', T('Back to the tour', 'Volver a la visita'), 'go'));
  if (go) fly(o, { fov: o.kind === 'con' ? 50 : Math.min(S.fov, 50), ms: 1600 });
}
function scope() {
  const o = S.mode === 'obj' ? S.sel : stops[S.stop]?.id === 'andromeda' ? dsoObj[0] : stops[S.stop]?.obj; if (!o) return;
  S.scope = !S.scope; S.auto = false; fly(o, { fov: S.scope ? o.scope : 45, ms: 2200 }); const b = document.querySelector('[data-act=scope]'); if (b) b.textContent = S.scope ? T('Leave the telescope', 'Salir del telescopio') : T('Telescope', 'Telescopio');
}

// ---------- game: find it in the sky ----------
let game = {};
function goDark() { if (altaz(matAt(S.t), bodyAt('Sun', S.t).v).alt > -10) return at(clamp(N.a + 6, 0, 144)); return S.t; }
function startGame() {
  leave(); const t = goDark(), M = matAt(t), ok = (v, h) => altaz(M, v).alt > h;
  const pool = [...['Moon', 'Venus', 'Mars', 'Jupiter', 'Saturn'].filter(b => ok(bodyAt(b, t).v, 10)).map(b => BODY[b]), ...stars.filter(s => s.name && s.mag < 1.7 && ok(s.v, 14)).map(starObj), ...['Ori', 'Tau', 'Cas', 'UMa', 'Cyg', 'Gem', 'Leo', 'Sco', 'Sgr', 'Cru', 'Peg', 'Aur', 'Boo', 'Lyr', 'CMa', 'Per'].map(i => conObj(cons.find(c => c[0] === i))).filter(o => ok(o.v, 22))].sort(() => Math.random() - .5);
  game = { qs: pool.slice(0, 5), n: 0, score: 0 }; S.mode = 'game'; cv.className = 'aim'; fly(null, { az: S.az, alt: 40, fov: 95, t }); ask();
}
function ask() {
  const q = game.q = game.qs[game.n]; game.done = game.hint = false; if (!q) return endGame();
  card(`<small class="dim">${T(`Question ${game.n + 1} of ${game.qs.length}, ${game.score} points`, `Pregunta ${game.n + 1} de ${game.qs.length}, ${game.score} puntos`)}</small><h2>${T('Where is', '¿Dónde está')} ${esc(q.name)}?</h2><p>${T('Look around and tap it in the sky. Names and lines are hidden.', 'Mira alrededor y tócalo en el cielo. Los nombres y las líneas están ocultos.')}</p><p class="where" id="tip"></p>`, btn('hint', T('Hint', 'Pista')) + btn('tour', T('Leave', 'Salir')));
}
function guess(x, y) {
  if (game.done) return; const s = skyAt(x, y), q = altaz(M0, game.q.v), d = Math.acos(clamp(dot(hor(s.az, s.alt), hor(q.az, q.alt)), -1, 1)) / D, hit = d < (game.q.con ? 13 : Math.max(2.5, S.fov / 25)), pts = hit ? game.hint ? 1 : 2 : 0;
  game.score += pts; game.done = true; if (hit) tone(660, .2), setTimeout(() => tone(990, .25), 130); else tone(196, .2);
  card(`<h2>${hit ? T('Found it', '¡Lo encontraste!') : T('Not there', 'Ahí no era')}</h2><p>${hit ? T(`${pts} more points. You have ${game.score}.`, `${pts} puntos más. Llevas ${game.score}.`) : T(`You were ${Math.round(d)}° away, about ${Math.max(1, Math.round(d / 10))} fists at arm's length. ${game.q.name} is marked now.`, `Te quedaste a ${Math.round(d)}°, unos ${Math.max(1, Math.round(d / 10))} puños con el brazo extendido. Ahora está marcado: ${game.q.name}.`)}</p>`, btn('ask', game.n < game.qs.length - 1 ? T('Next question', 'Siguiente pregunta') : T('See the result', 'Ver el resultado'), 'go'));
  fly(game.q, { fov: 60, ms: 1400 });
}
function endGame() { S.mode = 'tour'; cv.className = ''; const max = game.qs.length * 2; card(`<h2>${game.score} ${T('of', 'de')} ${max}</h2><p>${game.score > max * .7 ? T('You know your way around this sky.', 'Te mueves muy bien por este cielo.') : T('Take the tour once more and try again.', 'Repite la visita y vuelve a intentarlo.')}</p>`, btn('game', T('Play again', 'Otra partida'), 'go') + btn('tour', T('To the tour', 'A la visita'))); }

// ---------- draw your own constellation ----------
let pen = { segs: [] };
function startDraw() { leave(); S.mode = 'draw'; pen = { segs: [[]] }; cv.className = 'aim'; fly(null, { az: S.az, alt: Math.max(S.alt, 25), fov: clamp(S.fov, 40, 80), t: goDark(), ms: 1200 }); drawCard(); }
function drawCard() {
  const v = $('cname')?.value || '';
  card(`<h2>${T('Draw a constellation', 'Dibuja una constelación')}</h2><p>${T('Tap one star after another to join them.', 'Toca una estrella tras otra para unirlas.')}</p><div class="row">${btn('undo', T('Undo', 'Deshacer'))}${btn('lift', T('New line', 'Otra línea'))}</div><label for="cname">${T('Name', 'Nombre')}</label><input id="cname" maxlength="40" value="${esc(v)}" placeholder="${T('The Teapot Cat', 'El Gato Cósmico')}">${S.mine.map((m, i) => `<div class="row"><span>${esc(m.name)}</span>${btn('del:' + i, T('Delete', 'Borrar'))}</div>`).join('')}`, btn('keep', T('Save', 'Guardar'), 'go') + btn('tour', T('Close', 'Cerrar')));
  document.querySelector('[data-act=keep]').disabled = !pen.segs.some(s => s.length > 1);
}

// ---------- sound ----------
let ac; function tone(f, vol = .15, len = 1.4) { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); for (const [k, v] of [[1, 1], [2.01, .3], [3.02, .1]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f * k; e.gain.setValueAtTime(0, ac.currentTime); e.gain.linearRampToValueAtTime(vol * v, ac.currentTime + .015); e.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + len); o.connect(e).connect(ac.destination); o.start(); o.stop(ac.currentTime + len); } } catch {} }
const starTone = o => tone([1047, 880, 784, 659, 523, 392][bin(o.bv ?? .8)] / (o.kind === 'body' ? 2 : 1), clamp(.22 - (o.mag ?? 3) * .03, .06, .25), 1.8);

// ---------- input ----------
function pick(x, y, only) {
  let b = null, bd = 1e9; const test = (o, p, r, bias) => { if (!seen(p)) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < r && d + bias < bd) { bd = d + bias; b = o; } };
  const up = v => !S.on.ground || dot(M0[2], v) > 0;
  for (const s of stars) if (s.p && up(s.v)) test(s, s.p, 26, s.mag * 2.5);
  if (b) b = starObj(b); if (only) return b;
  if (S.on.deep) for (const o of dsoObj) if (up(o.v)) test(o, proj(PM, o.v), 24, 4);
  for (const k of BODIES) if (up(P[k].v) && (P[k].mag < 5 || S.fov < 25)) test(BODY[k], proj(PM, P[k].v), Math.max(28, P[k].rad * D * F / 2), -12);
  return b;
}
const pts = new Map(); let moved = 0, pinch = 0;
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; pops(); });
cv.addEventListener('pointermove', e => {
  const q = pts.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (moved < 6) return;
  if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; return; }
  look(-dx, dy);
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { const had = pts.delete(e.pointerId); pinch = 0; if (n === 'pointerup' && had && moved < 6 && !pts.size) tap(e.clientX, e.clientY); });
function look(dx, dy) { if (S.compass) return window.planetario.nudge(dx * 2 / F / D); stopAnim(); S.track = null; const k = 2 / F / D; S.az = mod(S.az + dx * k / Math.max(.2, Math.cos(S.alt * D)), 360); S.alt = clamp(S.alt + dy * k, minAlt(), 90); dirty = true; }
function zoom(k) { stopAnim(); S.fov = clamp(S.fov * k, .012, 130); if (S.fov > 20) S.scope = false; dirty = true; }
function stopAnim() { if (anim) { S.t = anim.to.t; anim = null; } }
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
function tap(x, y) {
  if (anim) return; if (S.mode === 'game') return guess(x, y); const o = pick(x, y, S.mode === 'draw');
  if (o && S.on.sound) starTone(o);
  if (S.mode === 'draw') { if (o) { pen.segs.at(-1).push(o.v); drawCard(); dirty = true; } return; }
  if (o) { S.playing = false; icons(); showObj(o, false); } else if (S.mode === 'obj') showStop(S.stop, false);
}
cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (k) look(...k); else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-') zoom(1.25); else return; e.preventDefault(); });
const ACT = { next: () => step(1), prev: () => step(-1), scope, best: () => { const o = S.sel, k = best(path(o), N.a, N.b, 90); S.scope = false; fly(o, { t: at(k.i), fov: 50 }); }, tour: () => { cv.className = ''; showStop(S.stop); },
  auto: () => { S.auto = !S.auto; if (!S.stop) { S.auto = true; step(1); } else showStop(S.stop, false); }, voice: () => { S.voice = !S.voice; showStop(S.stop, false); },
  game: startGame, draw: startDraw, hint: () => { game.hint = true; $('tip').textContent = whereText(altaz(M0, game.q.v)); dirty = true; }, ask: () => { game.n++; ask(); },
  undo: () => { while (pen.segs.length > 1 && !pen.segs.at(-1).length) pen.segs.pop(); pen.segs.at(-1).pop(); drawCard(); dirty = true; }, lift: () => { if (pen.segs.at(-1).length) pen.segs.push([]); },
  keep: () => { S.mine.push({ name: $('cname').value.trim() || T('Untitled', 'Sin nombre'), segs: pen.segs.filter(s => s.length > 1) }); pen = { segs: [[]] }; $('cname').value = ''; save(); index(); drawCard(); dirty = true; },
  trails: () => { S.on.trails = !S.on.trails; save(); menus(); S.scope = false; if (S.on.trails) fly(null, { az: S.city.lat < 0 ? 180 : 0, alt: clamp(Math.abs(S.city.lat), 20, 70), fov: 90, t: goDark() }); dirty = true; }, surprise: () => { const M = matAt(S.t), l = catalog.filter(o => o.kind !== 'con' && o.v && o.body !== 'Sun' && altaz(M, o.v).alt > 15 && (o.mag ?? 0) < 4.2); if (l.length) showObj(l[Math.floor(Math.random() * l.length)]); } };
document.addEventListener('click', e => { const b = e.target.closest('[data-act],[data-go]'); if (!b) return; if (b.dataset.go) return showStop(+b.dataset.go); const a = b.dataset.act; if (b.closest('.pop')) pops(); const [n, arg] = a.split(':'); ACT[n]?.(arg); });
ACT.del = i => { S.mine.splice(+i, 1); save(); index(); drawCard(); dirty = true; };
$('ticks').onclick = e => { const i = e.target.dataset.i; if (i) showStop(+i); };
$('t').oninput = e => { stopAnim(); S.live = false; if (S.fov > 10) S.track = null; S.t = N.noon + e.target.value * MIN; dirty = true; };
function icons() { $('play').innerHTML = S.playing ? ICON.pause : ICON.play; }
$('play').onclick = () => { stopAnim(); S.playing = !S.playing; S.speed = 600; S.stopAt = null; S.live = false; if (S.fov > 10) S.track = null; icons(); };
$('now').onclick = () => { stopAnim(); S.playing = false; icons(); const t = Date.now(); const o = N.noon, n = nightOf(t); if (Math.abs(n - o) < 36e5) makeNight(o); else { setNight(n); if (S.mode === 'tour') showStop(0, false); } S.t = t; S.live = true; S.track = null; dirty = true; };
const shift = k => { stopAnim(); const m = S.t - N.noon; setNight(k > 0 ? noonAfter(N.noon) : noonBefore(N.noon - 36e5)); S.live = false; S.t = N.noon + m; if (S.mode === 'obj') showObj(S.sel, false); else if (S.mode === 'tour') showStop(0, false); dirty = true; };
$('back').onclick = () => shift(-1); $('fwd').onclick = () => shift(1);
function pops(id) { for (const p of ['layers', 'explore']) { const o = p === id && $(p).hidden; $(p).hidden = !o; $('b' + p).setAttribute('aria-expanded', o); } }
$('blayers').onclick = () => pops('layers'); $('bexplore').onclick = () => pops('explore');
function menus() {
  $('layers').innerHTML = LAYERS.map(l => `<label><input type="checkbox" id="l-${l[0]}"${S.on[l[0]] ? ' checked' : ''}>${T(l[1], l[2])}</label>`).join('');
  $('explore').innerHTML = [['weather', 'Worth going out?', '¿Merece la pena salir?', 'Clouds and Moon for the next nights', 'Nubes y Luna de las próximas noches'], ['events', 'Events calendar', 'Calendario de eventos', 'Eclipses, close pairs and meteor showers', 'Eclipses, encuentros y lluvias de estrellas'], ['iss', 'Space Station', 'Estación Espacial', 'When it passes over you', 'Cuándo pasa por encima de ti'], ['compass', 'Point at the sky', 'Apunta al cielo', 'The map follows your phone', 'El mapa sigue a tu móvil'], ['solar', 'Solar system in 3D', 'Sistema solar en 3D', 'Fly off to see the planets', 'Sal volando a ver los planetas'], ['myths', 'Figures and stories', 'Figuras e historias', 'The mythology of the constellations', 'La mitología de las constelaciones'], ['diary', 'Your diary', 'Tu diario', 'What you have seen, with goals', 'Lo que has visto, con logros'], ['game', 'Find it in the sky', 'Encuéntralo en el cielo', 'Five objects, no labels', 'Cinco astros, sin etiquetas'], ['draw', 'Draw a constellation', 'Dibuja una constelación', 'Join stars and name your own', 'Une estrellas y ponle nombre'], ['trails', S.on.trails ? 'Turn star trails off' : 'Star trails', S.on.trails ? 'Quitar las estelas' : 'Estelas de estrellas', 'Four hours in one long exposure', 'Cuatro horas en una larga exposición'], ['surprise', 'Surprise me', 'Sorpréndeme', 'Jump to something that is up now', 'Salta a algo visible ahora']].map(r => btn(r[0], `${T(r[1], r[2])}<small>${T(r[3], r[4])}</small>`)).join('') + btn('lang', T('Ver en español', 'Switch to English'));
  document.documentElement.classList.toggle('red', S.on.red); const c = getComputedStyle(document.documentElement); if (c.getPropertyValue('--hot')) ink.hot = '#ff8f7a';
}
ACT.lang = () => { S.lang = T('es', 'en'); save(); stars.forEach(s => s.o = null); Pt = -1e15; words_(); setNight(N.noon); index(); if (S.mode === 'obj' && S.sel.kind !== 'star' && S.sel.kind !== 'con') showObj(S.sel, false); else showStop(S.mode === 'tour' ? S.stop : 0, false); dirty = true; };
$('layers').onchange = e => { const k = e.target.id.slice(2); S.on[k] = e.target.checked; if (k === 'ground' || k === 'trails') S.alt = Math.max(S.alt, minAlt()); save(); menus(); $('l-' + k).focus(); if (k === 'sound' && S.on.sound) tone(784, .15); if (k === 'real') window.planetario.realHorizon(); dirty = true; };
function words_() {
  document.documentElement.lang = S.lang; for (const e of document.querySelectorAll('[data-t]')) e.textContent = L(e.dataset.t.split('|')); for (const e of document.querySelectorAll('[data-al]')) { const s = L(e.dataset.al.split('|')); e.setAttribute('aria-label', s); if (e.tagName === 'BUTTON') e.title = s; } $('q').placeholder = L($('q').dataset.ph.split('|')); $('card').setAttribute('aria-label', T('Guided tour', 'Visita guiada')); lastClock = ''; menus(); icons();
  $('city').innerHTML = `<option value="">${T('My own coordinates', 'Mis coordenadas')}</option>` + CITIES.map((c, i) => [T(c.name, CITY_ES[c.name] || c.name), i]).sort((a, b) => a[0].localeCompare(b[0])).map(c => `<option value="${c[1]}">${c[0]}</option>`).join('');
}
// place and date
$('bplace').onclick = () => { if (S.solar) ACT.sback(); pops(); const i = CITIES.findIndex(c => c.name === S.city.name); $('city').value = i < 0 ? '' : i; $('lat').value = S.city.lat; $('lon').value = S.city.lon; const p = new Intl.DateTimeFormat('en-CA', { timeZone: S.city.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(N.noon); $('date').value = p; $('dlg').showModal(); };
$('city').onchange = e => { const c = CITIES[e.target.value]; if (e.target.value !== '' && c) { $('lat').value = c.lat; $('lon').value = c.lon; } };
$('lat').oninput = $('lon').oninput = () => { $('city').value = ''; };
$('pcancel').onclick = () => $('dlg').close();
$('pf').onsubmit = e => { e.preventDefault(); const i = $('city').value, lon = +$('lon').value; S.city = i !== '' ? CITIES[i] : { name: '', custom: true, lat: +$('lat').value, lon, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }; const [y, m, d] = $('date').value.split('-').map(Number); obs = new A.Observer(S.city.lat, S.city.lon, 0); Pt = It = -1e15; anim = null; setNight(+A.SearchHourAngle('Sun', obs, 0, new Date(Date.UTC(y, m - 1, d, 6) - lon * 240e3)).time.date); save(); $('dlg').close(); lastClock = ''; onPlace.forEach(f => f()); showStop(0); };
// search
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let hits = [], hi = 0;
function index() { catalog = [...BODIES.map(b => BODY[b]), ...dsoObj, ...cons.filter((c, i) => cons.findIndex(q => q[0] === c[0]) === i).map(conObj), ...stars.filter(s => s.name || s.des).map(starObj)]; }
function search() { const q = norm($('q').value.trim()); hits = q ? catalog.map(o => { const n = norm(o.name + ' ' + (o.latin || '') + ' ' + (o.des || '') + ' ' + (o.kind === 'dso' || o.kind === 'body' ? o.sub + ' ' + (o.body || '') : '')), i = n.indexOf(q); return { o, s: i < 0 ? 99 : (i ? n[i - 1] === ' ' ? 1 : 2 : 0) }; }).filter(h => h.s < 99).sort((a, b) => a.s - b.s).slice(0, 6).map(h => h.o) : []; hi = 0; list(); }
function list() { $('hits').hidden = !$('q').value.trim(); $('hits').innerHTML = hits.map((o, i) => `<button data-h="${i}" class="${i === hi ? 'on' : ''}"><span style="flex:1">${esc(o.name)}</span><small>${esc(o.kind === 'dso' ? L(KINDS[o.type]) : o.sub)}</small></button>`).join('') || `<p style="padding:12px">${T('Nothing by that name', 'No hay nada con ese nombre')}</p>`; }
const open_ = o => { if (!o) return; S.scope = false; $('q').value = ''; list(); $('q').blur(); showObj(o); };
$('q').oninput = search; $('q').onfocus = () => pops(); $('q').onkeydown = e => { if (e.key === 'Enter') open_(hits[hi]); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { hi = mod(hi + (e.key === 'ArrowDown' ? 1 : -1), hits.length || 1); list(); e.preventDefault(); } else if (e.key === 'Escape') { $('q').value = ''; list(); } };
$('hits').onclick = e => { const b = e.target.closest('[data-h]'); if (b) open_(hits[b.dataset.h]); };

// ---------- loop ----------
let last = 0, lastDraw = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(100, now - last); last = now;
  if (anim) { const k = clamp((now - anim.s) / anim.ms, 0, 1), e = k * k * (3 - 2 * k), { f, to, d } = anim; S.az = mod(f.az + d * e, 360); S.alt = lerp(f.alt, to.alt, e); S.fov = Math.exp(lerp(Math.log(f.fov), Math.log(to.fov), e)); S.t = lerp(f.t, to.t, e); if (k === 1) { anim = null; if (S.mode === 'obj') showObj(S.sel, false); const f = S.after; S.after = null; f?.(); } dirty = true; }
  else { if (S.playing) { S.t += dt * S.speed; if (S.stopAt && S.t > S.stopAt) { S.playing = false; S.speed = 600; S.stopAt = null; icons(); } if (S.t > N.noon + DAY) { S.t = N.noon + DAY - MIN; S.playing = false; icons(); } dirty = true; } else if (S.live) { const t = Date.now(); if (t - S.t > 900) { S.t = t; dirty = true; } }
    if (S.track && S.fov < 10) { bodies(S.t); const p = altaz(matAt(S.t), S.track.v); S.az = p.az; S.alt = clamp(p.alt, -89, 90); } }
  if (S.auto && S.mode === 'tour' && S.stop && !anim) { const k = clamp((now - autoAt) / autoMs, 0, 1); $('prog').firstChild.style.width = k * 100 + '%'; if (k === 1 && !speaking) step(1); } else if (!S.auto) $('prog').firstChild.style.width = 0;
  if (dirty || (!calm.matches && now - lastDraw > 45)) { dirty = false; lastDraw = now; draw(now); clock(); }
}
function start(d) {
  if (d?.city) { S.city = d.city; S.lang = d.lang; }
  words_(); setPlace(d?.t || Date.now()); M0 = matAt(S.t); bodies(S.t); index(); $('msg').hidden = true; showStop(0); if (d?.stop) showStop(Math.min(d.stop, stops.length - 1));
  if (!d?.stop) { S.fov = anim.to.fov * 1.25; anim.f = { ...anim.to, az: S.az = mod(anim.to.az - 25, 360), alt: S.alt = anim.to.alt, fov: S.fov, t: S.t = anim.to.t - 50 * MIN }; anim.d = 25; }
  addEventListener('resize', () => { layout(); drawBar(); }); requestAnimationFrame(frame); document.fonts?.ready.then(() => { dirty = true; });
}
window.planetario = { S, get N() { return N; }, get stops() { return stops; }, get P() { return P; }, profile: null, hooks, onLeave, onPlace, altaz, matAt, showStop, showObj, T, L, esc, hm, fmt, num, dir, card, btn, ACT, BODY, vec, unit, dot, hor, bodyAt, at, conName, tone, save, menus, icons, leave, jump, nightOf, noonBefore, conObj: k => conObj(cons.find(c => c[0] === k)), get obs() { return obs; }, get stars() { return stars; }, get catalog() { return catalog; }, redraw() { dirty = true; }, live() { S.t = Date.now(); if (S.t > N.noon + DAY || S.t < N.noon - HRS2) setNight(nightOf(S.t)); S.live = true; }, look(az, alt) { S.az = mod(az, 360); S.alt = clamp(alt, minAlt(), 90); S.track = null; dirty = true; } }; // handy in the console and for tests
fetch('sky.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(j => {
  stars = j.stars.map((s, i) => ({ i, v: vec(s[0], s[1]), mag: s[2], bv: s[3], c: bin(s[3]), name: s[4] || '', des: s[5] || '' })); cons = j.constellations;
  lines = j.lines.map(([id, ls]) => [id, ls.map(l => l.reduce((o, x, i) => (i % 2 ? o.push(vec(l[i - 1], x)) : 0, o), []))]); milky = j.milkyway.map(m => [vec(m[0], m[1]), m[2]]);
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ city: S.city, lang: S.lang, t: S.t, stop: S.mode === 'tour' ? S.stop : 0 })); hot?.ready ? hot.ready(start) : start(hot?.data);
}).catch(e => { console.error(e); $('msg').hidden = false; $('msg').firstChild.textContent = T('The star catalogue did not load. Open this page through a web server, not as a file.', 'No se ha cargado el catálogo de estrellas. Abre la página con un servidor web, no como archivo.'); });
}
