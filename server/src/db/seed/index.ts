import dotenv from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../../.env') });

const seedDir = resolve(__dirname, '../../../../seed');

import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { readFileSync } from 'fs';
import { themes } from '../schema/themes.js';
import { cropKinds } from '../schema/crop-kinds.js';
import { users } from '../schema/users.js';
import { userSettings } from '../schema/user-settings.js';
import { gardens } from '../schema/gardens.js';
import { plans } from '../schema/plans.js';
import { planObjects } from '../schema/plan-objects.js';
import { beds } from '../schema/beds.js';
import { hashPassword } from '../../utils/password.js';
import { eq } from 'drizzle-orm';

function loadSeed<T>(file: string): T {
  return JSON.parse(readFileSync(resolve(seedDir, file), 'utf-8')) as T;
}

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);

  console.log('Seeding themes...');
  const themesData = loadSeed<Array<{ id: string; title: string; tokens: Record<string, string> }>>('themes.json');
  for (let i = 0; i < themesData.length; i++) {
    const t = themesData[i];
    await db
      .insert(themes)
      .values({ id: t.id, title: t.title, tokens: t.tokens, sortOrder: i })
      .onConflictDoUpdate({
        target: themes.id,
        set: { title: t.title, tokens: t.tokens, sortOrder: i },
      });
  }
  console.log(`  ${themesData.length} themes seeded.`);

  console.log('Seeding crop kinds...');
  const cropsData = loadSeed<Array<{ id: string; title: string; defaultParams: Record<string, unknown> }>>('crop_kinds.json');
  for (const c of cropsData) {
    await db
      .insert(cropKinds)
      .values({ id: c.id, title: c.title, defaultParams: c.defaultParams })
      .onConflictDoUpdate({
        target: cropKinds.id,
        set: { title: c.title, defaultParams: c.defaultParams },
      });
  }
  console.log(`  ${cropsData.length} crop kinds seeded.`);

  // Demo seed
  console.log('Seeding demo data...');
  const demo = loadSeed<{
    demoUser: { email: string; name: string };
    garden: { slug: string; title: string; visibility: string; description: string };
    plan: { slug: string; title: string; widthM: number; heightM: number; gridStepM: number; snapToGrid: boolean; locationLabel: string; privacyLocation: string; lat: number; lon: number; timezone: string };
  }>('demo_seed.json');

  // Check if demo user exists
  const [existingUser] = await db.select().from(users).where(eq(users.email, demo.demoUser.email)).limit(1);
  let demoUserId: string;

  if (existingUser) {
    demoUserId = existingUser.id;
    console.log('  Demo user already exists.');
  } else {
    const passwordHash = await hashPassword('demo12345');
    const [user] = await db.insert(users).values({
      email: demo.demoUser.email,
      name: demo.demoUser.name,
      passwordHash,
    }).returning();
    demoUserId = user.id;
    await db.insert(userSettings).values({ userId: demoUserId });
    console.log('  Demo user created.');
  }

  // Check if demo garden exists
  const [existingGarden] = await db.select().from(gardens).where(eq(gardens.slug, demo.garden.slug)).limit(1);
  let gardenId: string;

  if (existingGarden) {
    gardenId = existingGarden.id;
    console.log('  Demo garden already exists.');
  } else {
    const [garden] = await db.insert(gardens).values({
      ownerId: demoUserId,
      slug: demo.garden.slug,
      title: demo.garden.title,
      description: demo.garden.description,
      visibility: demo.garden.visibility,
    }).returning();
    gardenId = garden.id;
    console.log('  Demo garden created.');
  }

  // Check if demo plan exists
  const [existingPlan] = await db.select().from(plans).where(eq(plans.slug, demo.plan.slug)).limit(1);

  if (!existingPlan) {
    const [plan] = await db.insert(plans).values({
      gardenId,
      slug: demo.plan.slug,
      title: demo.plan.title,
      widthM: demo.plan.widthM,
      heightM: demo.plan.heightM,
      gridStepM: demo.plan.gridStepM,
      snapToGrid: demo.plan.snapToGrid,
      locationLabel: demo.plan.locationLabel,
      privacyLocation: demo.plan.privacyLocation,
      lat: demo.plan.lat,
      lon: demo.plan.lon,
      timezone: demo.plan.timezone,
    }).returning();

    // Add some demo objects
    const stylePresets = loadSeed<Array<{ id: string; style: Record<string, unknown> }>>('style_presets.json');
    const bedStyle = stylePresets.find((s) => s.id === 'bed_default')?.style;
    const greenhouseStyle = stylePresets.find((s) => s.id === 'greenhouse_default')?.style;
    const compostStyle = stylePresets.find((s) => s.id === 'compost_default')?.style;
    const pathStyle = stylePresets.find((s) => s.id === 'path_default')?.style;

    const demoObjects = [
      { planId: plan.id, type: 'greenhouse', name: 'Теплица', xM: 1, yM: 1, wM: 8, hM: 4, styleJson: greenhouseStyle, sortOrder: 0 },
      { planId: plan.id, type: 'bed', name: 'Грядка 1', xM: 1.5, yM: 1.5, wM: 3, hM: 0.9, styleJson: bedStyle, sortOrder: 1 },
      { planId: plan.id, type: 'bed', name: 'Грядка 2', xM: 1.5, yM: 2.8, wM: 3, hM: 0.9, styleJson: bedStyle, sortOrder: 2 },
      { planId: plan.id, type: 'bed', name: 'Грядка 3', xM: 5, yM: 1.5, wM: 3, hM: 0.9, styleJson: bedStyle, sortOrder: 3 },
      { planId: plan.id, type: 'bed', name: 'Грядка 4', xM: 5, yM: 2.8, wM: 3, hM: 0.9, styleJson: bedStyle, sortOrder: 4 },
      { planId: plan.id, type: 'bed', name: 'Грядка 5', xM: 11, yM: 2, wM: 6, hM: 1.2, styleJson: bedStyle, sortOrder: 5 },
      { planId: plan.id, type: 'bed', name: 'Грядка 6', xM: 11, yM: 3.6, wM: 6, hM: 1.2, styleJson: bedStyle, sortOrder: 6 },
      { planId: plan.id, type: 'bed', name: 'Грядка 7', xM: 11, yM: 5.2, wM: 6, hM: 1.2, styleJson: bedStyle, sortOrder: 7 },
      { planId: plan.id, type: 'bed', name: 'Грядка 8', xM: 11, yM: 6.8, wM: 6, hM: 1.2, styleJson: bedStyle, sortOrder: 8 },
      { planId: plan.id, type: 'compost', name: 'Компост', xM: 20, yM: 11, wM: 2.5, hM: 2, styleJson: compostStyle, sortOrder: 9 },
      { planId: plan.id, type: 'path', name: 'Дорожка', xM: 0.5, yM: 6, wM: 9, hM: 0.6, styleJson: pathStyle, sortOrder: 10 },
    ];

    const inserted = await db.insert(planObjects).values(demoObjects as any).returning();

    // Create bed entries
    const bedObjs = inserted.filter((o) => o.type === 'bed');
    if (bedObjs.length > 0) {
      await db.insert(beds).values(
        bedObjs.map((o, idx) => ({ objectId: o.id, bedNumber: idx + 1 })),
      );
    }

    console.log(`  Demo plan created with ${inserted.length} objects.`);
  } else {
    console.log('  Demo plan already exists.');
  }

  console.log('Seed complete!');
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
