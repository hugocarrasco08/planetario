/* Events calendar, weather, space station, diary, compass, real horizon and mythology figures.
   Uses the small interface that app.js leaves in window.planetario. */
{
const X = window.planetario, { S, T, L, esc, hm, fmt, num, card, btn, ACT, BODY, vec, unit, dot, hor, altaz, matAt, bodyAt, at } = X, A = Astronomy;
const MIN = 6e4, HR = 36e5, DAY = 864e5, $ = id => document.getElementById(id), pause = () => new Promise(r => setTimeout(r));
const jget = async (u, ms = 12000) => { const r = await fetch(u, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Error(r.status); return r.json(); };
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage[k] || 'null'); localStorage[k] = JSON.stringify(v); } catch { return null; } };
const back = () => btn('tour', T('Back to the tour', 'Volver a la visita'));
const day = (t, o = { day: 'numeric', month: 'short' }) => fmt(t, o);
let panel = '', comp = null; const open = (name, html, foot) => { if (!(name === 'compass' && comp)) X.leave(); S.mode = 'panel'; panel = name; card(html, foot ?? back()); };
const showing = n => S.mode === 'panel' && panel === n;
const Eq = (b, t) => bodyAt(b, t).v, sunAlt = t => altaz(matAt(t), Eq('Sun', t)).alt;

