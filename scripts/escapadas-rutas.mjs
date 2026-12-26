// npm run escapadas-rutas · Tiempo (min) y distancia (km) en coche de cada ciudad a los destinos de config/escapadas.yml.
// Usa el servidor público de OSRM (datos de OpenStreetMap), una petición por ciudad. Se ejecuta a mano al cambiar el catálogo;
// el build no toca la red: lee config/escapadas-rutas.json. Los tiempos son sin tráfico.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, getJSON } from './lib/util.mjs';
import { readEscapadas } from './lib/escapadas.mjs';

const RADIUS_KM = 180; // en línea recta; más lejos no cabe en un día y el servidor admite 100 puntos por petición
const km = ([a, b], [c, d]) => {
  const r = Math.PI / 180;
  return 12742 * Math.asin(Math.sqrt(Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2));
};

const { ciudades, destinos } = readEscapadas();
const out = {};
for (const c of ciudades) {
  const near = destinos.filter((d) => km(c.geo, d.geo) <= RADIUS_KM);
  const coords = [c, ...near].map((x) => `${x.geo[1]},${x.geo[0]}`).join(';');
  const r = await getJSON(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&annotations=duration,distance`);
  if (r.code !== 'Ok') throw new Error(`${c.id}: ${r.code}`);
  out[c.id] = {};
  near.forEach((d, i) => {
    const s = r.durations[0][i + 1];
    if (s != null) out[c.id][d.id] = [Math.round(s / 60), Math.round(r.distances[0][i + 1] / 1000)];
  });
  console.log(`${c.id}: ${Object.keys(out[c.id]).length} destinos`);
}
const body = Object.entries(out).map(([c, o]) => `  "${c}": ${JSON.stringify(o)}`).join(',\n');
writeFileSync(path.join(ROOT, 'config/escapadas-rutas.json'), `{\n${body}\n}\n`);
