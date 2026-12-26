// Recomendador de la portada: de los planes de una zona, elige unos pocos que encajen con las circunstancias y dice por qué.
// Sin dependencias: lo usan el servidor (qué planes sirven), el navegador (elegir) y las pruebas.
// Los motivos salen siempre de un dato del plan o de la previsión. Si no hay dato, no se dice.

const text = (p) => [p.title?.es, p.summary?.es].filter(Boolean).join(' ');

/* ---------- Servidor: qué planes valen y qué sabemos de ellos ---------- */

const OFF = /\banulad[oa]s?\b|\bcancelad[oa]s?\b|\bsuspendid[oa]s?\b|\baplazad[oa]s?\b|\bagotad[oa]s?\b/i;
// Están en las agendas, pero no son algo a lo que ir hoy: hay que apuntarse antes, duran un trimestre o no son un plan.
const NOT_A_PLAN = /\b(residencias?|convocatorias?|concurso|certamen|inscripci[óo]n|matr[íi]cula|clubs?|clubes|curso|cursos|campamentos?|colonias|ludotecas?|bebeteca|intercambio de libros|voluntariado|actividades mensuales|tertulia)\b/i;
const OPEN_DAILY = /exposici[óo]n|muestra|museo|bel[ée]n|nacimiento|luces|iluminaci[óo]n|mercad|pista de hielo|inmersiv|musical/i;

/** ¿Se puede proponer un plan con fecha para un día concreto? `days`: lo que dura (0 = un solo día). */
export function isProposal(p, days) {
  if (OFF.test(p.title?.es || '') || OFF.test(p.price || '')) return false;
  if (NOT_A_PLAN.test(p.title?.es || '')) return false;
  // Lo que dura semanas y no es una exposición o similar suele ser un taller de un día a la semana, y la agenda no dice cuál.
  return days <= 14 || (!p.time && days <= 400 && OPEN_DAILY.test(text(p)));
}

const FREE = /^\s*(gratis|gratuit[oa]s?|(entrada|acceso|actividad(es)?) (libre|gratuit[oa]s?))/i;
export const isFree = (p) => p.free === true || FREE.test(p.price || '');
/** Precio más bajo publicado, en euros; null si la fuente no lo dice. */
export function priceOf(p) {
  if (isFree(p)) return 0;
  const n = [...String(p.price || '').matchAll(/(\d+(?:[.,]\d+)?)(?=\s*(?:€|euros?|[/a-]\s*\d))/gi)].map((m) => parseFloat(m[1].replace(',', '.')));
  return n.length ? Math.min(...n) : null;
}

/** Edades recomendadas [desde, hasta] si el texto las dice; null si no. */
export function agesOf(p) {
  const s = text(p);
  let m = s.match(/\b(\d{1,2})\s*(?:a|y|-|–|hasta)\s*(?:los\s*)?(\d{1,2})\s*(años|meses)/i);
  if (m && +m[1] <= +m[2]) return m[3].toLowerCase() === 'meses' ? [0, Math.max(1, Math.floor(m[2] / 12))] : [+m[1], +m[2]];
  m = s.match(/\b(?:a partir de|desde|mayores de|más de)\s+(?:los\s+)?(\d{1,2})\s*años/i);
  if (m) return [+m[1], 99];
  return /\bbeb[ée]s?\b/i.test(s) ? [0, 3] : null;
}

