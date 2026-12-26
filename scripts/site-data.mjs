// Compone los datos del sitio justo antes del build (npm run build / dev). SIN red y SIN IA.
//
//   esqueleto fijo   = config/seasonal.yml (planes estacionales + citas anuales con fechas calculadas) + traducciones cacheadas
//   datos variables  = data/events.json (lo que escriben los crons; puede faltar o estar viejo)
//   señal            = data/trends.json
//
// Salida (no se versiona): data/plans.json y data/site.json. Si los crons llevan semanas sin funcionar,
// el sitio sigue completo: los eventos pasados caducan solos y el calendario estacional sigue vigente.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT, todayISO, addDays } from './lib/util.mjs';
import { buildSeasonalPlans } from './lib/seasonal.mjs';
import { applyCachedTranslations } from './lib/translate.mjs';
import { applyTrends, readHistory } from './lib/trends.mjs';
import { markDuplicates } from './lib/duplicados.mjs';
import { buildBooks } from './lib/libros.mjs';
import { buildPodcasts } from './lib/podcasts.mjs';
import { buildTed } from './lib/ted.mjs';
import { buildEscapadas } from './lib/escapadas.mjs';
import { buildCuriosidades } from './lib/curiosidades.mjs';

const HORIZON_DAYS = 120;

const today = process.env.SINPLANES_TODAY || todayISO();
const readJSON = (rel, fallback) => (existsSync(path.join(ROOT, rel)) ? JSON.parse(readFileSync(path.join(ROOT, rel), 'utf8')) : fallback);

const skeleton = applyCachedTranslations(buildSeasonalPlans(today));
const events = readJSON('data/events.json', []).filter((p) => p.start <= addDays(today, HORIZON_DAYS)); // los pasados se conservan (noindex, con aviso)
const meta = readJSON('data/meta.json', {});

const plans = applyTrends(markDuplicates([...skeleton, ...events]), readHistory(), today)
  .sort((a, b) => (a.start || '9999').localeCompare(b.start || '9999'));

mkdirSync(path.join(ROOT, 'data'), { recursive: true });
writeFileSync(path.join(ROOT, 'data/plans.json'), JSON.stringify(plans));
// Cartelera: solo si es reciente (los crons la renuevan a diario); una cartelera vieja es peor que ninguna.
const cartelera = readJSON('data/cartelera.json', { peliculas: [] });
const fresh = cartelera.generated && (Date.parse(today) - Date.parse(cartelera.generated.slice(0, 10))) / 864e5 <= 21;
writeFileSync(path.join(ROOT, 'data/cine.json'), JSON.stringify({ peliculas: fresh ? cartelera.peliculas : [] }));
// Series: mismo criterio de frescura que la cartelera.
const seriesRaw = readJSON('data/series-tmdb.json', {});
const seriesFresh = seriesRaw.generated && (Date.parse(today) - Date.parse(seriesRaw.generated.slice(0, 10))) / 864e5 <= 21;
writeFileSync(path.join(ROOT, 'data/series.json'), JSON.stringify({
  mejores: seriesFresh ? (seriesRaw.mejores || seriesRaw.series || []) : [],
  novedades: seriesFresh ? (seriesRaw.novedades || []) : [],
  estrenos: seriesFresh ? (seriesRaw.estrenos || []) : [],
}));
// Películas: mismo criterio de frescura.
const pelisRaw = readJSON('data/peliculas-tmdb.json', {});
const pelisFresh = pelisRaw.generated && (Date.parse(today) - Date.parse(pelisRaw.generated.slice(0, 10))) / 864e5 <= 21;
writeFileSync(path.join(ROOT, 'data/peliculas.json'), JSON.stringify({
  generos: pelisRaw.generos || {},
  top: pelisFresh ? (pelisRaw.top || []) : [],
  estrenos: pelisFresh ? (pelisRaw.estrenos || []) : [],
  azar: pelisFresh ? (pelisRaw.azar || []) : [],
}));
writeFileSync(path.join(ROOT, 'data/libros.json'), JSON.stringify(buildBooks(today)));
writeFileSync(path.join(ROOT, 'data/podcasts.json'), JSON.stringify(buildPodcasts(today)));
writeFileSync(path.join(ROOT, 'data/escapadas.json'), JSON.stringify(buildEscapadas()));
writeFileSync(path.join(ROOT, 'data/ted.json'), JSON.stringify(buildTed(today)));
writeFileSync(path.join(ROOT, 'data/curiosidades.json'), JSON.stringify(buildCuriosidades(today)));
writeFileSync(path.join(ROOT, 'data/site.json'), JSON.stringify({
  today, generated: new Date().toISOString(), total: plans.length, skeleton: skeleton.length, events: events.length,
  dataUpdated: meta.generated || null,
}, null, 2));
console.log(`[site-data] ${today}: ${skeleton.length} planes de esqueleto + ${events.length} eventos${meta.generated ? ` (datos de ${meta.generated.slice(0, 10)})` : ' (sin datos de crons todavía)'}, ${plans.filter((p) => p.dup).length} duplicados fuera de los listados.`);
