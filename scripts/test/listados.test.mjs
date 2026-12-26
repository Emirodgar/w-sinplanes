// npm test · Casos reales que han llegado a verse mal en la web.
import test from 'node:test';
import assert from 'node:assert/strict';
import { markDuplicates } from '../lib/duplicados.mjs';
import { connects } from '../lib/trends.mjs';
import { currentContent } from '../lib/seasonal.mjs';

const plan = (slug, title, o = {}) => ({
  slug, kind: 'evento', title: { es: title }, start: '2027-01-11', end: '2027-01-11', time: null,
  place: { scope: 'local', municipio: 'Salamanca', provincia: 'Salamanca', venue: null }, ...o, source: { name: 'x', url: null, ...o.source },
});
const dups = (...list) => markDuplicates(list).filter((p) => p.dup).map((p) => `${p.slug}>${p.dup}`);
const jcyl = { url: 'https://bibliotecas.jcyl.es/x/Evento/1285706900137/Comunicacion' };

test('evento retitulado por la agenda: se queda el que la fuente sigue listando', () => {
  const a = plan('viejo', 'XII Ciclo conferencias sobre la Antigüedad grecolatina', { source: jcyl, archived: true });
  const b = plan('nuevo', 'Antigüedad grecolatina: Música y Antigüedad', { source: jcyl });
  assert.deepEqual(dups(a, b), ['viejo>nuevo']);
});
test('las sesiones de un ciclo en días distintos no son duplicados', () => {
  assert.deepEqual(dups(plan('a', 'Ciclo', { source: jcyl }), plan('b', 'Ciclo', { source: jcyl, start: '2027-01-18', end: '2027-01-18' })), []);
});
test('el mismo estreno en la prensa y en TMDB', () => {
  const o = { kind: 'pantalla', place: { scope: 'nacional' } };
  assert.deepEqual(dups(
    plan('tmdb', 'Estreno en cines: Jumanji: Mundo abierto', { ...o, source: { url: 'https://tmdb/1' } }),
    plan('prensa', "Estreno de 'Jumanji: mundo abierto'", { ...o, title: { es: "Estreno de 'Jumanji: mundo abierto'", en: 'x' }, source: { url: 'https://elpais/1' } }),
    plan('otro', 'Estreno en cines: Historias paralelas', { ...o, source: { url: 'https://tmdb/2' } }),
  ), ['tmdb>prensa']);
});
test('dos funciones de un festival con la web de la sala como enlace no se juntan', () => {
  const source = { url: 'http://www.zentralpamplona.com' };
  assert.deepEqual(dups(plan('a', 'Festival SantasPascuas 2026: BRAHAM BOBA', { source }), plan('b', 'Festival SantasPascuas 2026: "Bizi sintetikoak"', { source })), []);
});
test('dos fichas de la misma agenda sobre lo mismo: se queda la edición más alta', () => {
  const leon = (slug, title, o) => plan(slug, title, { start: '2026-12-25', end: '2027-01-01', place: { scope: 'local', municipio: 'León', provincia: 'León', venue: 'León' }, ...o });
  assert.deepEqual(dups(leon('xxii', 'XXII Festival Internacional Vive La Magia León'), leon('xxiii', 'XXIII Festival Internacional Vive La Magia León')), ['xxii>xxiii']);
  assert.deepEqual(dups(leon('a', "Títeres: 'El Rey Melchor'"), leon('b', 'Títeres: El Rey Melchor')).length, 1);
  assert.deepEqual(dups(leon('a', 'Taller (mañana)'), leon('b', 'Taller (tarde)')), []);
  assert.deepEqual(dups(leon('a', 'Taller', { time: '12:00' }), leon('b', 'Taller', { time: '18:00' })), []);
  assert.deepEqual(dups(plan('a', 'Programación infantil'), plan('b', 'Programación infantil')), []); // sin sala no se sabe
});

test('tendencias: el término genérico no conecta; el nombre propio, sí', () => {
  assert.equal(connects(plan('a', 'Escape Game: Emergencia navideña'), { term: 'game', news: ['NBA Christmas Day: a big game'] }), false);
  assert.equal(connects(plan('a', "Marc Sarrats: 'Vist per sentència' en Barcelona"), { term: 'sentencia', news: ['La sentencia final de los ERE'] }), false);
  assert.equal(connects(plan('a', 'Visitas guiadas en diciembre de 2026'), { term: 'diciembre', news: ['El tiempo en diciembre de 2026'] }), false);
  assert.equal(connects(plan('a', 'Dani Martín en Barcelona'), { term: 'dani martín', news: ['El refugio de Dani Martín'] }), true);
  assert.equal(connects(plan('a', 'Sorteo de la Lotería de Navidad'), { term: 'loteria', news: ['Novedades de la Lotería de Navidad'] }), true);
});

test('las fichas pierden solas lo caducado', () => {
  const f = { texto: ['fijo', { t: 'navidad', hasta: '2027-01-05' }], faq: [{ p: 'a', r: 'a', hasta: '2027-01-05' }, { p: 'b', r: 'b', desde: '2027-01-06' }] };
  assert.deepEqual(currentContent(f, '2027-01-05'), { texto: ['fijo', 'navidad'], faq: [{ p: 'a', r: 'a' }] });
  assert.deepEqual(currentContent(f, '2027-01-06'), { texto: ['fijo'], faq: [{ p: 'b', r: 'b' }] });
});
