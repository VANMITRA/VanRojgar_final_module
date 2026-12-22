// Sets the login of the one admin (role `team`): ADMIN_EMAIL + SEED_TEAM_PASSWORD from .env. Safe to re-run.
import bcrypt from 'bcryptjs';
import { config } from '../src/core/config.js';
import { connectDB, disconnectDB } from '../src/core/db.js';
import { User } from '../src/models/User.js';

const email = process.env.ADMIN_EMAIL;
if (!email) throw new Error('Set ADMIN_EMAIL in server/.env');
await connectDB();
const passwordHash = await bcrypt.hash(config.SEED_TEAM_PASSWORD, config.BCRYPT_COST);
await User.findOneAndUpdate(
  { role: 'team' },
  { $set: { email, passwordHash, status: 'active' }, $setOnInsert: { name: 'VanRozgar Team', phone: '+919822099999' } },
  { upsert: true }
);
console.log(`Admin ready: ${email} (password = SEED_TEAM_PASSWORD)`);
await disconnectDB();
