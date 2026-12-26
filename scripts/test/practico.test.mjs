// npm test · Todo lugar fijo tiene sus datos prácticos y cada valor tiene texto en los seis idiomas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readLugares, readFichasLugares, readPractico, buildSeasonalPlans } from '../lib/seasonal.mjs';
import { practico, practicoText, fmtDura } from '../../src/i18n/practico.js';

const datos = readPractico();
const CAMPOS = Object.keys(practico.es.f);

test('hay datos prácticos de todos los lugares, y de ninguno que no exista', () => {
  assert.deepEqual(Object.keys(datos).sort(), readLugares().map((l) => l.id).sort());
});
test('cada valor existe y tiene texto en todos los idiomas', () => {
  for (const [id, d] of Object.entries(datos)) {
    assert.deepEqual(Object.keys(d).filter((k) => !CAMPOS.includes(k)), [], `${id}: campo desconocido`);
    for (const k of CAMPOS.filter((c) => c !== 'acceso')) assert.ok(d[k], `${id}: falta ${k}`); // el acceso se omite si no es seguro
    assert.match(d.dura, /^(medio|dia|medio-dia|\d+(-\d+)?d?)$/, `${id}: dura`);
    for (const lang of Object.keys(practico)) for (const k of CAMPOS.filter((c) => c !== 'dura' && d[c])) {
      for (const v of [d[k]].flat()) assert.ok(practico[lang][k][v], `${id}: ${k} = ${v} (${lang})`);
    }
  }
});
test('formato de la duración y de las listas', () => {
  assert.deepEqual(['30-60', '60-120', '90', '45-90', '1d', '2-4d', 'medio'].map((v) => fmtDura('es', v)),
    ['30–60 min', '1–2 h', '1 h 30 min', '45 min – 1 h 30 min', '1 día', '2–4 días', 'Medio día']);
  assert.equal(practicoText('es', { momento: ['primera', 'atardecer'] }, 'momento'), 'Primera hora, atardecer');
  assert.equal(practicoText('de', { ideal: ['arte', 'familias'] }, 'ideal'), 'Kunst, Familien');
  assert.equal(practicoText('es', {}, 'acceso'), '');
});
test('los datos llegan al plan', () => {
  const p = buildSeasonalPlans('2027-01-15').find((x) => x.slug === 'plaza-mayor-salamanca');
  assert.equal(p.practical.acceso, 'libre');
});
test('las fotos de las fichas existen y, si llevan crédito, está completo y con licencia libre', () => {
  for (const [id, f] of Object.entries(readFichasLugares())) {
    if (f.imagen) assert.ok(existsSync(new URL(`../../public${f.imagen}`, import.meta.url)), `${id}: no existe ${f.imagen}`);
    if (f.imagen) assert.ok(existsSync(new URL(`../../public${f.imagen.replace('.webp', '-mini.webp')}`, import.meta.url)), `${id}: falta la miniatura -mini.webp`);
    const c = f.imagen_credito;
    if (!c) continue;
    assert.ok(c.autor && c.original && c.url_licencia?.includes('creativecommons.org'), `${id}: crédito incompleto`);
    assert.match(c.licencia, /^(CC0|CC BY(-SA)? \d\.\d( \w\w)?)$/, `${id}: licencia`);
  }
});