// ---------- calendar of events ----------
let evs = [], evKey = '';
function visible(bs, t, reach = 20 * HR, sun = -6) { // nearest moment at which all these bodies are up in a dark enough sky
  for (let d = 0; d <= reach; d += 30 * MIN) for (const s of d ? [1, -1] : [1]) { const q = t + s * d, M = matAt(q); if (altaz(M, Eq('Sun', q)).alt < sun && bs.every(b => altaz(M, Eq(b, q)).alt > 6)) return q; }
  return null;
}
const nm = b => T(b, BODY_ES[b]), the = b => b === 'Moon' ? T('the Moon', 'la Luna') : nm(b);
async function findEvents(from) {
  const end = from + 370 * DAY, out = [], d0 = new Date(from), add = (t, kind, title, text, bs, o = {}) => { t = +t; if (t >= from - DAY && t < end) out.push({ t, kind, title, text, bs, fov: 40, ...o }); };
  for (let e = A.SearchLunarEclipse(d0); +e.peak.date < end; e = A.NextLunarEclipse(e.peak)) { const k = { total: ['Total lunar eclipse', 'Eclipse total de Luna'], partial: ['Partial lunar eclipse', 'Eclipse parcial de Luna'], penumbral: ['Penumbral lunar eclipse', 'Eclipse penumbral de Luna'] }[e.kind], half = (e.sd_partial || e.sd_penum) * MIN, p = +e.peak.date;
    let best = null; for (let d = 0; d <= half && best == null; d += 10 * MIN) for (const s of [-1, 1]) if (altaz(matAt(p + s * d), Eq('Moon', p + s * d)).alt > 2) { best ??= p + s * d; } // the shadow can only be seen while the Moon is up
    add(p, 'eclipse', k, e.kind === 'penumbral' ? ['The Moon only crosses the faint outer shadow of the Earth. The change is very subtle.', 'La Luna solo cruza la sombra exterior y tenue de la Tierra. El cambio es muy sutil.'] : [`The Earth's shadow covers the Moon for ${Math.round(e.sd_partial * 2)} minutes${e.sd_total ? `, and for ${Math.round(e.sd_total * 2)} of them completely. It then turns copper red` : ''}.`, `La sombra de la Tierra tapa la Luna durante ${Math.round(e.sd_partial * 2)} minutos${e.sd_total ? `, y ${Math.round(e.sd_total * 2)} de ellos por completo. Entonces se vuelve rojo cobrizo` : ''}.`], ['Moon'], { see: best, fov: 1.4, scope: true }); }
  for (let e = A.SearchLocalSolarEclipse(d0, X.obs), i = 0; i < 4 && +e.peak.time.date < end; e = A.NextLocalSolarEclipse(e.peak.time, X.obs), i++) if (e.peak.altitude > 0) { const pc = Math.round(e.obscuration * 100); add(e.peak.time.date, 'eclipse', e.kind === 'total' ? ['Total solar eclipse', 'Eclipse total de Sol'] : e.kind === 'annular' ? ['Annular solar eclipse', 'Eclipse anular de Sol'] : ['Partial solar eclipse', 'Eclipse parcial de Sol'], [`From here the Moon covers ${pc}% of the Sun, from ${hm(+e.partial_begin.time.date)} to ${hm(+e.partial_end.time.date)}. Never look at it without certified eclipse glasses.`, `Desde aquí la Luna tapa el ${pc} % del Sol, de ${hm(+e.partial_begin.time.date)} a ${hm(+e.partial_end.time.date)}. No lo mires nunca sin gafas de eclipse homologadas.`], ['Sun'], { see: +e.peak.time.date, fov: 1.4, scope: true }); }
  for (let q = A.SearchMoonQuarter(d0); +q.time.date < end; q = A.NextMoonQuarter(q)) if (q.quarter === 2 || q.quarter === 0) { const f = q.quarter === 2, km = A.Equator('Moon', q.time, X.obs, false, true) && A.GeoVector('Moon', q.time, false).Length() * 149597870.7, big = f && km < 361000; add(q.time.date, 'moon', f ? big ? ['Full supermoon', 'Superluna llena'] : ['Full Moon', 'Luna llena'] : ['New Moon', 'Luna nueva'], f ? [`It is ${Math.round(km / 1000) * 1000} km away. It rises around sunset.`, `Está a ${num(Math.round(km / 1000) * 1000, 0)} km. Sale alrededor de la puesta de sol.`] : ['No moonlight all night: the best dates for galaxies and the Milky Way.', 'Ninguna luz de Luna en toda la noche: las mejores fechas para galaxias y la Vía Láctea.'], f ? ['Moon'] : [], f ? {} : { see: null, dark: true }); }
  await pause();
  for (const b of ['Mars', 'Jupiter', 'Saturn']) { const t = A.SearchRelativeLongitude(b, 0, d0); add(t.date, 'planet', [`${b} at its best`, `${nm(b)} en su mejor momento`], ['It is opposite the Sun: closest, brightest and up all night.', 'Está en oposición: lo más cerca, lo más brillante y visible toda la noche.'], [b]); }
  for (const b of ['Mercury', 'Venus']) for (let e = A.SearchMaxElongation(b, d0), i = 0; i < 8 && +e.time.date < end; e = A.SearchMaxElongation(b, e.time.AddDays(5)), i++) { const m = e.visibility === 'morning'; add(e.time.date, 'planet', [`${b} at its farthest from the Sun`, `${nm(b)} en su mayor separación del Sol`], [`Look for it ${m ? 'before dawn' : 'after sunset'}, ${Math.round(e.elongation)}° from the Sun.`, `Búscalo ${m ? 'antes de amanecer' : 'tras la puesta de sol'}, a ${Math.round(e.elongation)}° del Sol.`], [b], { sun: -4 }); }
  await pause();
  // close pairs: sample geocentric directions every six hours and refine each minimum with a parabola
  const pl = ['Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], n = Math.floor((end - from) / (6 * HR)), dirs = Object.fromEntries([...pl, 'Sun'].map(b => [b, []]));
  for (let i = 0; i <= n; i++) { const q = A.MakeTime(new Date(from + i * 6 * HR)); for (const b of [...pl, 'Sun']) { const v = A.GeoVector(b, q, true); dirs[b].push(unit([v.x, v.y, v.z])); } if (i % 150 === 0) await pause(); }
  const sep = (a, b, i) => Math.acos(Math.min(1, dot(dirs[a][i], dirs[b][i]))) * 180 / Math.PI;
  for (let x = 0; x < pl.length; x++) for (let y = x + 1; y < pl.length; y++) { const a = pl[x], b = pl[y], lim = a === 'Moon' ? 3.2 : 1.6; let p2 = 99, p1 = sep(a, b, 0);
    for (let i = 1; i <= n; i++) { const s = sep(a, b, i); if (p1 < p2 && p1 <= s && p1 < lim + (a === 'Moon' ? 2 : 0) && sep('Sun', b, i - 1) > 13) { const [u, v, w] = [p2 ** 2, p1 ** 2, s ** 2], k = (u - w) / (2 * (u - 2 * v + w)) || 0, m = Math.sqrt(Math.max(0, v - (u - w) * k / 4)); if (m < lim) add(from + (i - 1 + k) * 6 * HR, 'pair', [`${a === 'Moon' ? 'The Moon' : a} beside ${b}`, `${a === 'Moon' ? 'La Luna' : nm(a)} junto a ${nm(b)}`], [`They pass ${m < .5 ? 'less than half a degree' : num(m) + '°'} apart. A finger at arm's length covers about 1.5°.`, `Pasan a ${m < .5 ? 'menos de medio grado' : num(m) + '°'} uno de otro. Un dedo con el brazo extendido tapa unos 1,5°.`], [a, b], { fov: 9, sun: -4 }); } p2 = p1; p1 = s; } }
  await pause();
  const y0 = d0.getUTCFullYear(); for (const y of [y0, y0 + 1]) { for (const s of SHOWERS) add(Date.UTC(y, s[1] - 1, s[2], 23), 'shower', [`Peak of the ${s[0][0]}`, `Máximo de las ${s[0][1]}`], [`Up to about ${s[5]} meteors an hour under a perfect sky. ${s[6][0]}`, `Hasta unos ${s[5]} meteoros por hora con un cielo perfecto. ${s[6][1]}`], [], { shower: s, see: null }); const q = A.Seasons(y); for (const [k, e, sp] of [['mar_equinox', 'March equinox', 'Equinoccio de marzo'], ['jun_solstice', 'June solstice', 'Solsticio de junio'], ['sep_equinox', 'September equinox', 'Equinoccio de septiembre'], ['dec_solstice', 'December solstice', 'Solsticio de diciembre']]) add(q[k].date, 'season', [e, sp], k.includes('eq') ? ['Day and night last almost the same everywhere.', 'El día y la noche duran casi lo mismo en todo el mundo.'] : ['The longest day in one hemisphere is the shortest in the other.', 'El día más largo en un hemisferio es el más corto en el otro.'], [], { see: null }); }
  out.sort((a, b) => a.t - b.t); let i = 0;
  for (const e of out) { if (e.see === undefined) e.see = visible(e.bs, e.t, 20 * HR, e.sun); if (e.shower) { const v = vec(e.shower[3], e.shower[4]); let top = 12; for (let d = -6; d <= 7; d += .5) { const q = e.t + d * HR, M = matAt(q); if (altaz(M, Eq('Sun', q)).alt < -10) { const h = altaz(M, v).alt; if (h > top) { top = h; e.see = q; } } } } if (++i % 6 === 0) await pause(); }
  return out;
}
const KIND = { all: ['Everything', 'Todo'], eclipse: ['Eclipses', 'Eclipses'], pair: ['Close pairs', 'Encuentros'], planet: ['Planets', 'Planetas'], shower: ['Meteors', 'Estrellas fugaces'], moon: ['Moon', 'Luna'], season: ['Seasons', 'Estaciones'] };
let kind = 'all';
ACT.events = async () => {
  const from = Math.floor(Date.now() / DAY) * DAY, key = [X.obs.latitude, X.obs.longitude, S.lang, from].join();
  open('events', `<h2>${T('Next twelve months', 'Próximos doce meses')}</h2><p class="dim">${T('Working out the events for your place', 'Calculando los eventos para tu lugar')}</p>`);
  if (key !== evKey) { const r = await findEvents(from); evs = r; evKey = key; } if (showing('events')) listEvents();
};
function listEvents() {
  let m = ''; const rows = evs.map((e, i) => [e, i]).filter(([e]) => kind === 'all' || e.kind === kind).map(([e, i]) => { const mm = day(e.t, { month: 'long', year: 'numeric' }), h = mm !== m ? `<li class="month">${m = mm}</li>` : ''; return `${h}<li><button data-act="ev:${i}"><span>${day(e.t, { day: 'numeric' })}</span><span>${esc(L(e.title))}${e.bs.length && !e.see ? `<small>${T('Not visible from here', 'No visible desde aquí')}</small>` : ''}</span></button></li>`; }).join('');
  card(`<h2>${T('Next twelve months', 'Próximos doce meses')}</h2><select id="evkind" aria-label="${T('Kind of event', 'Tipo de evento')}">${Object.entries(KIND).map(([k, v]) => `<option value="${k}"${k === kind ? ' selected' : ''}>${L(v)}</option>`).join('')}</select><ol>${rows || `<li>${T('Nothing of this kind in the next year', 'Nada de este tipo en el próximo año')}</li>`}</ol>`, back());
  $('evkind').onchange = e => { kind = e.target.value; listEvents(); $('evkind').focus(); };
}
ACT.ev = i => {
  const e = evs[i], t = e.see || e.t, hour = e.kind === 'season' ? null : t; open('event', `<small class="dim">${day(e.t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</small><h2>${esc(L(e.title))}</h2>${e.bs.length || e.shower ? `<p class="where">${e.see ? T(`Best from here at ${hm(e.see)}`, `Mejor desde aquí a las ${hm(e.see)}`) + (day(e.see) !== day(e.t) ? T(` on ${day(e.see)}`, ` del ${day(e.see)}`) : '') : T('Not visible from here', 'No visible desde aquí')}</p>` : ''}<p>${esc(L(e.text))}</p>${e.scope && e.see ? `<div class="row">${btn('evplay', T('Play it', 'Verlo en movimiento'))}</div>` : ''}`, btn('events', T('Calendar', 'Calendario'), 'go') + back());
  let o = null; if (e.bs.length === 1) o = BODY[e.bs[0]]; else if (e.bs.length) { const [a, b] = e.bs; o = { id: 'pair', kind: 'point', v: unit(Eq(a, t).map((x, k) => x + Eq(b, t)[k])) }; } else if (e.shower) o = { id: 'sh', kind: 'point', v: vec(e.shower[3], e.shower[4]) };
  if (e.bs.length && !e.see) { X.jump(null, e.t, 80); return; } S.scope = !!e.scope; X.jump(o, t, e.shower ? 75 : e.fov); if (e.dark) X.jump(null, e.t, 90);
};
ACT.evplay = () => { S.t -= 80 * MIN; S.speed = 600; S.playing = true; X.icons(); };

// ---------- is it worth going out tonight? ----------
const wx = {};
async function forecast() { const k = `${S.city.lat.toFixed(2)},${S.city.lon.toFixed(2)}`; if (wx[k] && Date.now() - wx[k].at < HR) return wx[k]; const j = await jget(`https://api.open-meteo.com/v1/forecast?latitude=${S.city.lat.toFixed(2)}&longitude=${S.city.lon.toFixed(2)}&hourly=cloud_cover,temperature_2m,wind_speed_10m&forecast_days=7&past_days=1&timeformat=unixtime&timezone=GMT`); return wx[k] = { at: Date.now(), h: j.hourly }; }
ACT.weather = async () => {
  open('weather', `<h2>${T('Worth going out?', '¿Merece la pena salir?')}</h2><p class="dim">${T('Checking the clouds', 'Mirando las nubes')}</p>`);
  let f; try { f = await forecast(); } catch { f = null; } if (!showing('weather')) return;
  if (!f) return open('weather', `<h2>${T('Worth going out?', '¿Merece la pena salir?')}</h2><p>${T('The forecast cannot be reached from here. Pages opened inside Claude are not allowed to load it: open the planetarium on your computer or from its own address.', 'Desde aquí no se puede consultar la previsión. Las páginas abiertas dentro de Claude no pueden cargarla: abre el planetario en tu ordenador o desde su propia dirección.')}</p>`);
  let n = X.nightOf(Date.now()); const rows = [];
  for (let d = 0; d < 6; d++, n += DAY) {
    const hs = f.h.time.map((t, i) => ({ t: t * 1000, c: f.h.cloud_cover[i], T: f.h.temperature_2m[i], w: f.h.wind_speed_10m[i] })).filter(h => h.t > n && h.t < n + DAY && h.t > Date.now() - HR && h.c != null && sunAlt(h.t) < -9); if (!hs.length) continue;
    let b = null; for (let i = 0; i < hs.length; i++) { const w = hs.slice(i, i + 2), c = w.reduce((a, h) => a + h.c, 0) / w.length; if (!b || c < b.c - 3) b = { ...hs[i], c }; }
    const mo = altaz(matAt(b.t), Eq('Moon', b.t)).alt, lit = A.Illumination('Moon', new Date(b.t)).phase_fraction;
    rows.push({ hs, b, lvl: b.c < 25 ? 0 : b.c < 60 ? 1 : 2, moon: mo > 0 && lit > .5 ? lit : 0 });
  }
  X.wxRows = rows; const V = [['Yes, go out', 'Sí, sal'], ['Some gaps in the clouds', 'Habrá claros'], ['Better another night', 'Mejor otra noche']], r = rows[0]; if (!r) return open('weather', `<p>${T('It does not get dark in the next few nights.', 'No oscurece en las próximas noches.')}</p>`);
  open('weather', `<h2>${L(V[r.lvl])}</h2><p class="where">${T(`Clearest around ${hm(r.b.t)}, with ${Math.round(r.b.c)}% cloud`, `Lo más despejado, hacia las ${hm(r.b.t)}, con ${Math.round(r.b.c)} % de nubes`)}</p><p>${T(`${Math.round(r.b.T)} °C and wind of ${Math.round(r.b.w)} km/h.`, `${Math.round(r.b.T)} °C y viento de ${Math.round(r.b.w)} km/h.`)} ${r.moon ? T(`The Moon is up and ${Math.round(r.moon * 100)}% lit: good for planets and the Moon itself, poor for galaxies.`, `La Luna está alta e iluminada al ${Math.round(r.moon * 100)} %: buena noche para planetas y para la propia Luna, mala para galaxias.`) : T('No moonlight at that hour: good for galaxies and clusters.', 'Sin luz de Luna a esa hora: buena para galaxias y cúmulos.')}</p><ol class="wx">${rows.map((q, i) => `<li><button data-act="wxgo:${i}"><span>${day(q.b.t < X.nightOf(Date.now()) + DAY ? X.nightOf(Date.now()) : q.hs[0].t, { weekday: 'short', day: 'numeric' })}</span><span>${L(V[q.lvl])}<i class="hrs" aria-hidden="true">${q.hs.map(h => `<b style="height:${Math.max(6, 100 - h.c)}%"></b>`).join('')}</i></span></button></li>`).join('')}</ol><small class="dim">${T('Taller bars mean clearer hours. Forecast by', 'Barra más alta, hora más despejada. Previsión de')} <a href="https://open-meteo.com/">Open-Meteo</a></small>`);
};
ACT.wxgo = i => { const q = X.wxRows[i]; X.jump(null, q.b.t, 85); };

// ---------- International Space Station ----------
let sat = null, passes = [], issT = 0;
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
async function loadIss() {
  if (sat) return; if (!window.satellite) await script('https://cdn.jsdelivr.net/npm/satellite.js@6.0.1/dist/satellite.min.js');
  let e = store('planetario_iss'); if (!e || Date.now() - e.at > 6 * HR) { try { e = { at: Date.now(), om: (await jget('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=JSON', 8000))[0] }; store('planetario_iss', e); } catch { const f = (await jget('iss.json'))[0]; if (!e || Date.parse(f.EPOCH) > Date.parse(e.om.EPOCH)) e = { om: f }; } }
  sat = satellite.json2satrec(e.om); issT = Date.parse(e.om.EPOCH + 'Z');
}
function iss(t) { // direction from the observer, and whether the Sun shines on it
  const d = new Date(t), p = satellite.propagate(sat, d)?.position; if (!p) return null; const g = satellite.gstime(d), la = X.obs.latitude * Math.PI / 180, lo = X.obs.longitude * Math.PI / 180, k = satellite.ecfToLookAngles({ latitude: la, longitude: lo, height: 0 }, satellite.eciToEcf(p, g));
  return { alt: k.elevation * 180 / Math.PI, az: k.azimuth * 180 / Math.PI, km: k.rangeSat, p, d };
}
function sunlit(q) { const e = A.Equator('Sun', q.d, X.obs, true, true).vec, s = unit([e.x, e.y, e.z]), p = [q.p.x, q.p.y, q.p.z], along = dot(p, s); return along > 0 || Math.hypot(...p.map((x, i) => x - s[i] * along)) > 6378; }
function findPasses(from, days = 10) {
  const out = []; let cur = null;
  for (let t = from; t < from + days * DAY; t += 30e3) { const q = iss(t); if (!q) break; if (q.alt < 10) { if (cur) { if (cur.pts.length > 2) out.push(cur); cur = null; } if (q.alt < -20) t += 4 * MIN; continue; } if (sunAlt(t) > -5 || !sunlit(q)) { if (cur) { if (cur.pts.length > 2) out.push(cur); cur = null; } continue; } (cur ||= { pts: [] }).pts.push({ t, alt: q.alt, az: q.az }); }
  return out.map(p => { const a = p.pts[0].t - 30e3, b = p.pts.at(-1).t + 30e3, pts = []; for (let t = a; t <= b; t += 5e3) { const q = iss(t); if (q.alt >= 10 && sunlit(q)) pts.push({ t, alt: q.alt, az: q.az }); } return { pts, top: pts.reduce((m, q) => q.alt > m.alt ? q : m) }; });
}
ACT.iss = async () => {
  open('iss', `<h2>${T('Space Station', 'Estación Espacial')}</h2><p class="dim">${T('Working out the passes', 'Calculando los pasos')}</p>`);
  try { await loadIss(); } catch (e) { console.error(e); if (showing('iss')) open('iss', `<h2>${T('Space Station', 'Estación Espacial')}</h2><p>${T('The orbit data could not be loaded.', 'No se han podido cargar los datos de la órbita.')}</p>`); return; }
  await pause(); const old = (Date.now() - issT) / DAY; passes = findPasses(Date.now()); if (!showing('iss')) return;
  open('iss', `<h2>${T('Space Station', 'Estación Espacial')}</h2><p>${T('It looks like a very bright star that crosses the sky in a few minutes, without blinking. These are the passes you can see in the next ten days.', 'Parece una estrella muy brillante que cruza el cielo en pocos minutos, sin parpadear. Estos son los pasos que podrás ver en los próximos diez días.')}</p>${old > 7 ? `<p class="where">${T(`The orbit data are ${Math.round(old)} days old, so times may be off by minutes.`, `Los datos de la órbita tienen ${Math.round(old)} días, así que las horas pueden fallar por minutos.`)}</p>` : ''}<ol class="wide">${passes.map((p, i) => `<li><button data-act="pass:${i}"><span>${day(p.pts[0].t, { weekday: 'short', day: 'numeric' })} ${hm(p.pts[0].t)}</span><span>${T(`${X.dir(p.pts[0].az)} to ${X.dir(p.pts.at(-1).az)}`, `del ${X.dir(p.pts[0].az)} al ${X.dir(p.pts.at(-1).az)}`)}<small>${Math.round(p.top.alt)}° ${T('at its highest', 'en lo más alto')}, ${num((p.pts.at(-1).t - p.pts[0].t) / MIN, 0)} min</small></span></button></li>`).join('') || `<li>${T('No visible passes in this period', 'No hay pasos visibles en este periodo')}</li>`}</ol>`);
};
let pass = null;
ACT.pass = i => { pass = passes[i]; const p = pass, a = p.pts[0], z = p.pts.at(-1);
  open('pass', `<small class="dim">${day(a.t, { weekday: 'long', day: 'numeric', month: 'long' })}</small><h2>${T('Space Station', 'Estación Espacial')}</h2><dl><dt>${T('Appears', 'Aparece')}</dt><dd>${fmt(a.t, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}, ${X.dir(a.az)}</dd><dt>${T('Highest', 'Más alta')}</dt><dd>${hm(p.top.t)}, ${Math.round(p.top.alt)}° ${X.dir(p.top.az)}</dd><dt>${T('Disappears', 'Desaparece')}</dt><dd>${hm(z.t)}, ${X.dir(z.az)}</dd></dl><p class="dim">${T('Shown 20 times faster than real life.', 'Se muestra 20 veces más rápido que en la realidad.')}</p><div class="row">${btn('pass:' + i, T('Play again', 'Repetir'))}${seenBtn('ISS')}</div>`, btn('iss', T('All passes', 'Ver todos'), 'go') + back());
  X.jump(null, a.t - 20e3, 105, { az: p.top.az, alt: Math.min(60, Math.max(38, p.top.alt * .7)) }); S.after = () => { S.speed = 20; S.playing = true; S.stopAt = z.t + 10e3; X.icons(); }; };
X.hooks.sky.push((g, h) => {
  if (!sat || Math.abs(S.t - issT) > 12 * DAY) return; const p = pass && Math.abs(S.t - pass.pts[0].t) < 30 * MIN ? pass : null;
  if (p) { g.beginPath(); let on = 0; for (const q of p.pts) { const s = h.projH(hor(q.az, q.alt)); if (!s) { on = 0; continue; } on ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); on = 1; } g.setLineDash([4, 6]); g.strokeStyle = h.ink.hot; g.lineWidth = 1.6; g.stroke(); g.setLineDash([]); }
  const q = iss(S.t); if (!q || q.alt < 0 || h.sunAlt > -3 || !sunlit(q)) return; const s = h.projH(hor(q.az, q.alt)); if (!h.seen(s)) return; g.drawImage(h.white, s[0] - 16, s[1] - 16, 32, 32); h.label(T('Space Station', 'Estación Espacial'), s[0] + 12, s[1] + 5, 15, h.ink.main, 'left', 600);
});

