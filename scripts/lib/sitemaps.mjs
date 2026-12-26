// Integración de Astro: tras el build escribe el sitemap. Solo se envía a Google el español y lo que tiene contenido propio (ver `inSitemap`);
// el resto de páginas e idiomas siguen publicados y enlazados, pero no se envían.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const OTHER_LANGS = ['en', 'fr', 'de', 'it', 'pt'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Slugs de los planes con ficha ampliada en español (texto propio, no solo el resumen de la agenda). */
export const slugsWithContent = (plans) => new Set(plans.filter((p) => p.content?.es?.texto?.length).map((p) => p.slug));

/**
 * ¿Se envía esta ruta (sin barras en los extremos; '' = portada) en el sitemap? Portada y listados en español, y las fichas de plan con
 * texto propio. Fuera: otros idiomas, eventos de agenda y lugares con solo un resumen, y las curiosidades sueltas (una frase y un enlace).
 */
export function inSitemap(route, withContent) {
  const [first, second] = route.split('/');
  if (OTHER_LANGS.includes(first)) return false;
  if (first === 'plan') return withContent.has(second);
  return !(first === 'curiosidades' && second);
}

/** Fecha (AAAA-MM-DD) del último cambio de cada ficha, por slug, a partir de `git blame --line-porcelain` de su YAML. */
export function contentDates(blame) {
  const dates = new Map();
  let day, slug;
  for (const l of blame.split(/\r?\n/)) {
    if (l.startsWith('committer-time ')) day = new Date(Number(l.slice(15)) * 1000).toISOString().slice(0, 10);
    if (l[0] !== '\t') continue;
    const line = l.slice(1);
    if (!line.trim() || line.trim().startsWith('#')) continue; // los rótulos de sección no son de ninguna ficha
    if (/^\S/.test(line)) slug = line.match(/^([\w-]+):/)?.[1]; // fichas-lugares.yml: el id es la clave
    else slug = line.match(/^ {2}- id: *["']?([\w-]+)/)?.[1] ?? slug; // seasonal.yml: lista de planes
    if (slug && !(dates.get(slug) >= day)) dates.set(slug, day);
  }
  return dates;
}

/** Fechas de todas las fichas; vacío sin historial completo de git (con un clon superficial saldrían todas con la fecha del último commit). */
function readContentDates(logger) {
  const git = (...args) => execFileSync('git', args, { cwd: fileURLToPath(new URL('../../', import.meta.url)), encoding: 'utf8', maxBuffer: 2 ** 28 });
  try {
    if (git('rev-parse', '--is-shallow-repository').trim() !== 'false') throw new Error('clon superficial (hace falta fetch-depth: 0)');
    return new Map(['config/seasonal.yml', 'config/fichas-lugares.yml'].flatMap((f) => [...contentDates(git('blame', '-w', '--line-porcelain', '--', f))]));
  } catch (e) {
    logger.warn(`sitemap sin lastmod: ${e.message}`);
    return new Map();
  }
}

function* htmlFiles(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* htmlFiles(p);
    else if (e.name === 'index.html') yield p;
  }
}

const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];

function parse(html) {
  const canonical = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => (attr(m[0], 'rel') === 'canonical' ? attr(m[0], 'href') : null)).find(Boolean);
  const noindex = [...html.matchAll(/<meta\b[^>]*>/g)].some((m) => attr(m[0], 'name') === 'robots' && /noindex/i.test(attr(m[0], 'content') || ''));
  return { canonical, noindex };
}

export function sitemaps({ site }) {
  return {
    name: 'sitemap-es',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const withContent = slugsWithContent(JSON.parse(readFileSync(new URL('../../data/plans.json', import.meta.url), 'utf8')));
        const dates = readContentDates(logger);
        const urls = [];
        for (const file of htmlFiles(out)) {
          const route = relative(out, file).split(sep).slice(0, -1).join('/');
          if (!inSitemap(route, withContent)) continue;
          const { canonical, noindex } = parse(readFileSync(file, 'utf8'));
          if (noindex || canonical !== `${site}/${route && `${route}/`}`) continue; // los duplicados apuntan a otra página
          urls.push({ loc: canonical, lastmod: route.startsWith('plan/') ? dates.get(route.slice(5)) : null });
        }
        const body = urls.sort((a, b) => a.loc.localeCompare(b.loc)).map((u) => `<url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n');
        writeFileSync(join(out, 'sitemap-es.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`);
        const lastmod = new Date().toISOString().slice(0, 10);
        writeFileSync(join(out, 'sitemap-index.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<sitemap><loc>${site}/sitemap-es.xml</loc><lastmod>${lastmod}</lastmod></sitemap>\n</sitemapindex>\n`);
        logger.info(`sitemap-es.xml: ${urls.length} URLs, ${urls.filter((u) => u.lastmod).length} con lastmod`);
      },
    },
  };
}