// Muchas agendas no etiquetan lo infantil. Se deduce del texto, con dos grados: 1 = es para niños; 2 = es un espectáculo que suele
// gustarles (magia, circo, payasos), y así se dice. Lo dudoso se queda fuera: mejor un plan menos que mandar a una familia donde no es.
const NOT_FOR_KIDS = /p[úu]blico adulto|(para|solo) adultos|no recomendad[oa]s? (para|a) menores|(mayores|a partir) de (1[2-8]|los 1[2-8])|\+ ?1[68]\b|mon[óo]logo|cabaret|burlesque|er[óo]tic|presentaci[óo]n (de la novela|del? libro)|exposici[óo]n|charla|conferencia|filosof[íi]a|mediaci[óo]n|\bbases\b|bases para|helduentza|(personas?|para) adult[oa]s?|\+ ?60|\bpremios\b|nominad|taller de (lectura|interpretaci|expresi)|clown y expresi|tributo|\bblues\b|agenda cultural|cartelera|contempor[áa]ne|reflexiona/i;
const FOR_KIDS = /(teatro|cine|taller(es)?|actividad(es)?|programaci[óo]n|funci[óo]n|obra|sesi[óo]n|fiesta|animaci[óo]n) infantil(es)?\b|cuentacuentos|t[íi]teres|marionetas|gui[ñn]ol|beb[ée]teatro|para (toda la familia|familias|ni[ñn][oa]s|los (m[áa]s )?peque)|(p[úu]blico|plan|espect[áa]culo|teatro|cine|concierto|musical) (infantil|familiar)|(disfrutar|plan|ideal|vivir)[^.]{0,20} en familia\b|cabalgata|pajes? real|(visita|llegada|recepci[óo]n) de los reyes magos|haur (antzerki|ikuskizun|zinema|eta gazte)|haurkultur|haurrentzat|butaka txiki|zine(ma)? ?txiki|patrulla canina|canta ?juego/i;
const SHOW = /\b(gala|festival|espect[áa]culo|show|n[úu]mero)s?\b[^.]{0,40}\b(de|del) (ma[gx]ia|circo|clown|payasos|ilusionismo)\b|festival internacional (de|vive la) magia|\bcirco\b[^.]{0,20}\bnavidad|compa[ñn][íi]a de circo|\bmag[oa]a?\b (de la navidad|[A-ZÁÉÍÓÚ])|[A-Z]\w+ mago[ak]*\b|\bmago hodei|^magia\b|d[úu]o\b[^.]{0,12}de payasos|^payasos/i;
const TALES = /blancanieves|cenicienta|la bella durmiente|pinocho|peter pan|caperucita|la sirenita|el libro de la selva|rudolph/i; // hay versiones para adultos: solo cuentan si son musical, ballet o cine
export function kidsOf(p) {
  if (p.topics?.includes('ninos')) return 1;
  const s = text(p), title = p.title?.es || '';
  if (NOT_FOR_KIDS.test(s)) return 0;
  if (FOR_KIDS.test(s)) return 1;
  return (SHOW.test(title) || SHOW.test(p.summary?.es || '') || (TALES.test(title) && /musical|ballet|pel[íi]cula|proyecci[óo]n/i.test(s))) && !(p.time >= '21:30') ? 2 : 0;
}

/** A cubierto o no, según la agenda. Si dice «al aire libre» de algo que es claramente de interior, no nos fiamos. */
export function eventIndoor(p) {
  if (p.indoor === false && /exposici[óo]n|museo|biblioteca|cine\b|centro cultural|casa de cultura|aretoa/i.test(`${p.title?.es || ''} ${p.place?.venue || ''}`)) return null;
  return p.indoor ?? null;
}

/** Los lugares fijos no dicen si son a cubierto: se deduce solo cuando el nombre no deja dudas. */
export function placeIndoor(p) {
  const env = p.practical?.entorno; // config/practico-lugares.yml; si es «mixto», no se dice nada
  if (env) return env === 'mixto' ? null : env === 'interior';
  const name = p.title?.es || '';
  if (/^(cueva|gruta)\b/i.test(name)) return true;
  if (p.topics?.some((t) => t === 'parques' || t === 'naturaleza')) return false;
  if (/^(plaza|puerta|barrio|puente|parque|jard[íi]n|muralla)/i.test(name)) return false;
  if (/^(museo|teatro-museo|catedral|concatedral|bas[íi]lica|iglesia|galer[íi]a|colecci[óo]n|instituto|centre pompidou|centro bot[íi]n|centro gallego|iaacc|domus)\b/i.test(name)) return true;
  return null;
}

const km = (a, b, c, d) => {
  const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};
/** Provincia cuya capital queda más cerca de un punto, si está a `max` km o menos. `capitals`: { provincia: [lat, lon] }. */
export function nearestProvince(la, lo, capitals, max = 60) {
  let best = null, bd = max;
  for (const [name, [a, b]] of Object.entries(capitals)) { const d = km(la, lo, a, b); if (d <= bd) { bd = d; best = name; } }
  return best;
}

const GROUPS = [['deporte', 'deporte'], ['gastronomia', 'gastronomia'], ['parques', 'naturaleza'], ['naturaleza', 'naturaleza'], ['museos', 'museos'], ['musica', 'musica'], ['navidad', 'fiestas'], ['fiestas', 'fiestas'], ['libros', 'libros'], ['pantalla', 'cine']];
export const groupOf = (topics = []) => GROUPS.find(([t]) => topics.includes(t))?.[1] || 'cultura';

/* ---------- Navegador: elegir ---------- */

