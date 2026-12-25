import { readFileSync } from 'node:fs';
import path from 'node:path';
import { load as yamlLoad } from 'js-yaml';
import { ROOT } from './util.mjs';

const dayNum = (iso) => Math.floor(Date.parse(iso.slice(0, 10)) / 864e5);

/** Charlas TED. `hoy` (ISO): una por día desde `inicio`, por orden de lista y sin repetir hasta recorrerla; sin charlas, null. */
export function buildTed(today, cfgPath = path.join(ROOT, 'config/ted.yml')) {
  const { inicio, temas = {}, charlas } = yamlLoad(readFileSync(cfgPath, 'utf8')) || {};
  if (!charlas?.length) return { hoy: null, todas: [], temas };
  const n = charlas.length;
  const i = dayNum(today) - dayNum(inicio || today);
  return { hoy: charlas[((i % n) + n) % n], todas: charlas, temas };
}
