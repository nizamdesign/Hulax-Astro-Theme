import { firstEntryUrl, type CollectionKey } from '@/lib/strapi';

export interface MenuLink {
  name: string;
  url?: string;
  /** Resolve to the first entry of a Strapi collection instead of a fixed URL. */
  collection?: CollectionKey;
}

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

/** True when `href` points at the page being rendered (Webflow's `w--current`). */
export const isCurrent = (href: string, pathname: string) => normalize(href) === normalize(pathname);

/** Attributes Webflow adds to links that point at the current page. */
export function currentAttrs(href: string, pathname: string, className: string) {
  const current = isCurrent(href, pathname);
  return {
    href,
    'aria-current': current ? 'page' : undefined,
    class: current ? `${className} w--current` : className,
  } as const;
}

export async function resolveLink(link: MenuLink): Promise<string> {
  if (link.collection) return firstEntryUrl(link.collection);
  return link.url ?? '#';
}