// ---------- diary ----------
let log = store('planetario_diario') || [], shared = null;
const has = k => log.some(e => e.k === k);
const seenBtn = k => btn('seen:' + encodeURIComponent(k), has(k) ? T('In your diary', 'En tu diario') : T('I have seen it', 'Lo he visto'));
X.seenBtn = seenBtn;
X.keyOf = o => o.kind === 'body' ? o.body : o.kind === 'star' ? 'star:' + (X.stars[o.id.slice(1)].name || o.des) : o.kind === 'dso' ? 'dso:' + DSOS[o.id.slice(1)][0][0] : o.kind === 'con' ? 'con:' + o.con : null;
X.keyOfStop = s => s.obj.body || (s.shower ? 'shower:' + s.shower[0][0] : s.id === 'andromeda' ? 'dso:Andromeda Galaxy' : s.id === 'clouds' ? 'dso:Large Magellanic Cloud' : 'con:' + s.stop.cons[0]);
function nameOf(k) { const [a, b] = k.split(':'); return a === 'ISS' ? T('Space Station', 'Estación Espacial') : a === 'star' ? T(b, STAR_ES[b] || b) : a === 'dso' ? L(DSOS.find(d => d[0][0] === b)?.[0] || [b, b]) : a === 'con' ? X.conName(b) : a === 'shower' ? L(SHOWERS.find(s => s[0][0] === b)?.[0] || [b, b]) : BODY[a]?.name || k; }
const persist = e => { store('planetario_diario', log); shared?.put(e); };
ACT.seen = k => { k = decodeURIComponent(k); if (!has(k)) { const e = { k, d: Date.now(), place: S.city.custom ? '' : S.city.name, note: '' }; log.unshift(e); persist(e); X.tone(880, .12); } ACT.diary(); };
const PL5 = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], count = f => log.filter(e => f(e.k)).length;
const GOALS = [[['First light', 'Primera luz'], ['Note anything you have seen', 'Apunta lo primero que veas'], 1, () => log.length], [['The five planets', 'Los cinco planetas'], ['The ones known since antiquity', 'Los que se conocen desde la Antigüedad'], 5, () => count(k => PL5.includes(k))], [['Another galaxy', 'Otra galaxia'], ['See a galaxy that is not ours', 'Ver una galaxia que no sea la nuestra'], 1, () => count(k => DSOS.some(d => d[1] === 'galaxy' && k === 'dso:' + d[0][0]))], [['Star map', 'Mapa de estrellas'], ['Ten constellations', 'Diez constelaciones'], 10, () => count(k => k.startsWith('con:'))], [['Someone up there', 'Hay alguien ahí arriba'], ['Watch the Space Station pass', 'Ver pasar la Estación Espacial'], 1, () => count(k => k === 'ISS')], [['Make a wish', 'Pide un deseo'], ['Watch a meteor shower', 'Ver una lluvia de estrellas'], 1, () => count(k => k.startsWith('shower:'))], [['Night owl', 'Ave nocturna'], ['Notes on ten different nights', 'Apuntes en diez noches distintas'], 10, () => new Set(log.map(e => new Date(e.d - 12 * HR).toDateString())).size]];
ACT.diary = () => {
  open('diary', `<h2>${T('Your diary', 'Tu diario')}</h2>${log.length ? '' : `<p>${T('Open any object or tour stop and press "I have seen it" once you have found it in the real sky.', 'Abre un astro o una parada de la visita y pulsa «Lo he visto» cuando lo encuentres en el cielo de verdad.')}</p>`}<div class="goals">${GOALS.map(([n, d, max, f]) => { const v = Math.min(max, f()); return `<div class="${v === max ? 'done' : ''}"><strong>${L(n)}</strong><span>${v}/${max}</span><small>${L(d)}</small><i><b style="width:${v / max * 100}%"></b></i></div>`; }).join('')}</div>${log.map((e, i) => `<div class="entry"><div class="row"><span><strong>${esc(nameOf(e.k))}</strong><br><small class="dim">${day(e.d, { day: 'numeric', month: 'long', year: 'numeric' })}${e.place ? ', ' + esc(T(e.place, CITY_ES[e.place] || e.place)) : ''}</small></span>${btn('unsee:' + i, T('Delete', 'Borrar'))}</div><input id="note-${i}" data-n="${i}" maxlength="200" aria-label="${T('Note about', 'Nota sobre')} ${esc(nameOf(e.k))}" placeholder="${T('Add a note', 'Añade una nota')}" value="${esc(e.note)}"></div>`).join('')}`, (log.length ? btn('copylog', T('Copy it', 'Copiarlo'), 'go') : '') + back());
  for (const i of document.querySelectorAll('[data-n]')) i.onchange = () => { const e = log[i.dataset.n]; e.note = i.value; persist(e); };
};
ACT.unsee = i => { const [e] = log.splice(i, 1); store('planetario_diario', log); shared?.del(e); ACT.diary(); };
ACT.copylog = async () => { const s = log.map(e => `${day(e.d, { day: 'numeric', month: 'long', year: 'numeric' })}: ${nameOf(e.k)}${e.note ? '. ' + e.note : ''}`).join('\n'), b = document.querySelector('[data-act=copylog]'); try { await navigator.clipboard.writeText(s); b.textContent = T('Copied', 'Copiado'); } catch { b.textContent = T('Could not copy', 'No se pudo copiar'); } };
(async () => { // inside Claude the diary is also kept in the page's private database, so it follows you to other devices
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    const col = 'data/users/' + id, key = e => col + '/' + encodeURIComponent(e.k).replace(/[^\w-]/g, '_'), snap = await db.collection(col).get(); if (snap.metadata?.fromCache) return;
    const far = snap.docs.map(d => ({ ...d.data() })).filter(e => typeof e.k === 'string' && typeof e.d === 'number'), miss = log.filter(e => !far.some(f => f.k === e.k));
    shared = { put: e => db.doc(key(e)).set({ k: e.k, d: e.d, place: e.place, note: e.note }).catch(console.warn), del: e => db.doc(key(e)).delete().catch(console.warn) };
    log = [...far, ...miss].sort((a, b) => b.d - a.d); store('planetario_diario', log); for (const e of miss) await shared.put(e); if (showing('diary')) ACT.diary();
  } catch (e) { console.warn(e); }
})();

