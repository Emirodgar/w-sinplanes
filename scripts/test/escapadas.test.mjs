// npm test · El catálogo de escapadas es coherente: todo destino tiene ruta y toda propuesta sale en su página.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readEscapadas, buildEscapadas } from '../lib/escapadas.mjs';
import { buildSeasonalPlans } from '../lib/seasonal.mjs';
import { readJSON, resolveProvince } from '../lib/util.mjs';

const doc = readEscapadas();
const rutas = readJSON('config/escapadas-rutas.json');

test('destinos: ids únicos, valores conocidos y coordenadas en la península', () => {
  assert.equal(new Set(doc.destinos.map((d) => d.id)).size, doc.destinos.length);
  for (const d of doc.destinos) {
    assert.ok(resolveProvince(d.lugar[0]), `${d.id}: provincia`);
    assert.ok(['pueblo', 'ciudad', 'naturaleza', 'monumento'].includes(d.tipo), `${d.id}: tipo`);
    assert.ok(['medio', 'dia'].includes(d.dura), `${d.id}: dura`);
    assert.ok(d.para.every((k) => ['pareja', 'ninos', 'lluvia'].includes(k)), `${d.id}: para`);
    assert.ok(d.geo[0] > 35.9 && d.geo[0] < 43.9 && d.geo[1] > -9.4 && d.geo[1] < 3.4, `${d.id}: geo`);
  }
});
test('todo destino sale desde alguna ciudad (si no, falta npm run escapadas-rutas)', () => {
  const used = new Set(buildEscapadas().flatMap((c) => c.destinos.map((d) => d.id)));
  assert.deepEqual(doc.destinos.filter((d) => !used.has(d.id)).map((d) => d.id), []);
});
test('cada ciudad tiene rutas, al menos 8 destinos y sus propuestas están entre ellos', () => {
  for (const c of buildEscapadas()) {
    assert.ok(rutas[c.id], `${c.id}: sin rutas`);
    assert.ok(c.destinos.length >= 8, `${c.id}: ${c.destinos.length} destinos`);
    for (const e of c.elige) assert.ok(c.destinos.some((d) => d.id === e.id), `${c.id}: propone ${e.id} y queda fuera de su alcance`);
  }
});
test('los enlaces a fichas y las coordenadas de lugares apuntan a planes que existen', () => {
  const slugs = new Set(buildSeasonalPlans('2027-01-15').map((p) => p.slug));
  assert.deepEqual(doc.destinos.filter((d) => d.plan && !slugs.has(d.plan)).map((d) => d.plan), []);
  assert.deepEqual(Object.keys(readJSON('config/lugares-geo.json')).filter((id) => !slugs.has(id)), []);
});
