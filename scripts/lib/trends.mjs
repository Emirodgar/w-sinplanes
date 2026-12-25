// Señal de tendencias: búsquedas en alza en Google (España). No genera páginas: solo reordena y destaca.
//
// El RSS diario solo trae ~10 búsquedas, así que se guarda un historial de 14 días en data/trends.json
// y cada término pierde peso con los días. Un plan "conecta" con una tendencia si el término aparece en su
// título (ni en el resumen ni en el municipio) y además hablan de lo mismo; ver `connects`.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, addDays, slugify, getText } from './util.mjs';
import { parseFeed, tag, tagAll } from './xml.mjs';

const FEED = 'https://trends.google.com/trending/rss?geo=ES';
const WINDOW_DAYS = 14;
const MIN_WORD = 4;

/** "200+" → 200, "2 M+" → 2.000.000, "50 K+" → 50.000 */
export function parseTraffic(s = '') {
  const m = String(s).replace(/\./g, '').match(/([\d,]+)\s*([KkMm])?/);
  if (!m) return 0;
  const n = Number(m[1].replace(',', '.')) || 0;
  return Math.round(n * ({ k: 1e3, m: 1e6 }[(m[2] || '').toLowerCase()] || 1));
}

export async function fetchTrends() {
  const items = parseFeed(await getText(FEED));
  return items.map((it) => ({
    term: it.title,
    traffic: parseTraffic(tag(it.raw, 'ht:approx_traffic')),
    news: tagAll(it.raw, 'ht:news_item_title').slice(0, 3),
  })).filter((x) => x.term);
}

const words = (s) => slugify(s).split('-').filter((w) => w.length >= MIN_WORD);

/** Fusiona lo de hoy con el historial (data/trends.json) y descarta lo caducado. */
export function mergeHistory(history, today, fetched) {
  const byTerm = new Map(history.map((h) => [h.term, h]));
  for (const f of fetched) {
    const prev = byTerm.get(f.term);
    byTerm.set(f.term, { term: f.term, traffic: Math.max(f.traffic, prev?.traffic || 0), lastSeen: today, news: f.news });
  }
  const min = addDays(today, -WINDOW_DAYS);
  return [...byTerm.values()].filter((h) => h.lastSeen >= min).sort((a, b) => b.traffic - a.traffic);
}

const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);

// Un término que conecta con demasiados planes ("madrid", "navidad") es ruido, no señal.
const MAX_MATCHES = 8;

// Ni sirven como término ni prueban que un titular y un plan hablen de lo mismo.
const GENERIC = new Set(('enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre invierno primavera verano otono '
  + 'lunes martes miercoles jueves viernes sabado domingo entradas entrada concierto conciertos gira festival fiesta fiestas programa '
  + 'espana hasta desde para sobre entre este esta estos estas como nueva nuevo nuevas nuevos anos').split(' '));
const telling = (w) => !GENERIC.has(w) && !/^\d+$/.test(w);

const TREND_HORIZON = 120; // días: una cita a diez meses vista no es lo que la gente busca hoy

/** ¿Es un nombre propio de dos o más palabras? Lo dicen los titulares de la búsqueda: "Dani Martín" frente a "cambio climático". */
function isProperName(term, news = []) {
  const w = slugify(term).split('-');
  if (words(term).length < 2) return false;
  return news.some((headline) => {
    const tk = headline.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return tk.some((_, i) => w.every((x, j) => tk[i + j] && slugify(tk[i + j]) === x && (x.length < MIN_WORD || /^\p{Lu}/u.test(tk[i + j]))));
  });
}

/**
 * ¿El plan trata de lo que se busca? "game" era la NBA, no un "Escape Game"; "sentencia", los ERE, no un monólogo.
 * Un nombre propio completo basta. Cualquier otro término necesita que un titular de la búsqueda comparta otra palabra con el título.
 */
export function connects(plan, h) {
  const title = slugify(plan.title.es);
  const tw = new Set(words(plan.title.es));
  const w = words(h.term);
  if (!w.some(telling) || !w.every((x) => tw.has(x))) return false;
  if (plan.match) return w.length > 1;
  if (!`-${title}-`.includes(`-${slugify(h.term)}-`)) return false;
  if (plan.kind !== 'lugar' && isProperName(h.term, h.news)) return true;
  return (h.news || []).some((n) => { const nw = new Set(words(n)); return w.every((x) => nw.has(x)) && [...tw].some((x) => telling(x) && !w.includes(x) && nw.has(x)); });
}

/** Añade `trend` (0-100) a los planes que conectan con alguna búsqueda en alza. */
export function applyTrends(plans, history, today) {
  const terms = history
    .map((h) => ({ ...h, w: words(h.term), decay: Math.max(0, 1 - daysBetween(h.lastSeen, today) / WINDOW_DAYS) }))
    .filter((h) => h.w.length > 0 && h.decay > 0);
  const limit = addDays(today, TREND_HORIZON);
  const live = plans.map((p) => !p.dup && (!p.start || (p.start <= limit && (p.end || p.start) >= today)));
  const score = new Array(plans.length).fill(0);
  const by = new Array(plans.length).fill(null); // la búsqueda que da la puntuación a cada plan
  for (const h of terms) {
    const hits = plans.flatMap((p, i) => (live[i] && connects(p, h) ? [i] : []));
    if (!hits.length || hits.length > MAX_MATCHES) continue;
    // Escala logarítmica: 200+ ≈ 23, 10K+ ≈ 40, 1M+ ≈ 60, ajustada por frescura
    const sc = Math.round(Math.log10(Math.max(h.traffic, 10)) * 10 * h.decay);
    for (const i of hits) if (sc > score[i]) { score[i] = sc; by[i] = h; }
  }
  // trendTerm / trendTraffic: qué búsqueda y qué volumen (aprox.) hay detrás, para mostrarlo en la portada.
  return plans.map((p, i) => (score[i] > 0 ? { ...p, trend: score[i], trendTerm: by[i].term, trendTraffic: by[i].traffic } : p));
}

const FILE = path.join(ROOT, 'data/trends.json');

export function saveTrends(history, today) {
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify({ updated: today, terms: history }, null, 1));
}

export const readHistory = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).terms || [] : []);
