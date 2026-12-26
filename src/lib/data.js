import plansRaw from '../../data/plans.json';
import meta from '../../data/site.json';
import topics from '../../config/topics.json';
import geo from '../../config/geo.json';
import { monthName, INTL_LOCALE, t } from '../i18n/ui.js';

export { meta, topics, geo };
export const TODAY = meta.today;
/** Todos los planes, para generar sus páginas. Los listados usan `plans`, sin los duplicados (scripts/lib/duplicados.mjs). */
export const allPlans = plansRaw;
export const plans = plansRaw.filter((p) => !p.dup);

export const slugify = (s = '') => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export const isPast = (p) => !!p.end && p.end < TODAY;
export const isPlace = (p) => p.kind === 'lugar'; // museo, monumento…: sin fecha, abierto todo el año
export const isDated = (p) => p.kind !== 'estacional' && !isPlace(p);
export const upcoming = (list = plans) => list.filter((p) => isDated(p) && !isPast(p));
export const overlaps = (p, from, to) => p.start <= to && (p.end || p.start) >= from;
/** Días que dura un plan (0 = un solo día). Las exposiciones y ciclos de todo el año no son un plan para "este sábado". */
export const span = (p) => (new Date((p.end || p.start) + 'T12:00:00Z') - new Date(p.start + 'T12:00:00Z')) / 864e5;
/** Cursos, clases y formación: salen en las agendas municipales pero no son un plan para quien se aburre. */
export const isCourse = (p) => /^(cursos?|cursillos?|clases?|m[áa]ster|formaci[óo]n|escuela|aula)\b|\bcurso anual\b|\bmatr[íi]cula/i.test(p.title?.es || '');
export const currentMonth = () => Number(TODAY.slice(5, 7));
export const seasonalFor = (m) => plans.filter((p) => p.kind === 'estacional' && p.months.includes(m));
export const within = (days) => upcoming().filter((p) => p.start <= addDays(TODAY, days));

export function weekendRange() {
  const dow = new Date(TODAY + 'T12:00:00Z').getUTCDay(); // 0 = domingo
  if (dow === 0) return [TODAY, TODAY];
  if (dow >= 5) return [TODAY, addDays(TODAY, 7 - dow)];
  return [addDays(TODAY, 5 - dow), addDays(TODAY, 7 - dow)];
}

export const topicById = (id) => topics.find((t) => t.id === id);

export function inMonth(m) {
  const mm = String(m).padStart(2, '0');
  return {
    seasonal: seasonalFor(m),
    dated: upcoming().filter((p) => p.start.slice(5, 7) === mm || p.end?.slice(5, 7) === mm),
  };
}

export const byTopic = (id) => plans.filter((p) => p.topics?.includes(id) && !isPast(p));
/** Lugares fijos de un grupo de config/lugares.yml (lugares = museos y monumentos, rutas…), ordenados por provincia y nombre. */
export const byGroup = (g) => plans.filter((p) => p.group === g)
  .sort((a, b) => (a.place?.provincia || '~').localeCompare(b.place?.provincia || '~', 'es') || a.title.es.localeCompare(b.title.es, 'es'));
/** Lugares fijos a entre `min` y `max` km en línea recta de un punto [lat, lon], del más cercano al más lejano (coordenadas en config/lugares-geo.json). */
export function plansNear([la, lo], { min = 0, max = 100, exclude = [] } = {}) {
  const r = Math.PI / 180;
  const km = (p) => 12742 * Math.asin(Math.sqrt(Math.sin(((p.place.lat - la) * r) / 2) ** 2 + Math.cos(la * r) * Math.cos(p.place.lat * r) * Math.sin(((p.place.lon - lo) * r) / 2) ** 2));
  return plans.filter((p) => isPlace(p) && p.place?.lat && !exclude.includes(p.slug))
    .map((p) => ({ p, d: km(p) })).filter(({ d }) => d >= min && d <= max)
    .sort((a, b) => a.d - b.d).map(({ p }) => p);
}
export const byCcaa = (slug) => [...upcoming(), ...plans.filter(isPlace)].filter((p) => p.place?.ccaa === slug);
export const byProvince = (slug, prov) => byCcaa(slug).filter((p) => slugify(p.place.provincia) === prov);

/** Minúsculas y sin tildes: base de la búsqueda (el mismo criterio en servidor y en el navegador). */
export const norm = (s = '') => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/* ---------- Textos con respaldo: idioma -> inglés -> español ---------- */
export function pickText(obj, lang) {
  for (const l of [lang, 'en', 'es']) if (obj?.[l]) return { text: obj[l], lang: l };
  return { text: '', lang: 'es' };
}
export const ptitle = (p, lang) => pickText(p.title, lang).text;
export const psummary = (p, lang) => pickText(p.summary, lang).text;
/** Idioma real del texto cuando no coincide con el de la página (para el atributo lang y noindex). */
export const textLang = (lang, p) => {
  const l = pickText(p.title, lang).lang;
  return l !== lang ? l : undefined;
};
/**
 * ¿Existe el plan en este idioma? El español siempre; el resto, si tiene traducción propia o, al menos,
 * inglés (que se muestra como respaldo y sale con noindex). Los eventos sin inglés solo existen en español.
 */
export const hasText = (p, lang) => lang === 'es' || Boolean(p.title?.[lang] || p.title?.en);
export const inLang = (list, lang) => list.filter((p) => hasText(p, lang));
/**
 * Enlaces para las páginas de planes caducados: qué hacer ahora en su lugar.
 * `soon`: planes con fecha en los próximos `days` días; `evergreen`: lugares y rutas que no caducan.
 * Solo planes con texto propio en el idioma (nunca el respaldo), cercanos (provincia/CCAA) o del mismo tema.
 */
