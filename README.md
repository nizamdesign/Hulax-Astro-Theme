# Hulax: Solar Energy Astro Theme

Hulax is a clean, modern theme for solar energy providers, green-tech companies and sustainable-energy startups. It is a static Astro site whose services, projects, blog posts and team members are managed in [Strapi](https://strapi.io).

- Astro 7, fully static output (no client framework)
- Strapi 5 CMS for four collections, with a ready-made schema and demo content
- Responsive layouts for desktop, tablet and mobile, with scroll and hover animations
- SEO meta, Open Graph tags, canonical URLs and an XML sitemap

## Requirements

- Node.js 22.23.4 or later (an even-numbered LTS release)
- A Strapi 5.47+ instance for your own content. The `strapi/` folder in this repository is ready to run.
- No Strapi yet? The theme builds with bundled demo content (see below).

## Quick start

```sh
# 1. CMS
cd strapi
cp .env.example .env          # then replace every "tobemodified" value
npm install
npm run seed                  # imports demo content + images, prints a read-only API token
npm run develop               # http://localhost:1337/admin (create your admin user)

# 2. Theme
cd ..
cp .env.example .env          # set STRAPI_URL and STRAPI_API_TOKEN (from the seed output)
npm install
npm run dev                   # http://localhost:4321
```

| Command | Action |
| :-- | :-- |
| `npm run dev` | Start the dev server. CMS content is fetched on every request. |
| `npm run build` | Type-check, then build the static site to `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run check` | Run `astro check`. |
| `npm run export:demo` | Refresh the bundled demo content from your Strapi (`src/data/demo-content.json`, `public/demo-content/`). |

## Environment variables

| Variable | Required | Description |
| :-- | :-- | :-- |
| `STRAPI_URL` | yes | Base URL of your Strapi instance, e.g. `https://cms.example.com`. |
| `STRAPI_API_TOKEN` | yes* | Read-only API token (Strapi → Settings → API Tokens). *Optional only if you give the Public role `find`/`findOne` access. |
| `STRAPI_MEDIA_URL` | no | Base URL for media if it differs from `STRAPI_URL` (e.g. a CDN in front of `/uploads`). |

**Demo content.** Without `STRAPI_URL`, the site builds from a snapshot exported from Strapi (`src/data/demo-content.json` with images in `public/demo-content/`). The theme preview therefore runs on any static host with no CMS. Once `STRAPI_URL` is set, all content comes from your Strapi, and you can delete both snapshot paths. With `STRAPI_URL` set but unreachable, the build stops with a clear error instead of publishing empty pages.

## Project structure

```text
/
├── public/
│   ├── demo-content/        # Demo CMS images (used only without STRAPI_URL)
│   ├── images/              # Theme images (logos, section images, icons)
│   └── js/                  # jQuery + webflow.js (navigation, dropdowns, animations)
├── scripts/export-demo-content.mjs
├── strapi/                  # Strapi 5 CMS: schemas, seed data, MCP config
└── src/
    ├── components/
    │   ├── cms/             # BlogCard, ProjectCard, ServiceCard, ServiceLink, TeamCard, RichText
    │   ├── global/          # Nav, Footer, SeoMeta
    │   ├── sections/        # Testimonials (shared by home and about)
    │   └── ui/              # ArrowIcon, SocialIcon, TeamSocialIcon
    ├── data/demo-content.json  # Demo CMS snapshot
    ├── config/
    │   ├── config.json      # Site title, URL, logos, default SEO, contact form, footer credit
    │   ├── menu.json        # Header menu, "Pages" dropdown, footer columns
    │   └── social.json      # Footer social links
    ├── layouts/BaseLayout.astro
    ├── lib/                 # strapi.ts (data fetching, media helpers), links.ts
    ├── pages/               # Routes (see below)
    ├── styles/              # normalize.css, webflow.css, hulax.webflow.css
    └── types/strapi.ts      # Types for the Strapi responses
```

## Pages and routes

| Route | Content |
| :-- | :-- |
| `/` | Home: hero, about, features, services (CMS), impact numbers, process, testimonials, FAQ |
| `/about` | About, core values, impact, team preview (first 3 members, CMS), testimonials |
| `/service`, `/services/[slug]` | Services list and detail (CMS) |
| `/project`, `/projects/[slug]` | Projects grid and detail (CMS) |
| `/blog`, `/blogs/[slug]` | Blog list and article with three related posts (CMS) |
| `/team`, `/team/[slug]` | Team list and member detail (CMS) |
| `/contact` | Contact details and form |
| `/utility/style-guide`, `/utility/licenses`, `/utility/changelog` | Utility pages |
| `/401`, `/404` | Protected-page and not-found screens |

## Content model (Strapi)

All four are collection types with Draft & Publish. Only published entries appear on the site.

| Collection | API ID | Fields | Used on |
| :-- | :-- | :-- | :-- |
| Service | `services` | name, slug, serviceOrder, summary, image, details (Blocks) | Home, `/service`, `/services/[slug]` |
| Project | `projects` | name, slug, image, details (Blocks) | `/project`, `/projects/[slug]` |
| Blog | `blogs` | title, slug, date, image, details (Blocks) | `/blog`, `/blogs/[slug]` |
| Team Member | `team-members` | name, slug, designation, image, socialLinkOne (LinkedIn), socialLinkTwo (Instagram), bio, email, phone | `/about`, `/team`, `/team/[slug]` |

Sort order: services by `serviceOrder`, blogs by `date` (newest first), and projects and team members by creation order. Slugs are generated from the name or title and can be edited in Strapi.

The "Cms" links in the header dropdown and footer (`"collection": "services"` in `menu.json`) always point to the first entry of that collection.

## Configuration

- **Site and SEO**: `src/config/config.json` → `site` and `metadata`. Pages can override the title, description and image through `BaseLayout` props.
- **Navigation**: `src/config/menu.json`. Use `url` for a fixed link or `collection` for "first entry of a CMS collection".
- **Social links**: `src/config/social.json`. Icons exist for `x`, `facebook`, `instagram` and `linkedin`.
- **Contact form**: set `contact_form.action` in `config.json` to any endpoint that accepts form posts (Formspree, Basin, Getform, your own API). Fields are sent as `name`, `email`, `phone` and `message`. The success and error messages from the design are shown automatically. Until an action is set, submitting shows the error message.

## Animations and interactions

Navigation, dropdowns, the FAQ accordion and the scroll and hover animations run on `public/js/webflow.js`, the runtime the design was built with. Its animations are keyed by the `pageId` passed to `BaseLayout` and by the `data-w-id` attributes in the markup. Keep both when you edit a section, or its animation will stop running. Elements that animate in start with `style="opacity:0"`.

## Deployment

The site is fully static, so `dist/` can be hosted on any static host (Netlify, Vercel, Cloudflare Pages, S3, ...).

1. Deploy Strapi somewhere publicly reachable, or use a cloud upload provider. Image URLs point at Strapi's `/uploads` unless the provider returns absolute URLs.
2. Set `site.base_url` in `src/config/config.json` to your domain (used for canonical URLs and the sitemap).
3. Set `STRAPI_URL` and `STRAPI_API_TOKEN` in your host's build environment.
4. Rebuild on content changes: create a deploy hook on your host, then add it in Strapi under **Settings → Webhooks** with the `entry.publish`, `entry.unpublish` and `entry.delete` events.

## Strapi MCP server

The Strapi project enables Strapi's built-in [MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server), so any MCP client can list, create, update and publish entries and browse the media library. See `strapi/README.md` for setup.

## Credits

Design by [Glimix Studio](https://glimix.studio). Fonts: Geist and Inter (Google Fonts). See `/utility/licenses` for image and icon licenses.