export const AGES = { '0-3': [0, 3], '4-7': [4, 7], '8-12': [8, 12], '13+': [13, 17] };
export const CHEAP = 10;
const LIKES = {
  solo: ['museos', 'libros', 'cine', 'naturaleza', 'cultura'],
  pareja: ['musica', 'gastronomia', 'museos', 'naturaleza'],
  amigos: ['fiestas', 'gastronomia', 'deporte', 'musica'],
};
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };
/** Mismo título aunque cambien comillas, tildes o puntos: suele ser otra sesión de lo mismo. */
const same = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
const cycle = (title) => (title.includes(':') ? title.split(':')[0] : ''); // «Ciclo 2026: grupo A» y «Ciclo 2026: grupo B»
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);

/** Cómo afecta el tiempo de un día: 'rain' | 'heat' | 'cold' invitan a quedarse a cubierto; 'good', a salir; null, da igual o no se sabe. */
export function weatherKind(w) {
  if (!w) return null;
  if (w.p >= 60) return 'rain';
  if (w.t >= 35) return 'heat';
  if (w.t <= 5) return 'cold';
  return w.p <= 25 && w.t >= 12 ? 'good' : null;
}

/** ¿Cae el día en la lista? Admite días de la semana (1-7), fechas MM-DD (todos los años) o AAAA-MM-DD, y periodos «desde/hasta». */
function onDays(list, day) {
  return !!list?.some((s) => {
    if (typeof s === 'number') return s === (new Date(day + 'T12:00:00Z').getUTCDay() || 7);
    const [from, to = from] = s.split('/'), d = from.length === 10 ? day : day.slice(5);
    return d >= from && d <= to;
  });
}
/** ¿Está abierto ese día un sitio de temporada? `season`: [desde, hasta] en MM-DD, incluidos; puede cruzar el año. Sin temporada, siempre. */
export function isOpen(season, day, shut, extra) {
  if (onDays(extra, day)) return true; // apertura especial: manda sobre los cierres y la temporada
  if (onDays(shut, day)) return false;
  if (!season) return true;
  const md = day.slice(5), [a, b] = season;
  return a <= b ? md >= a && md <= b : md >= a || md <= b;
}

