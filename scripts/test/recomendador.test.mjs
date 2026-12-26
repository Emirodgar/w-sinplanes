// npm test · El recomendador de la portada propone lo que encaja y da motivos ciertos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isProposal, kidsOf, priceOf, agesOf, placeIndoor, eventIndoor, nearestProvince, rangeOf, isOpen, recommend } from '../../src/lib/recomendar.js';
import { RECO } from '../../src/i18n/recomendador.js';
import { load as yamlLoad } from 'js-yaml';
import { readJSON } from '../lib/util.mjs';
import { readLugares as lugares } from '../lib/seasonal.mjs';

const D = '2027-03-06', D2 = '2027-03-07';
const item = (id, o = {}) => ({ id, t: id, pr: 'Madrid', s: D, e: D, d: 0, c: null, g: 'cultura', ...o });
const place = (id, o = {}) => ({ id, t: id, pr: 'Madrid', p: 1, c: null, g: 'museos', ...o });
const run = (items, o = {}) => recommend(items, { city: 'Madrid', from: D, to: D, today: '2027-03-05', ...o });
const ids = (r) => r.map((x) => x.x.id);
const why = (r, id) => r.find((x) => x.x.id === id).why.map(([k]) => k);
const p = (es, o = {}) => ({ title: { es }, ...o });

