// Verifica que dist/ contiene TODO el esqueleto fijo, calculado solo desde config/. Si falta algo, el
// despliegue se cancela: unos datos rotos nunca pueden dejar el sitio sin páginas.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { load as yamlLoad } from 'js-yaml';
import { readFileSync } from 'node:fs';
import { ROOT, slugify, readJSON } from './lib/util.mjs';
import { readLugares } from './lib/seasonal.mjs';
import { buildEscapadas } from './lib/escapadas.mjs';

const LANGS = ['es', 'en', 'fr', 'de', 'it', 'pt'];
const SEG = {
  es: { plan: 'plan', topics: 'temas', places: 'lugares', calendar: 'calendario', museums: 'museos', routes: 'rutas', parks: 'parques', books: 'libros', series: 'series', movies: 'peliculas', podcasts: 'podcasts', ted: 'charlas-ted', races: 'carreras', sports: 'deportes', curiosities: 'curiosidades' }, en: { plan: 'plan', topics: 'topics', places: 'places', calendar: 'calendar', museums: 'museums', routes: 'routes', parks: 'parks', books: 'books', series: 'series', movies: 'movies', podcasts: 'podcasts', ted: 'ted-talks', races: 'races', sports: 'sports', curiosities: 'curiosities' },
  fr: { plan: 'plan', topics: 'themes', places: 'lieux', calendar: 'calendrier', museums: 'musees', routes: 'itineraires', parks: 'parcs', books: 'livres', series: 'series', movies: 'films', podcasts: 'podcasts', ted: 'conferences-ted', races: 'courses', sports: 'sports', curiosities: 'curiosites' }, de: { plan: 'plan', topics: 'themen', places: 'orte', calendar: 'kalender', museums: 'museen', routes: 'routen', parks: 'naturparks', books: 'buecher', series: 'serien', movies: 'filme', podcasts: 'podcasts', ted: 'ted-talks', races: 'laeufe', sports: 'sport', curiosities: 'kuriositaeten' },
  it: { plan: 'piano', topics: 'temi', places: 'luoghi', calendar: 'calendario', museums: 'musei', routes: 'itinerari', parks: 'parchi', books: 'libri', series: 'serie', movies: 'film', podcasts: 'podcast', ted: 'ted-talks', races: 'corse', sports: 'sport', curiosities: 'curiosita' }, pt: { plan: 'plano', topics: 'temas', places: 'locais', calendar: 'calendario', museums: 'museus', routes: 'rotas', parks: 'parques', books: 'livros', series: 'series', movies: 'filmes', podcasts: 'podcasts', ted: 'palestras-ted', races: 'corridas', sports: 'desportos', curiosities: 'curiosidades' },
};
const MONTHS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  fr: ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'],
  de: ['januar', 'februar', 'maerz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'],
  it: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  pt: ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
};

const topics = readJSON('config/topics.json');
const geo = readJSON('config/geo.json');
const doc = yamlLoad(readFileSync(path.join(ROOT, 'config/seasonal.yml'), 'utf8'));
const planSlugs = [...(doc.temporada || []), ...(doc.citas || []), ...readLugares()].map((x) => x.id);

const expected = [];
for (const l of LANGS) {
  const pre = l === 'es' ? '' : `${l}/`;
  const s = SEG[l];
  expected.push(`${pre}`, `${pre}${s.topics}`, `${pre}${s.places}`, `${pre}${s.calendar}`, `${pre}${s.museums}`, `${pre}${s.routes}`, `${pre}${s.parks}`, `${pre}${s.books}`, `${pre}${s.series}`, `${pre}${s.movies}`, `${pre}${s.podcasts}`, `${pre}${s.ted}`, `${pre}${s.races}`, `${pre}${s.sports}`, `${pre}${s.curiosities}`);
  topics.filter((t) => !t.page).forEach((t) => expected.push(`${pre}${s.topics}/${l === 'es' ? t.id : t.slugs[l]}`));
  geo.forEach((c) => { expected.push(`${pre}${s.places}/${c.slug}`); c.provincias.forEach((p) => expected.push(`${pre}${s.places}/${c.slug}/${slugify(p)}`)); });
  MONTHS[l].forEach((m) => expected.push(`${pre}${s.calendar}/${m}`));
  planSlugs.forEach((id) => expected.push(`${pre}${s.plan}/${id}`));
}

buildEscapadas().forEach((c) => expected.push(`lugares/${c.ccaa}/${c.slug}/escapadas`)); // solo en español

const missing = expected.filter((e) => !existsSync(path.join(ROOT, 'dist', e, 'index.html')));
console.log(`Esqueleto: ${expected.length} páginas esperadas, ${missing.length} ausentes.`);
if (missing.length) { console.error(missing.slice(0, 30).join('\n')); process.exit(1); }