// ---------- compass: point the phone at the sky ----------
ACT.compass = async () => {
  const no = () => open('compass', `<h2>${T('Point at the sky', 'Apunta al cielo')}</h2><p>${T('This device gives no orientation data here. It works on a phone, with the page opened over https.', 'Este dispositivo no da datos de orientación aquí. Funciona en un móvil, con la página abierta por https.')}</p>`);
  open('compass', `<h2>${T('Point at the sky', 'Apunta al cielo')}</h2><p class="dim">${T('Waiting for the sensors', 'Esperando a los sensores')}</p>`);
  try {
    if (typeof DeviceOrientationEvent === 'undefined') return no();
    const p = window.claude?.use && await Promise.race([claude.use('permissions'), new Promise(r => setTimeout(r, 3000))]); if (p) await p.request(['motion']); // only inside Claude
    if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return no();
  } catch { return no(); }
  if (!showing('compass')) return; comp = { off: 0, got: false, az: null };
  addEventListener('deviceorientationabsolute', turn); addEventListener('deviceorientation', turn);
  setTimeout(() => { if (comp && !comp.got) { stopCompass(); if (showing('compass')) no(); } }, 2000);
};
function turn(e) {
  if (!comp || e.beta == null) return; const ios = e.webkitCompassHeading; if (ios == null && !e.absolute) return; const r = Math.PI / 180, a = (ios != null ? 360 - ios : e.alpha) * r, b = e.beta * r, c = e.gamma * r;
  // direction in which the back of the phone points: minus the third column of the rotation matrix
  const E = -(Math.cos(a) * Math.sin(c) + Math.sin(a) * Math.sin(b) * Math.cos(c)), N = -(Math.sin(a) * Math.sin(c) - Math.cos(a) * Math.sin(b) * Math.cos(c)), U = -Math.cos(b) * Math.cos(c), az = Math.atan2(E, N) / r, alt = Math.asin(Math.max(-1, Math.min(1, U))) / r;
  if (!comp.got) { comp.got = true; S.compass = true; X.live(); S.fov = Math.min(S.fov, 65); open('compass', `<h2>${T('Point at the sky', 'Apunta al cielo')}</h2><p>${T('Move your phone and the map follows. If it is a little off, drag the sky sideways until the Moon or a bright star matches.', 'Mueve el móvil y el mapa te sigue. Si va un poco desviado, arrastra el cielo hacia un lado hasta que la Luna o una estrella brillante coincida.')}</p>`); comp.az = az; comp.alt = alt; }
  const d = ((az - comp.az + 540) % 360) - 180; comp.az += d * .2; comp.alt += (alt - comp.alt) * .2; X.look(comp.az + comp.off, comp.alt);
}
X.nudge = d => { if (comp) comp.off += d; };
function stopCompass() { removeEventListener('deviceorientationabsolute', turn); removeEventListener('deviceorientation', turn); comp = null; S.compass = false; }
X.onLeave.push(stopCompass);

