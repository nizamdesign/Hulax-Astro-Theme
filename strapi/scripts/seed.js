'use strict';

/**
 * Seeds the Hulax content (services, projects, blogs, team members) and their
 * images into Strapi, then creates a read-only API token for the Astro site.
 *
 *   npm run seed            # skips collections that already have entries
 *   npm run seed -- --force # deletes existing entries of these collections first
 */
const fs = require('fs');
const path = require('path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const DATA_DIR = path.join(__dirname, '..', 'data');
const FORCE = process.argv.includes('--force');
const TOKEN_NAME = 'Astro frontend (read-only)';

const COLLECTIONS = [
  { key: 'services', uid: 'api::service.service', label: 'name' },
  { key: 'projects', uid: 'api::project.project', label: 'name' },
  { key: 'blogs', uid: 'api::blog.blog', label: 'title' },
  { key: 'teamMembers', uid: 'api::team-member.team-member', label: 'name' },
];

const uploaded = new Map();

async function uploadImage(strapi, fileName, alt) {
  if (uploaded.has(fileName)) return uploaded.get(fileName);

  const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name: fileName } });
  if (existing) {
    uploaded.set(fileName, existing.id);
    return existing.id;
  }

  const filepath = path.join(DATA_DIR, 'uploads', fileName);
  const { size } = fs.statSync(filepath);
  const [file] = await strapi
    .plugin('upload')
    .service('upload')
    .upload({
      files: { filepath, originalFilename: fileName, mimetype: 'image/webp', size },
      data: { fileInfo: { name: fileName, alternativeText: alt, caption: alt } },
    });

  uploaded.set(fileName, file.id);
  return file.id;
}

async function seedCollection(strapi, { key, uid, label }, items) {
  const documents = strapi.documents(uid);
  const count = await documents.count({});

  if (count > 0 && !FORCE) {
    console.log(`- ${key}: ${count} entries already exist, skipped (use --force to replace)`);
    return;
  }

  if (FORCE) {
    const existing = await documents.findMany({ fields: ['documentId'], status: 'draft' });
    for (const doc of existing) await documents.delete({ documentId: doc.documentId });
  }

  // Entries are created in display order; the site sorts by createdAt where no
  // explicit order field exists, matching the original manual ordering.
  for (const item of items) {
    const image = await uploadImage(strapi, item.image, item[label]);
    await documents.create({ data: { ...item, image }, status: 'published' });
  }
  console.log(`- ${key}: ${items.length} entries created`);
}

async function ensureReadOnlyToken(strapi) {
  const tokens = strapi.service('admin::api-token-content-api');
  if (await tokens.exists({ name: TOKEN_NAME })) {
    console.log(`- API token "${TOKEN_NAME}" already exists (regenerate it in Settings > API Tokens if you lost it)`);
    return;
  }
  const token = await tokens.create({
    name: TOKEN_NAME,
    description: 'Used by the Astro frontend to read published content.',
    type: 'read-only',
    lifespan: null,
  });
  console.log('\nRead-only API token for Astro (shown once, put it in the theme's .env as STRAPI_API_TOKEN):');
  console.log(`\n  ${token.accessKey}\n`);
}

async function main() {
  const seed = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'seed.json'), 'utf8'));
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();
  strapi.log.level = 'error';

  try {
    console.log('Seeding Hulax content…');
    for (const collection of COLLECTIONS) {
      await seedCollection(strapi, collection, seed[collection.key]);
    }
    await ensureReadOnlyToken(strapi);
    console.log('Done.');
  } finally {
    await strapi.destroy();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
