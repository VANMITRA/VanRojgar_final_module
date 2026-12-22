// Reference data only: categories, restricted items, the 14 villages, one admin login. No demo users or listings.
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/core/db.js';
import { config } from '../src/core/config.js';
import { Category } from '../src/models/Category.js';
import { RestrictedItem } from '../src/models/RestrictedItem.js';
import { User } from '../src/models/User.js';
import { importRaah } from '../src/seed/raah.js';

const data = (f) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../src/seed/data', f), 'utf-8'));
await connectDB();
const cats = data('categories.json');
for (const c of cats) await Category.findOneAndUpdate({ slug: c.slug }, { $set: c }, { upsert: true });
const restricted = data('restricted.json');
for (const r of restricted) await RestrictedItem.findOneAndUpdate({ 'name.en': r.name.en }, { $set: r }, { upsert: true });
const raah = await importRaah({ apply: true, log: () => {} });
await User.findOneAndUpdate({ phone: '+919822099999' }, { $set: {
  name: 'VanRozgar Team', phone: '+919822099999', role: 'team', language: 'en', status: 'active',
  passwordHash: await bcrypt.hash(config.SEED_TEAM_PASSWORD, 10),
} }, { upsert: true });
console.log(`categories ${cats.length}, restricted ${restricted.length}, villages ${raah.villages}, admin +919822099999 (password = SEED_TEAM_PASSWORD in .env)`);
await disconnectDB();