// ---------- real horizon ----------
let skyline = {}; const hkey = () => `${S.city.lat.toFixed(2)},${S.city.lon.toFixed(2)}`;
async function realHorizon() {
  X.profile = null; if (!S.on.real) return; const k = hkey(), known = skyline[S.city.name] || store('planetario_h')?.[k]; if (known) { X.profile = known; X.redraw(); return; }
  try { const p = await skylineFor(S.city.lat, S.city.lon); if (k !== hkey()) return; X.profile = p; store('planetario_h', { ...(store('planetario_h') || {}), [k]: p }); X.redraw(); } catch { /* no elevation data here: the invented hills stay */ }
}
async function skylineFor(lat, lon) { // same method as tools/build_horizons.py, with coarser steps
  const R = 6371000, r = Math.PI / 180, tiles = new Map(), pix = (z, la, lo) => { const n = 256 * 2 ** z, s = Math.sin(la * r); return [(lo + 180) / 360 * n, (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
  const dest = (az, d) => { const a = d / R, p = Math.asin(Math.sin(lat * r) * Math.cos(a) + Math.cos(lat * r) * Math.sin(a) * Math.cos(az * r)); return [p / r, lon + Math.atan2(Math.sin(az * r) * Math.sin(a) * Math.cos(lat * r), Math.cos(a) - Math.sin(lat * r) * Math.sin(p)) / r]; };
  const ds = []; for (let d = 400; d < 25000; d += 150) ds.push([d, 10]); for (let d = 25000; d < 120000; d += 700) ds.push([d, 8]);
  const each = f => { for (let a = 0; a < 360; a++) for (const [d, z] of ds) { const [x, y] = pix(z, ...dest(a, d)); f(a, d, z, Math.floor(x), Math.floor(y)); } }, id = (z, x, y) => `${z}/${x >> 8}/${y >> 8}`;
  each((a, d, z, x, y) => tiles.set(id(z, x, y), 0)); const c0 = pix(10, lat, lon).map(Math.floor); tiles.set(id(10, ...c0), 0);
  await Promise.all([...tiles.keys()].map(async t => { const b = await (await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${t}.png`, { signal: AbortSignal.timeout(20000) })).blob(), m = await createImageBitmap(b, { colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0); tiles.set(t, g.getImageData(0, 0, 256, 256).data); }));
  const h = (z, x, y) => { const D = tiles.get(id(z, x, y)), i = ((y & 255) * 256 + (x & 255)) * 4; return Math.max(0, D[i] * 256 + D[i + 1] + D[i + 2] / 256 - 32768); }, eye = h(10, ...c0) + 2, out = Array(360).fill(-9);
  each((a, d, z, x, y) => { out[a] = Math.max(out[a], Math.atan2(h(z, x, y) - eye - d * d / (2 * R) * .87, d) / r); }); return out.map(x => +x.toFixed(2));
}
X.onPlace.push(realHorizon); X.realHorizon = realHorizon; X.skylineFor = skylineFor;
jget('horizons.json').then(j => { skyline = j; realHorizon(); }).catch(() => {});

// ---------- mythology figures ----------
let art = []; const pics = {};
jget('art/art.json').then(j => { art = j; X.redraw(); }).catch(() => {});
X.hooks.back.push((g, h) => {
  const one = S.mode === 'obj' && S.sel?.con; if (!S.on.myth && !one || h.quiet) return; const vis = Math.max(0, Math.min(1, (-4 - h.sunAlt) / 6)); if (!vis) return;
  for (const [k, ...an] of art) { if (!S.on.myth && k !== one) continue; an.v ||= 0; const q = an.map(a => h.proj(vec(a[2], a[3]))); if (q.some(p => !p || p[2] < -.1) || !q.some(p => p[0] > -W4 && p[0] < innerWidth + W4 && p[1] > -W4 && p[1] < innerHeight + W4)) continue;
    let im = pics[k]; if (!im) { im = pics[k] = new Image(); im.onload = X.redraw; im.src = `art/${k}.webp`; } if (!im.complete || !im.naturalWidth) continue;
    const w = im.naturalWidth, H = im.naturalHeight, [a, b, c] = an.map(x => [x[0] * w, x[1] * H]), det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), f = i => { const u = q[1][i] - q[0][i], v = q[2][i] - q[0][i], m = (u * (c[1] - a[1]) - v * (b[1] - a[1])) / det, n = (v * (b[0] - a[0]) - u * (c[0] - a[0])) / det; return [m, n, q[0][i] - m * a[0] - n * a[1]]; }, fx = f(0), fy = f(1);
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = vis * (k === one ? .95 : .5); g.transform(fx[0], fy[0], fx[1], fy[1], fx[2], fy[2]); g.drawImage(im, 0, 0); g.restore(); }
});
const W4 = 300;
ACT.myths = () => { S.on.myth = true; X.save(); X.menus(); open('myths', `<h2>${T('Figures and stories', 'Figuras e historias')}</h2><p>${T('The figures are now drawn over the stars. Choose one to read its story.', 'Las figuras ya están dibujadas sobre las estrellas. Elige una para leer su historia.')}</p><ol class="one">${Object.keys(MYTHS).map(k => [X.conName(k), k]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, k]) => `<li><button data-act="myth:${k}">${esc(n)}${altaz(matAt(S.t), X.conObj(k).v).alt > 0 ? '' : `<small>${T('Below the horizon now', 'Ahora bajo el horizonte')}</small>`}</button></li>`).join('')}</ol>`, btn('mythoff', T('Hide figures', 'Quitar figuras')) + back()); };
ACT.mythoff = () => { S.on.myth = false; X.save(); X.menus(); X.redraw(); ACT.tour(); };
ACT.myth = k => { const o = X.conObj(k); X.showObj(o); if (altaz(matAt(S.t), o.v).alt < 12) ACT.best(); };
}
