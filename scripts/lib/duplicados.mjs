// Duplicados entre eventos ya publicados. No borra nada: marca `dup` con el slug del plan bueno; el repetido sale de
// los listados, pero su página sigue existiendo (con canonical al bueno) para no romper enlaces ya indexados.
//
// De dónde salen:
//  1) la agenda cambia el título (o alarga las fechas) de un evento: el archivo conserva la versión anterior con otro slug;
//  2) varios medios anuncian el mismo estreno o concierto con titulares distintos;
//  3) la agenda publica dos fichas de lo mismo, a veces con el número de edición sin corregir (XXII y XXIII festival).
import { slugify } from './util.mjs';

// Agendas cuya URL identifica un único evento. En el resto (Kulturklik enlaza a la web de la sala) la URL no basta.
const EVENT_URL = /\/Evento\/\d+\/|[?&]vgnextoid=\w+/;
// Ni las fechas ni las palabras de relleno dicen que dos titulares hablen de lo mismo.
const STOP = new Set(('para con del los las una uno por que desde hasta sus como the and entradas concierto exposicion programa '
  + 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre').split(' '));

const tokens = (p) => {
  const place = new Set(slugify(`${p.place?.municipio || ''} ${p.place?.provincia || ''}`).split('-'));
  return new Set(slugify(p.title.es).split('-').filter((w) => w.length > 2 && !/^\d+$/.test(w) && !STOP.has(w) && !place.has(w)));
};
/** Parte de las palabras del título más corto que también está en el otro (0-1), y cuántas son. */
function overlap(a, b) {
  const [s, l] = [tokens(a), tokens(b)].sort((x, y) => x.size - y.size);
  const n = [...s].filter((w) => l.has(w)).length;
  return { n, ratio: s.size ? n / s.size : 0 };
}

/** Nombre de la obra: lo que va tras «Estreno en cines:» o el único fragmento entrecomillado. Con varios es un resumen de estrenos. */
export function workName(title) {
  const tmdb = title.match(/^Estreno en cines:\s*(.+)$/i);
  if (tmdb) return slugify(tmdb[1]);
  const quoted = [...title.matchAll(/(?<!\p{L})['"«“‘](.+?)['"»”’](?!\p{L})/gu)].map((m) => slugify(m[1]));
  return quoted.length === 1 && quoted[0].length >= 6 ? quoted[0] : null;
}

// Título sin comillas, tildes, año ni número de edición. Las palabras que distinguen sesiones (mañana, tarde, grupo B) se conservan.
const EDITION = /^([ivxl]{2,}|\d{1,3}[aoº]?|20\d\d)$/;
const plain = (title) => slugify(title).split('-').filter((w) => !EDITION.test(w)).join('-');
const editionOf = (title) => {
  const r = title.match(/\b([IVXL]{2,})\b/)?.[1];
  if (!r) return 0;
  const v = { I: 1, V: 5, X: 10, L: 50 };
  return [...r].reduce((n, c, i) => n + (v[c] < (v[r[i + 1]] || 0) ? -v[c] : v[c]), 0);
};

const sameVenue = (a, b) => {
  const [x, y] = [slugify(a.place?.venue || ''), slugify(b.place?.venue || '')];
  return x.includes(y) || y.includes(x); // sin dato de sala no se descarta
};
const end = (p) => p.end || p.start;
const where = (p) => (p.place?.scope === 'local' ? slugify(p.place.municipio || p.place.provincia || '?') : 'nacional');

export function sameEvent(a, b) {
  if (where(a) !== where(b) || (a.time && b.time && a.time !== b.time)) return false;
  const sameStart = a.start === b.start;
  if (a.source?.url && a.source.url === b.source?.url) {
    if (EVENT_URL.test(a.source.url)) return sameStart || (end(a) === end(b) && a.start !== end(a) && b.start !== end(b));
    // Un ciclo repite nombre y cambia la función: solo es el mismo si un título contiene entero al otro.
    return sameStart && end(a) === end(b) && overlap(a, b).ratio === 1;
  }
  if (!sameStart || a.source?.name === 'sinplanes' || b.source?.name === 'sinplanes') return false;
  // Dos fichas de la misma agenda: mismo título, mismas fechas y misma sala, que ha de constar en ambas.
  if (a.source?.name === b.source?.name && a.place?.venue && slugify(a.place.venue) === slugify(b.place?.venue || '')
    && end(a) === end(b) && plain(a.title.es) === plain(b.title.es)) return true;
  const name = workName(a.title.es);
  if (name && name === workName(b.title.es) && sameVenue(a, b)) return true;
  // Dos noticias sobre lo mismo: mismas fechas y ciudad, y titulares que comparten al menos tres palabras propias.
  const o = overlap(a, b);
  return !!(a.ai && b.ai) && end(a) === end(b) && o.n >= 3 && o.ratio >= 0.5;
}

/** El que se queda: el que la fuente sigue listando, luego el traducido a más idiomas, luego el marcado «para ver» y luego la edición más alta. */
const better = (a, b) => (!!a.archived - !!b.archived)
  || Object.keys(b.title).length - Object.keys(a.title).length
  || (b.kind === 'pantalla') - (a.kind === 'pantalla')
  || editionOf(b.title.es) - editionOf(a.title.es); // la edición más reciente es la buena

export function markDuplicates(plans) {
  const buckets = new Map(); // solo se comparan los que comparten URL o fecha de inicio y lugar
  const add = (k, i) => (buckets.get(k) || buckets.set(k, []).get(k)).push(i);
  plans.forEach((p, i) => {
    if (!p.start || p.kind === 'estacional' || p.kind === 'lugar') return;
    if (p.source?.url) add(`u|${p.source.url}`, i);
    add(`d|${p.start}|${where(p)}`, i);
  });
  const root = plans.map((_, i) => i);
  const find = (i) => { while (root[i] !== i) i = root[i]; return i; };
  for (const list of buckets.values()) {
    for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
      const [i, j] = [find(list[x]), find(list[y])];
      if (i !== j && sameEvent(plans[list[x]], plans[list[y]])) root[Math.max(i, j)] = Math.min(i, j);
    }
  }
  const best = new Map();
  plans.forEach((p, i) => { const r = find(i); if (!best.has(r) || better(p, best.get(r)) < 0) best.set(r, p); });
  return plans.map((p, i) => { const b = best.get(find(i)); return b === p ? p : { ...p, dup: b.slug }; });
}
