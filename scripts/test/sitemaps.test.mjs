// npm test · Al sitemap solo va el español, y de las fichas solo las que tienen texto propio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { contentDates, inSitemap, slugsWithContent } from '../lib/sitemaps.mjs';

const con = slugsWithContent([
  { slug: 'museo', content: { es: { texto: ['Texto propio.'] } } },
  { slug: 'evento' },
  { slug: 'solo-ingles', content: { en: { texto: ['Own text.'] } } },
  { slug: 'caducada', content: { es: { texto: [] } } },
]);

test('entran la portada, los listados y las fichas con texto propio en español', () => {
  for (const r of ['', 'museos', 'lugares/castilla-y-leon/salamanca', 'curiosidades', 'plan/museo']) assert.ok(inSitemap(r, con), r);
});
test('quedan fuera los otros idiomas, las fichas sin texto y las curiosidades sueltas', () => {
  for (const r of ['en', 'en/plan/museo', 'pt/plano/museo', 'plan/evento', 'plan/solo-ingles', 'plan/caducada', 'curiosidades/pixar-in-a-box']) assert.ok(!inSitemap(r, con), r);
});
test('lastmod: la fecha de la línea más reciente de cada ficha, sin contar los rótulos de sección', () => {
  const blame = (rows) => rows.map(([d, line]) => `committer-time ${Date.parse(d) / 1000}\n\t${line}\n`).join('');
  const lugares = contentDates(blame([['2026-10-21', 'museo:'], ['2026-11-04', '  contenido:'], ['2026-10-21', '    texto: hola'], ['2026-12-25', '# ---- Sevilla ----'], ['2026-10-23', 'alcazar:']]));
  assert.deepEqual([...lugares], [['museo', '2026-11-04'], ['alcazar', '2026-10-23']]);
  const citas = contentDates(blame([['2026-12-01', 'citas:'], ['2026-10-20', '  - id: goya'], ['2026-10-22', '    temas: [pantalla]'], ['2026-10-21', '  - id: fallas']]));
  assert.equal(citas.get('goya'), '2026-10-22');
  assert.equal(citas.get('fallas'), '2026-10-21');
});
