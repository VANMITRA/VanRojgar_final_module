import dns from 'node:dns';
import mongoose from 'mongoose';
import { config } from './config.js';
import { logger } from './logger.js';

let cached = globalThis.__mongoose;

if (!cached) {
  cached = globalThis.__mongoose = { conn: null, promise: null };
}

/* Some networks' DNS refuses the SRV lookup a mongodb+srv:// address needs
   (querySrv ECONNREFUSED). Check first, and only then use public DNS servers. */
async function fixSrvDns(uri) {
  const host = /^mongodb\+srv:\/\/(?:[^@/]*@)?([^/?]+)/.exec(uri || '')?.[1];
  if (!host) return;
  try {
    await dns.promises.resolveSrv(`_mongodb._tcp.${host}`);
  } catch {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    logger.warn('The DNS server of this network did not answer the database lookup; using public DNS instead.');
  }
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    };

    await fixSrvDns(config.MONGODB_URI);
    cached.promise = mongoose.connect(config.MONGODB_URI, opts).then((m) => {
      logger.info(' Connected to MongoDB Atlas / Local MongoDB instance');
      return m;
    }).catch((err) => {
      logger.error({ err }, ' MongoDB connection failed');
      cached.promise = null;
      throw err;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export async function disconnectDB() {
  if (cached.conn) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
    logger.info(' Disconnected from MongoDB');
  }
}
