// Read-only views over `users`, one per role, so each shows as its own collection in Atlas. Safe to re-run.
// The API still reads/writes `users`; views hide the password hash.
import { connectDB, disconnectDB } from '../src/core/db.js';
import mongoose from 'mongoose';

const VIEWS = {
  buyers: ['buyer'],
  sellers: ['seller', 'cfrholder'], // Gram Sabha accounts are not used for now; add 'gramsabha' here if that changes
  admins: ['team'],
};
await connectDB();
const db = mongoose.connection.db;
for (const old of ['cfr_holders', 'gram_sabhas']) if ((await db.listCollections({ name: old }).toArray()).length) await db.dropCollection(old);
for (const [name, roles] of Object.entries(VIEWS)) {
  if ((await db.listCollections({ name }).toArray()).length) await db.dropCollection(name);
  await db.createCollection(name, { viewOn: 'users', pipeline: [{ $match: { role: { $in: roles } } }, { $project: { passwordHash: 0 } }] });
  console.log(name.padEnd(12), await db.collection(name).countDocuments());
}
await disconnectDB();