test('anulados, agotados, residencias y talleres semanales no se proponen', () => {
  assert.equal(isProposal(p("Exposición 'Instantes' (ANULADA)"), 25), false);
  assert.equal(isProposal(p('Concierto', { price: '27 / 30 € (AGOTADAS)' }), 0), false);
  assert.equal(isProposal(p('Club de lectura en Alemán', { time: '18:00' }), 300), false);
  assert.equal(isProposal(p('Meditación para principiantes', { time: '19:00' }), 200), false);
  assert.equal(isProposal(p("Exposición 'El arte de guardar'"), 100), true);
  assert.equal(isProposal(p('Teatro de títeres', { time: '12:00' }), 0), true);
});
test('precio: gratis aunque la fuente lo marque como de pago, y null si no se sabe', () => {
  assert.equal(priceOf({ free: false, price: 'Acceso gratuito previa retirada' }), 0);
  assert.equal(priceOf({ price: '12/14€' }), 12);
  assert.equal(priceOf({ price: '6,00€-4,50€' }), 4.5);
  assert.equal(priceOf({ price: 'Desde 14,90 euros' }), 14.9);
  assert.equal(priceOf({ price: 'Tarifas del museo' }), null);
  assert.equal(priceOf({ price: null }), null);
});
test('edades: solo si el texto las dice', () => {
  assert.deepEqual(agesOf(p('Taller para niños de 8 a 12 años')), [8, 12]);
  assert.deepEqual(agesOf(p('Recomendada a partir de 4 años')), [4, 99]);
  assert.deepEqual(agesOf(p('Música para bebés')), [0, 3]);
  assert.equal(agesOf(p('Belén con más de 120 figuras')), null);
});
test('lugares fijos: a cubierto solo si el nombre lo deja claro', () => {
  assert.equal(placeIndoor(p('Museo Nacional del Prado', { topics: ['museos'] })), true);
  assert.equal(placeIndoor(p('Parque del Buen Retiro', { topics: ['naturaleza', 'museos'] })), false);
  assert.equal(placeIndoor(p('Gruta de las Maravillas', { topics: ['naturaleza'] })), true);
  assert.equal(placeIndoor({ ...p('Cuevas del Drach', { topics: ['naturaleza'] }), practical: { entorno: 'interior' } }), true);
  assert.equal(placeIndoor({ ...p('Parque de las Ciencias', { topics: ['naturaleza'] }), practical: { entorno: 'mixto' } }), null);
  assert.equal(placeIndoor(p('Torre de Bujaco', { topics: ['museos'] })), null);
});
test('sin provincia pero con coordenadas: la capital más cercana', () => {
  const caps = readJSON('config/provincias-geo.json');
  assert.equal(nearestProvince(43.2569, -2.9234, caps), 'Bizkaia');
  assert.equal(nearestProvince(42.8176, -1.6485, caps), 'Navarra');
  assert.equal(nearestProvince(48.85, 2.35, caps), null);
  assert.deepEqual(readJSON('config/geo.json').flatMap((c) => c.provincias).filter((n) => !caps[n]), []);
});
test('si llueve, a cubierto primero y con ese motivo; el aire libre, al final', () => {
  const r = run([item('fuera', { i: 0 }), item('dentro', { i: 1 })], { wx: { [D]: { p: 80, t: 15 } } });
  assert.deepEqual(ids(r), ['dentro', 'fuera']);
  assert.ok(why(r, 'dentro').includes('rain'));
  assert.ok(!why(r, 'fuera').some((k) => ['rain', 'dry'].includes(k)));
});
test('sin previsión no se habla del tiempo', () => {
  assert.ok(!why(run([item('a', { i: 1 })]), 'a').some((k) => ['rain', 'heat', 'cold', 'dry'].includes(k)));
});
test('fin de semana: un plan de varios días va al día con mejor tiempo', () => {
  const r = run([item('parque', { i: 0, e: D2, d: 1 })], { to: D2, wx: { [D]: { p: 90, t: 14 }, [D2]: { p: 5, t: 18 } } });
  assert.equal(r[0].day, D2);
});
test('con niños: fuera lo de otra edad y lo que no es infantil; con hermanos, válido para todos', () => {
  const list = [item('bebes', { k: 1, a: [0, 3] }), item('seis', { k: 1, a: [6, 12] }), item('todos', { k: 1, a: [3, 99] }), item('adultos')];
  assert.deepEqual(ids(run(list, { who: 'ninos', ages: ['8-12'] })).sort(), ['seis', 'todos']);
  assert.deepEqual(ids(run(list, { who: 'ninos', ages: ['0-3', '8-12'] })), ['todos']);
});
test('con niños: de los lugares fijos, solo los marcados y para su edad; con adolescentes, cualquiera', () => {
  const list = [place('banco'), place('parque', { n: [0, 99, 'correr'] }), place('torre', { n: [7, 99, 'subir'] }), place('hadas', { n: [3, 7, 'fantasia'] })];
  const kids = (ages) => ids(run(list, { who: 'ninos', ages })).sort();
  assert.deepEqual(kids([]), ['hadas', 'parque', 'torre']);
  assert.deepEqual(kids(['0-3']), ['hadas', 'parque']);
  assert.deepEqual(kids(['0-3', '8-12']), ['parque']);
  assert.deepEqual(kids(['13+']), ['banco', 'hadas', 'parque', 'torre']);
  assert.deepEqual(run(list, { who: 'ninos', ages: ['8-12'] }).find((r) => r.x.id === 'torre').why[0], ['spot', { m: 'subir', a: 7 }]);
  assert.equal(run(list, { who: 'pareja' }).length, 4);
});
test('un sitio de temporada no se propone cuando cierra', () => {
  assert.equal(isOpen(['03-01', '12-13'], '2026-12-26'), false);
  assert.equal(isOpen(['03-01', '12-13'], '2027-03-01'), true);
  assert.equal(isOpen(null, '2026-12-28', [1, '01-01']), false); // lunes
  assert.equal(isOpen(null, '2027-01-01', [1, '01-01']), false);
  assert.equal(isOpen(null, '2026-12-27', [1, 6]), true); // domingo
  assert.deepEqual(['2026-12-14', '2026-12-15', '2026-12-31', '2027-01-15'].map((d) => isOpen(null, d, ['12-15/12-31', '01-01/01-14'])), [true, false, false, true]);
  assert.equal(isOpen(['02-12', '01-06'], '2027-01-06'), true);
  assert.equal(isOpen(['02-12', '01-06'], '2027-01-20'), false);
  assert.deepEqual(ids(run([place('cueva', { o: ['04-01', '10-31'] }), place('museo')])), ['museo']);
  assert.equal(run([place('cueva', { o: ['03-07', '10-31'] })], { to: D2 })[0].day, D2);
});
test('lugares-visita.yml: ids que existen, edades con sentido y motivos en los seis idiomas', () => {
  const { ninos, abierto, cierra, abre } = yamlLoad(readFileSync(new URL('../../config/lugares-visita.yml', import.meta.url), 'utf8'));
  const known = new Set(lugares().map((l) => l.id));
  assert.deepEqual([...Object.keys(ninos), ...Object.keys(abierto), ...Object.keys(cierra), ...Object.keys(abre)].filter((id) => !known.has(id)), []);
  for (const [id, n] of Object.entries(ninos)) {
    assert.ok(n.desde >= 0 && n.desde <= 12 && (n.hasta ?? 99) > n.desde, id);
    for (const [lang, r] of Object.entries(RECO)) assert.ok(r.spots[n.motivo], `${id} ${lang} ${n.motivo}`);
  }
  const fecha = (d) => /^(\d\d-\d\d(\/\d\d-\d\d)?|20\d\d-\d\d-\d\d(\/20\d\d-\d\d-\d\d)?)$/.test(d) && (d.split('/')[1] ?? '99') > d.split('/')[0];
  for (const [id, s] of Object.entries(cierra)) assert.ok(s.every((d) => (typeof d === 'number' && d >= 1 && d <= 7) || fecha(d)), id);
  for (const [id, s] of Object.entries(abre)) assert.ok(s.every(fecha) && (cierra[id] || abierto[id]), id);
  for (const [id, s] of Object.entries(abierto)) assert.ok(s.length === 2 && s.every((d) => /^\d\d-\d\d$/.test(d)), id);
  for (const r of Object.values(RECO)) assert.deepEqual(Object.keys(r.spots), Object.keys(RECO.es.spots));
});
test('lo infantil sin etiqueta: 1 si el texto lo dice, 2 si suele gustarles, 0 si es de adultos o no va de eso', () => {
  assert.equal(kidsOf(p('Concierto', { topics: ['ninos'] })), 1);
  assert.equal(kidsOf(p('Danza y títeres en el Teatro Alhambra')), 1);
  assert.equal(kidsOf(p('Butaka Txikia 2026-2027: "Nallar"')), 1);
  assert.equal(kidsOf(p('XXIII Festival Internacional Vive La Magia León')), 2);
  assert.equal(kidsOf(p('Festival ZKZ Topaketa 2026: Gala de circo en Ermua')), 2);
  assert.equal(kidsOf(p('Gala de circo', { time: '22:30' })), 0);
  for (const s of ['Gala de magia y humor para público adulto', 'Víctor Manuel finaliza su gira en el Teatro Circo de Albacete', 'Artemisia: La Magia de la Luna en el Planetario',
    '+60: Antxon Magoa. Espectáculo de magia', "'Blancanieves' (LA CHANA TEATRO)", 'Concierto de Navidad con Coro Infantil', 'Cabalgata 2027 - Bases para la participación',
    'Narración oral para adultas/os: cuentacuentos']) assert.equal(kidsOf(p(s)), 0, s);
});
test('un espectáculo de magia se propone con niños diciendo que suele gustarles, y sigue valiendo en pareja', () => {
  const list = [item('magia', { k: 2 }), item('taller', { k: 1 })];
  const r = run(list, { who: 'ninos' });
  assert.ok(why(r, 'magia').includes('family') && !why(r, 'magia').includes('kids'));
  assert.equal(ids(run(list, { who: 'pareja' }))[0], 'magia');
});
test('otra sesión de lo hecho o de lo ya enseñado tampoco vuelve, aunque cambien las comillas', () => {
  const list = [item('a', { t: "Títeres: 'Pinocho'", v: 'Retiro' }), item('b', { t: 'Títeres: Pinocho', v: 'Retiro' }), item('c', { t: 'Títeres: Pinocho', v: 'Usera' })];
  assert.equal(run(list).length, 1);
  assert.deepEqual(ids(run(list, { done: new Set(['a']) })), ['c']);
  assert.deepEqual(ids(run(list, { skip: new Set(['a']) })), []);
});
test('un sitio que cierra ese día no se propone; en un fin de semana, se propone el día que abre', () => {
  const list = [item('museo', { p: 1, s: undefined, e: undefined, w: [6] })];
  assert.deepEqual(ids(run(list, { from: '2026-12-26', to: '2026-12-26' })), []);
  assert.equal(run(list, { from: '2026-12-26', to: '2026-12-27' })[0].day, '2026-12-27');
});
test('una apertura especial manda sobre el cierre semanal y la temporada, y no se repite otro año', () => {
  assert.deepEqual(['2026-12-28', '2026-12-29', '2027-12-27'].map((d) => isOpen(null, d, [1, 2], ['2026-12-28'])), [true, false, false]);
  assert.equal(isOpen(['04-01', '10-31'], '2026-12-28', null, ['2026-12-27/2026-12-30']), true);
  assert.deepEqual(['2027-05-03', '2028-05-01', '2027-11-08'].map((d) => isOpen(null, d, [1], ['03-01/10-31'])), [true, true, false]);
  const list = [place('museo', { w: [1], x: ['2026-12-28'] })];
  assert.deepEqual(ids(run(list, { from: '2026-12-28', to: '2026-12-28' })), ['museo']);
  assert.deepEqual(ids(run(list, { from: '2027-01-04', to: '2027-01-04' })), []);
});
test('sin niños no se propone lo que es solo para ellos', () => {
  assert.deepEqual(ids(run([item('taller', { k: 1, a: [6, 12] }), item('concierto')], { who: 'pareja' })), ['concierto']);
});
test('presupuesto: lo que no publica precio no pasa por gratis ni por barato', () => {
  const list = [item('gratis', { c: 0 }), item('barato', { c: 6 }), item('caro', { c: 30 }), item('nosesabe')];
  assert.deepEqual(ids(run(list, { budget: 'free' })), ['gratis']);
  assert.deepEqual(ids(run(list, { budget: 'cheap' })).sort(), ['barato', 'gratis']);
  assert.equal(run(list).length, 4);
});
test('hoy no se ofrece lo que ya ha empezado, y de noche lo que tiene hora va antes que un museo', () => {
  const o = { today: D, now: '19:00' };
  assert.deepEqual(ids(run([item('pasado', { h: '18:00' }), place('museo'), item('noche', { h: '21:00' })], o)), ['noche', 'museo']);
});
test('lo hecho y lo ya enseñado no vuelve, y no se repite el mismo título', () => {
  const list = [item('a'), item('b'), item('c', { t: 'b' })];
  assert.deepEqual(ids(run(list, { done: new Set(['a']) })).length, 1);
  assert.deepEqual(ids(run([item('a'), item('b')], { skip: new Set(['b']) })), ['a']);
});
test('variedad: no salen cuatro conciertos si hay otra cosa', () => {
  const list = [...Array(6)].map((_, i) => item('m' + i, { g: 'musica' })).concat(item('ruta', { g: 'naturaleza' }), item('libro', { g: 'libros' }));
  const g = run(list).map((r) => r.x.g);
  assert.ok(g.includes('naturaleza') && g.includes('libros'));
});
test('variedad: dos sesiones del mismo ciclo no van juntas si hay otra cosa', () => {
  const r = run([item('a', { t: 'Ciclo: uno' }), item('b', { t: 'Ciclo: dos' }), item('c')], { n: 2 });
  assert.ok(ids(r).includes('c'));
});
test('una exposición «al aire libre» no se da por buena', () => {
  assert.equal(eventIndoor(p('Exposición Ertibil', { indoor: false })), null);
  assert.equal(eventIndoor(p('Danza en la plaza', { indoor: false })), false);
});
test('fin de semana: el viernes incluye hoy, pero de noche empieza el sábado', () => {
  assert.deepEqual(rangeOf('weekend', '2027-03-05', '12:00'), ['2027-03-05', '2027-03-07']);
  assert.deepEqual(rangeOf('weekend', '2027-03-05', '23:00'), ['2027-03-06', '2027-03-07']);
  assert.deepEqual(rangeOf('weekend', '2027-03-03', '23:00'), ['2027-03-05', '2027-03-07']);
  assert.deepEqual(rangeOf('weekend', '2027-03-07', '23:00'), ['2027-03-07', '2027-03-07']);
});
test('cada motivo tiene texto en los seis idiomas y las mismas claves', () => {
  const src = readFileSync(new URL('../../src/lib/recomendar.js', import.meta.url), 'utf8');
  const keys = Object.keys(RECO.es.why).sort();
  for (const [lang, r] of Object.entries(RECO)) {
    assert.deepEqual(Object.keys(r).sort(), Object.keys(RECO.es).sort(), lang);
    assert.deepEqual(Object.keys(r.why).sort(), keys, lang);
  }
  for (const k of keys) assert.ok(src.includes(`'${k}'`) || src.includes(`${k}:`), k);
});

test('estas provincias tienen un sitio al aire libre que no cierra nunca, para los festivos', () => {
  const lee = (f) => yamlLoad(readFileSync(new URL(`../../config/${f}`, import.meta.url), 'utf8'));
  const visita = lee('lugares-visita.yml');
  const practico = lee('practico-lugares.yml');
  const lugares = Object.values(lee('lugares.yml')).filter(Array.isArray).flat();
  for (const prov of ['Álava', 'Ávila', 'Burgos', 'Huesca', 'Lleida', 'León', 'Toledo', 'Zamora']) {
    const siempre = lugares.filter((l) => l.lugar?.[0] === prov && visita.ninos[l.id]
      && practico[l.id]?.entorno === 'exterior' && !visita.cierra[l.id] && !visita.abierto[l.id]);
    assert.ok(siempre.length, `${prov} se queda sin propuestas con niños en festivos`);
  }
});
