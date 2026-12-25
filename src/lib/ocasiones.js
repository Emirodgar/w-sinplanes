// Temas de ocasión: Halloween y Navidad. La ventana se calcula con la fecha del build; en el navegador
// la corrige el script de Base.astro con la fecha real en Madrid, por si el despliegue diario se retrasa.
import { TODAY, plans, isPast, isDated, hasText, isCourse, span, norm } from './data.js';

const year = Number(TODAY.slice(0, 4));
export const HALLOWEEN = { from: `${year}-10-24`, day: `${year}-10-31`, to: `${year}-11-01` };
// Navidad cruza el año: en enero todavía es la temporada que empezó el diciembre anterior.
const xmasYear = TODAY.slice(5, 7) === '12' ? year : year - 1;
export const NAVIDAD = { from: `${xmasYear}-12-01`, day: `${xmasYear}-12-25`, kings: `${xmasYear + 1}-01-06`, to: `${xmasYear + 1}-01-06` };
export const isNavidad = TODAY >= NAVIDAD.from && TODAY <= NAVIDAD.to;
/** Lo que necesita Base.astro: clase de <html>, favicon y ventana en "MM-DD" (si from > to, la ventana cruza el año). */
export const TEMAS = [
  { cls: 'halloween', icon: '/favicon-halloween.svg', from: HALLOWEEN.from.slice(5), to: HALLOWEEN.to.slice(5) },
  { cls: 'navidad', icon: '/favicon-navidad.svg', from: NAVIDAD.from.slice(5), to: NAVIDAD.to.slice(5) },
];
export const isHalloween = TODAY >= HALLOWEEN.from && TODAY <= HALLOWEEN.to;

/** Días que faltan para el 31 de octubre (0 = hoy, negativo = ya pasó). */
export const halloweenDaysLeft = () => Math.round((new Date(HALLOWEEN.day + 'T12:00:00Z') - new Date(TODAY + 'T12:00:00Z')) / 864e5);

const RE = /halloween|terror|miedo|bruj[ao]|tenorio|calabaza|zombi|fantasma|monstruo|vampir|esqueleto|cine fant/;
const STRONG = /halloween|terror|miedo|bruj[ao]/;

/** Planes con fecha de estos días con aire de Halloween, sin repetir título, los más temáticos primero. */
export function halloweenPlans(lang, n = 6) {
  const seen = new Set();
  return plans
    .filter((p) => isDated(p) && !isPast(p) && hasText(p, lang) && !isCourse(p) && span(p) <= 14)
    .filter((p) => p.start <= HALLOWEEN.to && (p.end || p.start) >= TODAY)
    .filter((p) => !/cancelad/.test(norm(p.title?.es || '')) && RE.test(norm(`${p.title?.es || ''} ${p.summary?.es || ''}`)))
    .sort((a, b) => {
      const sa = STRONG.test(norm(a.title?.es || '')) ? 0 : 1;
      const sb = STRONG.test(norm(b.title?.es || '')) ? 0 : 1;
      return sa - sb || (a.start < TODAY ? TODAY : a.start).localeCompare(b.start < TODAY ? TODAY : b.start);
    })
    .filter((p) => { const k = norm(p.title?.es || ''); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, n);
}

const daysTo = (from, to) => Math.round((new Date(to + 'T12:00:00Z') - new Date(from + 'T12:00:00Z')) / 864e5);

/** Texto de la cuenta atrás de hoy y los 3 días siguientes: { 'AAAA-MM-DD': texto }. El navegador elige el del día real. */
export function navidadCounts(N) {
  const out = {};
  for (let i = 0; i < 4; i++) {
    const d = new Date(Date.parse(TODAY + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10);
    if (d > NAVIDAD.to) break;
    const xmas = daysTo(d, NAVIDAD.day);
    const kings = daysTo(d, NAVIDAD.kings);
    out[d] = xmas > 1 ? N.xmasMany.replace('{n}', xmas) : xmas === 1 ? N.xmasEve : xmas === 0 ? N.xmas
      : kings > 1 ? N.kingsMany.replace('{n}', kings) : kings === 1 ? N.kingsEve : N.kings;
  }
  return out;
}

const RE_XMAS = /navid|villancic|cascanueces|papa noel|cabalgata|reyes magos|nochevieja|(?<!ana )\bbelen(es)?\b/;
const RE_NACIMIENTO = /\bbelen(es)?\b/;
const RE_NO_PLAN = /cancelad|\bbases\b|certamen|concurso|campamento|\bprograma\b|programacion/;

/** Planes navideños en marcha o por empezar, repartidos: uno por provincia y, como mucho, dos belenes. */
export function navidadPlans(lang, n = 6) {
  const provinces = new Set();
  let nacimientos = 0;
  return plans
    .filter((p) => isDated(p) && !isPast(p) && hasText(p, lang) && !isCourse(p) && p.place?.provincia && span(p) <= 45)
    .filter((p) => p.start <= NAVIDAD.to && RE_XMAS.test(norm(p.title?.es)) && !RE_NO_PLAN.test(norm(p.title?.es)))
    .sort((a, b) => (a.start < TODAY ? TODAY : a.start).localeCompare(b.start < TODAY ? TODAY : b.start) || span(a) - span(b))
    .filter((p) => {
      const nacimiento = RE_NACIMIENTO.test(norm(p.title.es));
      if (provinces.has(p.place.provincia) || (nacimiento && nacimientos >= 2)) return false;
      provinces.add(p.place.provincia);
      if (nacimiento) nacimientos++;
      return true;
    })
    .slice(0, n);
}