export function nextSteps(p, lang, { days = 14, max = 3, exclude = [] } = {}) {
  const pl = p.place || {};
  const skip = new Set([p.slug, ...exclude]);
  const score = (x) => {
    const xl = x.place || {};
    let s = (x.topics || []).filter((id) => p.topics?.includes(id)).length * 2;
    if (pl.provincia && xl.provincia === pl.provincia) s += 4;
    else if (pl.ccaa && xl.ccaa === pl.ccaa) s += 1;
    return s;
  };
  const pick = (list, cmp) => list
    .filter((x) => !skip.has(x.slug) && !isCourse(x) && (lang === 'es' || x.title?.[lang]))
    .map((x) => ({ x, s: score(x) })).filter(({ s }) => s > 0)
    .sort((a, b) => b.s - a.s || cmp(a.x, b.x)).slice(0, max).map(({ x }) => x);
  const soon = pick(within(days), (a, b) => a.start.localeCompare(b.start));
  soon.forEach((x) => skip.add(x.slug));
  const evergreen = pick(plans.filter(isPlace).filter((x) => x.place?.scope === 'local'), (a, b) => a.title.es.localeCompare(b.title.es, 'es'));
  return { soon, evergreen };
}
/** Idiomas en los que el plan tiene texto propio (para hreflang). */
export const availLangs = (p, all) => all.filter((l) => l === 'es' || p.title?.[l]);

/* ---------- Formato ---------- */
export function fmtDay(lang, iso, opts = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat(INTL_LOCALE[lang], { ...opts, timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));
}
export function fmtWhen(lang, p) {
  const L = t[lang];
  if (isPlace(p)) return L.allYear;
  if (p.kind === 'estacional') {
    const names = p.months.map((m) => monthName(lang, m));
    if (names.length === 12) return L.allYear;
    return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${L.and} ${names.at(-1)}` : names[0];
  }
  const short = { day: 'numeric', month: 'short' };
  const same = !p.end || p.end === p.start;
  // Si el plan no es de este año o acaba en otro, se indica: "22 de diciembre" (del año que viene) parece ya pasado.
  const long = { ...short, year: 'numeric' };
  const crossYear = [p.start, p.end || p.start].some((d) => d.slice(0, 4) !== TODAY.slice(0, 4));
  const base = same ? fmtDay(lang, p.start, { weekday: 'long', day: 'numeric', month: 'long', ...(crossYear ? { year: 'numeric' } : {}) }) : `${fmtDay(lang, p.start, p.start.slice(0, 4) !== p.end.slice(0, 4) ? long : short)} – ${fmtDay(lang, p.end, crossYear ? long : short)}`;
  return p.time ? `${base}, ${p.time}` : base;
}
export function fmtPlace(p, allSpain) {
  const pl = p.place || {};
  if (pl.scope !== 'local') return allSpain;
  if (norm(pl.municipio || '') === norm(pl.provincia || '')) return pl.provincia || ''; // "MADRID, Madrid" → "Madrid"
  return [pl.municipio, pl.provincia].filter(Boolean).join(', ');
}
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Planes que conectan con las búsquedas en tendencia (la señal la calcula el pipeline). */
const MAX_PER_PLACE = 2;
export const trending = (n = 5) => {
  const perPlace = new Map();
  return plans
    .filter((p) => p.trend && (isDated(p) ? !isPast(p) : p.months?.includes(currentMonth())))
    .sort((a, b) => b.trend - a.trend)
    .filter((p) => {
      // Máximo MAX_PER_PLACE planes por municipio para que una sola ciudad no copie el widget
      const k = p.place?.municipio?.toLowerCase();
      if (!k) return true;
      const c = perPlace.get(k) || 0;
      perPlace.set(k, c + 1);
      return c < MAX_PER_PLACE;
    })
    .slice(0, n);
};

/** Reordena de forma estable: lo que está en tendencia sube; a igualdad, se mantiene el orden por fecha. */
export const boost = (list) => [...list].sort((a, b) => (b.trend || 0) - (a.trend || 0));

/**
 * Elige `n` planes de una lista ya ordenada repartiéndolos por España: primero uno por provincia y, si no llega, se completa
 * en el mismo orden. Madrid publica casi la mitad de la agenda y, sin esto, ocupa la portada. `used` evita repetir plan entre widgets.
 */
export function spread(list, n = 5, used = new Set()) {
  const free = list.filter((p) => !used.has(p.slug));
  const seen = new Set();
  const first = free.filter((p) => {
    const k = p.place?.scope === 'local' && norm(p.place.provincia || p.place.municipio || '');
    return !k || (!seen.has(k) && seen.add(k));
  });
  const chosen = new Set([...first, ...free].slice(0, Math.max(n, 0)));
  for (const p of free) if (chosen.size < n) chosen.add(p);
  const out = free.filter((p) => chosen.has(p));
  out.forEach((p) => used.add(p.slug));
  return out;
}

/** Hasta cuándo sigue vigente, para que el navegador retire lo que caduque después del build: día final o, si es de un día con hora, esa hora. */
export const until = (p) => (!isDated(p) ? undefined : p.time && (!p.end || p.end === p.start) ? `${p.start} ${p.time}` : p.end || p.start);

/** Texto normalizado sobre el que se busca: título, lugar, tema y fecha. */
export const searchText = (lang, p, whenText, placeText) =>
  norm([ptitle(p, lang), placeText, whenText, p.free ? t[lang].free_ : '', ...(p.topics || []).map((id) => topicById(id)?.[lang])].filter(Boolean).join(' '));
