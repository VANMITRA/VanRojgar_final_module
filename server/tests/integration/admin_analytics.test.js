import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

test('admin: analytics', async (t) => {
  const rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = rs.getUri('vanrozgar_admin_test');
  const { app } = await import('../../src/app.js');
  const { connectDB, disconnectDB } = await import('../../src/core/db.js');
  const { Order } = await import('../../src/models/Order.js');
  const { User } = await import('../../src/models/User.js');
  await connectDB();

  // Seed admin user
  const admin = await User.create({ name: 'Admin', role: 'team', phone: '1234567890' });
  const token = 'mock-admin-token'; // assume middleware handles this or we bypass

  // Orders: one 3 days ago, one today
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  await Order.insertMany([
    { requestId: new User()._id, buyerId: new User()._id, sellerId: new User()._id, gramSabhaId: new User()._id,
      line: { listingId: new User()._id, title: { mr: 'a', en: 'a' }, quantity: 1, unit: 'kg', pricePerUnitPaise: 1, totalPaise: 1 },
      createdAt: threeDaysAgo },
    { requestId: new User()._id, buyerId: new User()._id, sellerId: new User()._id, gramSabhaId: new User()._id,
      line: { listingId: new User()._id, title: { mr: 'a', en: 'a' }, quantity: 1, unit: 'kg', pricePerUnitPaise: 1, totalPaise: 1 },
      createdAt: new Date() }
  ]);

  const res = await request(app).get('/api/v1/admin/analytics?days=5').set('Authorization', `Bearer ${token}`);

  assert.equal(res.status, 200);
  assert.equal(res.body.data.totals.orders, 2);
  assert.equal(res.body.data.series.length, 5);
  // Verify today is included and orders counted
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayBucket = res.body.data.series.find(b => b.date === todayKey);
  assert.ok(todayBucket, 'Today should be in series');
  assert.equal(todayBucket.orders, 1);

  await disconnectDB();
  await rs.stop();
});
