# Hulax CMS (Strapi 5)

Content backend for the Hulax Astro theme: four collection types, demo content with images, and Strapi's MCP server enabled.

## Setup

```sh
cp .env.example .env     # replace every "tobemodified" value with a random secret
npm install
npm run seed             # demo content + images, prints a read-only API token for Astro
npm run develop          # http://localhost:1337/admin
```

`npm run seed` skips collections that already have entries. Use `npm run seed -- --force` to replace them.

## Content types

Defined as code in `src/api/*/content-types/*/schema.json`:

| Collection | Fields |
| :-- | :-- |
| `service` | name, slug (uid), serviceOrder, summary, image, details (Blocks) |
| `project` | name, slug (uid), image, details (Blocks) |
| `blog` | title, slug (uid), date, image, details (Blocks) |
| `team-member` | name, slug (uid), designation, image, socialLinkOne, socialLinkTwo, bio, email, phone |

There are no relations between the collections. Images are stored with responsive widths of 500, 800, 1080, 1600, 2000, 2600 and 3200px (`config/plugins.ts`), which the theme uses in its `srcset`s. Demo data lives in `data/seed.json` and `data/uploads/`.

## API access for the theme

The Public role has no access. The theme reads published content with a **read-only API token** (Settings → API Tokens). The seed script creates one named "Astro frontend (read-only)". Put it in the theme's `.env` (repository root) as `STRAPI_API_TOKEN`.

## MCP server

The MCP server is on (`mcp.enabled` in `config/server.ts`, turn it off with `MCP_ENABLED=false`). It serves `POST /mcp` over Streamable HTTP and authenticates with an **Admin token**.

1. In the admin panel, create an Admin token. Give it only the permissions the client needs, for example Content Manager read/create/update/publish on the four collections, plus Media Library read.
2. Connect your MCP client with these settings (client-specific steps are in the [Strapi MCP docs](https://docs.strapi.io/cms/features/strapi-mcp-server)):

   - Transport: Streamable HTTP
   - URL: `http://localhost:1337/mcp`
   - Header: `Authorization: Bearer YOUR_ADMIN_TOKEN`

The client then gets `list_*`, `get_*`, `create_*`, `update_*`, `publish_*`, `unpublish_*` and `discard_*_draft` tools for `service`, `project`, `blog` and `team-member`, plus Media Library tools.

Limits from the Strapi docs: MCP cannot create or change content types (edit the schema files or use the Content-Type Builder) and cannot upload files (upload through the Media Library, then reference the asset). `update_*` expects all required fields, not just the changed ones.

## Production

- Set `PUBLIC_URL`, real secrets and a production database (PostgreSQL or MySQL) in `.env` / `config/database.ts`.
- Serve `/uploads` publicly or configure a cloud upload provider. The Astro site links images from here.
- Add a webhook (Settings → Webhooks) to your static host's deploy hook so publishing content rebuilds the site.