/** Días que abarca una respuesta, con la misma regla de fin de semana que weekendRange(). Ya de noche, el fin de semana empieza mañana. */
export function rangeOf(when, today, now = '') {
  const add = (n) => new Date(Date.parse(today + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  if (when === 'today') return [today, today];
  if (when === 'tomorrow') return [add(1), add(1)];
  const d = new Date(today + 'T12:00:00Z').getUTCDay();
  if (d === 0) return [today, today];
  return [d >= 5 ? add(now >= LATE ? 1 : 0) : add(5 - d), add(7 - d)];
}
export const LATE = '21:00'; // a partir de aquí, el día ya casi no tiene nada que ofrecer

/**
 * Elige hasta `n` propuestas variadas. Cada item: { id, t, pr, s, e, d, h, i, c, k, a, g, p, tr, n, o }
 * (p = lugar fijo, sin fecha; c = precio, 0 gratis; a = edades; g = grupo; tr = en tendencia;
 * en los lugares, de config/lugares-visita.yml: n = [desde, hasta, motivo] si va bien con niños; o = temporada en la que abre, en MM-DD).
 * Devuelve [{ x, day, why: [[clave, valores]] }], con los motivos por orden de peso.
 */
export function recommend(items, { city, from, to, today, now = '', who = null, ages = [], budget = null, wx = {}, done = new Set(), skip = new Set(), n = 4 }) {
  const scored = [];
  // Otra sesión de lo que ya se ha hecho (mismo título y sala) o de lo que se acaba de enseñar (mismo título) tampoco se propone.
  const here = items.filter((x) => x.pr === city);
  const doneKeys = new Set(here.filter((x) => done.has(x.id)).map((x) => same(x.t) + '|' + same(x.v)));
  const seenKeys = new Set(here.filter((x) => skip.has(x.id)).map((x) => same(x.t)));
  for (const x of here) {
    if (done.has(x.id) || skip.has(x.id) || doneKeys.has(same(x.t) + '|' + same(x.v)) || seenKeys.has(same(x.t))) continue;
    if (!x.p && (x.s > to || x.e < from)) continue;
    const isToday = from === today && to === today;
    if (isToday && x.d === 0 && x.h && now && x.h < now) continue; // ya ha empezado
    if (budget === 'free' && x.c !== 0) continue;
    if (budget === 'cheap' && !(x.c != null && x.c <= CHEAP)) continue;

    const why = [];
    let score = hash(x.id + today) + (x.tr ? 0.5 : 0);

    // Con quién
    if (who === 'ninos') {
      const bands = ages.map((a) => AGES[a]).filter(Boolean);
      if (x.a && x.a[0] >= 18) continue;
      if (x.a && bands.length) {
        if (!bands.every(([lo, hi]) => x.a[0] <= hi && x.a[1] >= lo)) continue;
        score += 3;
      }
      // Un plan con fecha que no está marcado como infantil no se propone con niños, salvo con adolescentes.
      // Los lugares fijos solo se proponen si están marcados para niños y para su edad; con adolescentes, vale cualquiera.
      const teen = bands.length > 0 && bands.every(([lo]) => lo >= 13);
      const spot = x.n && bands.every(([lo, hi]) => x.n[0] <= hi && x.n[1] >= lo);
      if (!x.k && !spot && !teen) continue;
      if (spot) { score += 3; why.push(['spot', { m: x.n[2], a: x.n[0] }, 6]); }
      if (x.k) score += x.k === 2 ? 2.5 : 3; else if (x.g === 'naturaleza') score += 1.5;
      if (x.a) why.push([x.a[1] >= 18 ? 'ageFrom' : 'age', { a: x.a[0], b: x.a[1] }, 6]);
      else if (x.k) why.push([x.k === 2 ? 'family' : 'kids', {}, 2]);
    } else if (who) {
      if (x.a && x.a[1] < 18) continue;
      if (x.k === 1) score -= 3;
      if (LIKES[who]?.includes(x.g)) { score += 1.5; why.push([who, {}, 1]); }
    }

    // Qué día y con qué tiempo: si dura varios, el día del rango que mejor le vaya.
    const first = x.p || x.s < from ? from : x.s, last = x.p || x.e > to ? to : x.e;
    const fit = (day) => {
      const k = weatherKind(wx[day]);
      if (k === 'good') return x.i === 0 ? 2 : 0;
      if (!k) return 0;
      return x.i === 1 ? 3 : x.i === 0 ? -4 : 0;
    };
    let day = isOpen(x.o, first, x.w, x.x) ? first : null;
    for (let i = 1; i <= daysBetween(first, last); i++) {
      const c = new Date(Date.parse(first + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
      if (isOpen(x.o, c, x.w, x.x) && (!day || fit(c) > fit(day))) day = c;
    }
    if (!day) continue; // cerrado esos días o por temporada
    const f = fit(day), kind = weatherKind(wx[day]);
    score += f;
    if (f > 0) why.push([kind === 'good' ? 'dry' : kind, { p: wx[day].p, t: wx[day].t }, 5]);

    // Oportunidad
    if (x.p) { score -= 1; why.push(['place', {}, 0]); }
    else if (x.d === 0) { score += 3; why.push(['once', {}, 3]); }
    else {
      score += x.d <= 14 ? 1 : 0;
      const left = daysBetween(day, x.e);
      if (left === 0) { score += 2; why.push(['last', {}, 4]); }
      else if (left <= 3) { score += 1; why.push(['ends', { d: x.e }, 4]); }
    }
    // De noche, lo que no tiene hora (museos, exposiciones, parques) seguramente está cerrado.
    if (isToday && now >= '18:30' && !x.h) score -= 5;

    if (x.c === 0) { score += 0.5; why.push(['free', {}, budget ? 5 : 1.5]); }
    else if (x.c != null && x.c <= CHEAP) why.push(['cheap', { c: x.c }, budget ? 5 : 2]);

    scored.push({ x, day, score, why: why.sort((a, b) => b[2] - a[2]).map(([k, v]) => [k, v]) });
  }

  // Variedad: cada propuesta del mismo tipo o del mismo sitio que otra ya elegida pierde puntos.
  const out = [];
  while (out.length < n && scored.length) {
    let bi = 0, bs = -Infinity;
    scored.forEach((c, i) => {
      let s = c.score;
      for (const o of out) {
        if (o.x.g === c.x.g) s -= 2;
        if (c.x.v && o.x.v === c.x.v) s -= 3;
        if (cycle(c.x.t) && cycle(c.x.t) === cycle(o.x.t)) s -= 5;
      }
      if (s > bs) { bs = s; bi = i; }
    });
    const [{ x, day, why }] = scored.splice(bi, 1);
    if (out.some((o) => same(o.x.t) === same(x.t))) continue; // la misma función en otro día u otro centro
    out.push({ x, day, why });
  }
  return out;
}
