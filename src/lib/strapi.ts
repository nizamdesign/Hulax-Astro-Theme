import { STRAPI_URL, STRAPI_MEDIA_URL } from 'astro:env/server';
import { getSecret } from 'astro:env/server';
import type { Blog, Project, Service, StrapiImage, StrapiListResponse, TeamMember } from '@/types/strapi';
import demoContent from '@/data/demo-content.json';

const PAGE_SIZE = 100;
const baseUrl = STRAPI_URL?.replace(/\/+$/, '');
let warnedMissingUrl = false;

/** Returns the absolute URL for a Strapi media path (local uploads are relative). */
export function mediaUrl(url: string | undefined | null): string {
  if (!url) return '';
  if (/^https?:\/\//.test(url)) return url;
  const base = (STRAPI_MEDIA_URL ?? baseUrl ?? '').replace(/\/+$/, '');
  return `${base}${url}`;
}

/** Builds a `srcset` from the image's responsive formats plus the original file. */
export function imageSrcset(image: StrapiImage | null | undefined): string | undefined {
  if (!image) return undefined;
  const candidates = Object.entries(image.formats ?? {})
    .filter(([name]) => name !== 'thumbnail')
    .map(([, format]) => ({ url: format.url, width: format.width }));
  if (image.width) candidates.push({ url: image.url, width: image.width });
  if (candidates.length < 2) return undefined;
  const unique = new Map(candidates.map((c) => [c.width, c]));
  return [...unique.values()]
    .sort((a, b) => a.width - b.width)
    .map((c) => `${mediaUrl(c.url)} ${c.width}w`)
    .join(', ');
}

async function request<T>(path: string, params: URLSearchParams): Promise<StrapiListResponse<T>> {
  const token = getSecret('STRAPI_API_TOKEN');
  const url = `${baseUrl}/api/${path}?${params.toString()}`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
  } catch (error) {
    throw new Error(`[strapi] Could not reach ${baseUrl}. Is Strapi running? (${(error as Error).message})`);
  }
  if (!response.ok) {
    const hint = response.status === 401 || response.status === 403
      ? ' Check STRAPI_API_TOKEN, or allow find/findOne for the Public role.'
      : '';
    throw new Error(`[strapi] ${response.status} ${response.statusText} for /api/${path}.${hint}`);
  }
  return response.json() as Promise<StrapiListResponse<T>>;
}

// Snapshot of the demo content exported from Strapi (scripts/export-demo-content.mjs).
const demoKeys: Record<string, keyof typeof demoContent> = {
  services: 'services',
  projects: 'projects',
  blogs: 'blogs',
  'team-members': 'teamMembers',
};

/** Fetches every published entry of a collection, following pagination. */
async function fetchAll<T>(path: string, query: Record<string, string>): Promise<T[]> {
  if (!baseUrl) {
    if (!warnedMissingUrl) {
      console.warn('[strapi] STRAPI_URL is not set; using the bundled demo content (src/data/demo-content.json).');
      warnedMissingUrl = true;
    }
    return (demoContent[demoKeys[path]] ?? []) as unknown as T[];
  }
  const items: T[] = [];
  let page = 1;
  let pageCount = 1;
  do {
    const params = new URLSearchParams({
      ...query,
      'pagination[page]': String(page),
      'pagination[pageSize]': String(PAGE_SIZE),
    });
    const json = await request<T>(path, params);
    items.push(...json.data);
    pageCount = json.meta?.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);
  return items;
}

// One request per collection per build; always fresh in dev so edits in Strapi show on reload.
const cache = new Map<string, Promise<unknown[]>>();
function cached<T>(key: string, load: () => Promise<T[]>): Promise<T[]> {
  if (import.meta.env.DEV) return load();
  if (!cache.has(key)) cache.set(key, load());
  return cache.get(key) as Promise<T[]>;
}

const withImage = { 'populate[image]': 'true' };

export const getServices = () =>
  cached<Service>('services', () => fetchAll('services', { ...withImage, 'sort[0]': 'serviceOrder:asc', 'sort[1]': 'createdAt:asc' }));

export const getProjects = () =>
  cached<Project>('projects', () => fetchAll('projects', { ...withImage, 'sort[0]': 'createdAt:asc' }));

export const getBlogs = () =>
  cached<Blog>('blogs', () => fetchAll('blogs', { ...withImage, 'sort[0]': 'date:desc', 'sort[1]': 'createdAt:asc' }));

export const getTeamMembers = () =>
  cached<TeamMember>('team-members', () => fetchAll('team-members', { ...withImage, 'sort[0]': 'createdAt:asc' }));

export type CollectionKey = 'services' | 'projects' | 'blogs' | 'teamMembers';

const routes: Record<CollectionKey, { base: string; list: string; load: () => Promise<{ slug: string }[]> }> = {
  services: { base: '/services', list: '/service', load: getServices },
  projects: { base: '/projects', list: '/project', load: getProjects },
  blogs: { base: '/blogs', list: '/blog', load: getBlogs },
  teamMembers: { base: '/team', list: '/team', load: getTeamMembers },
};

/** URL of an entry's detail page. */
export const entryUrl = (collection: CollectionKey, slug: string) => `${routes[collection].base}/${slug}`;

/** URL of the first entry of a collection (used by the "Cms" menu links); falls back to its list page. */
export async function firstEntryUrl(collection: CollectionKey): Promise<string> {
  const [first] = await routes[collection].load();
  return first ? entryUrl(collection, first.slug) : routes[collection].list;
}

/** Formats a Strapi date (YYYY-MM-DD) like the original template: "May 23, 2025". */
export function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
}
