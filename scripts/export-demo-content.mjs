/**
 * Exports the published content of the four Hulax collections from Strapi into
 * src/data/demo-content.json, and copies their images (every responsive size)
 * into public/demo-content/. The site uses this snapshot when STRAPI_URL is not
 * set, so the theme demo can be built and hosted without a running Strapi.
 *
 *   node --env-file=.env scripts/export-demo-content.mjs
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const STRAPI_URL = process.env.STRAPI_URL?.replace(/\/+$/, '');
const TOKEN = process.env.STRAPI_API_TOKEN;
if (!STRAPI_URL) throw new Error('Set STRAPI_URL (and STRAPI_API_TOKEN) in .env first.');

const root = path.resolve(import.meta.dirname, '..');
const mediaDir = path.join(root, 'public', 'demo-content');
const MEDIA_PREFIX = '/demo-content';

// Same queries as src/lib/strapi.ts, so the snapshot keeps the site's ordering.
const collections = {
  services: { path: 'services', sort: ['serviceOrder:asc', 'createdAt:asc'] },
  projects: { path: 'projects', sort: ['createdAt:asc'] },
  blogs: { path: 'blogs', sort: ['date:desc', 'createdAt:asc'] },
  teamMembers: { path: 'team-members', sort: ['createdAt:asc'] },
};

const headers = { Accept: 'application/json', ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}) };
const downloads = new Map();

/** Rewrites a Strapi media URL to the local snapshot path and queues the download. */
function localize(url) {
  const absolute = /^https?:\/\//.test(url) ? url : `${STRAPI_URL}${url}`;
  const file = path.basename(new URL(absolute).pathname);
  downloads.set(file, absolute);
  return `${MEDIA_PREFIX}/${file}`;
}

function localizeImage(image) {
  if (!image) return image;
  const formats = Object.fromEntries(
    Object.entries(image.formats ?? {})
      .filter(([name]) => name !== 'thumbnail')
      .map(([name, format]) => [name, { url: localize(format.url), width: format.width, height: format.height }]),
  );
  return {
    id: image.id,
    documentId: image.documentId,
    url: localize(image.url),
    alternativeText: image.alternativeText,
    width: image.width,
    height: image.height,
    formats,
  };
}

const snapshot = {};
for (const [key, { path: apiPath, sort }] of Object.entries(collections)) {
  const params = new URLSearchParams({ 'populate[image]': 'true', 'pagination[pageSize]': '100' });
  sort.forEach((value, i) => params.set(`sort[${i}]`, value));
  const res = await fetch(`${STRAPI_URL}/api/${apiPath}?${params}`, { headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for /api/${apiPath}`);
  const { data } = await res.json();
  snapshot[key] = data.map(({ createdBy, updatedBy, localizations, locale, ...entry }) => ({
    ...entry,
    image: localizeImage(entry.image),
  }));
  console.log(`${key}: ${data.length} entries`);
}

await rm(mediaDir, { recursive: true, force: true });
await mkdir(mediaDir, { recursive: true });
for (const [file, url] of downloads) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} downloading ${url}`);
  await writeFile(path.join(mediaDir, file), Buffer.from(await res.arrayBuffer()));
}
console.log(`images: ${downloads.size} files -> public/demo-content/`);

await mkdir(path.join(root, 'src', 'data'), { recursive: true });
await writeFile(path.join(root, 'src', 'data', 'demo-content.json'), `${JSON.stringify(snapshot, null, 2)}\n`);
console.log('wrote src/data/demo-content.json');
