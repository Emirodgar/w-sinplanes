// Escapadas de un día (config/escapadas.yml): une ciudades, destinos y tiempos en coche (config/escapadas-rutas.json).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { load as yamlLoad } from 'js-yaml';
import { ROOT, readJSON, resolveProvince, slugify } from './util.mjs';

const MIN_MINUTES = 15; // por debajo no es una escapada: es la propia ciudad

export const readEscapadas = () => yamlLoad(readFileSync(path.join(ROOT, 'config/escapadas.yml'), 'utf8'));

/** Una entrada por ciudad, con su comunidad y sus destinos al alcance, del más cercano al más lejano. */
export function buildEscapadas({ ciudades, destinos } = readEscapadas(), rutas = readJSON('config/escapadas-rutas.json')) {
  return ciudades.map((c) => {
    const lista = destinos
      .filter((d) => rutas[c.id]?.[d.id])
      .map((d) => ({ ...d, min: rutas[c.id][d.id][0], km: rutas[c.id][d.id][1] }))
      .filter((d) => d.min >= MIN_MINUTES && d.min <= c.max)
      .sort((a, b) => a.min - b.min || a.nombre.localeCompare(b.nombre, 'es'));
    return { ...c, ccaa: resolveProvince(c.provincia).ccaa, slug: slugify(c.provincia), destinos: lista };
  });
}
