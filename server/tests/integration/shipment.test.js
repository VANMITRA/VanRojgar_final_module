import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

let rs = null;
try {
  const { MongoMemoryReplSet } = await import('mongodb-memory-server');
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
} catch (err) {
  console.warn(`integration tests skipped: ${err.message.split('\n')[0]}`);
}

test('shipment: seller dispatches, buyer tracks, strangers cannot', { skip: !rs }, async (t) => {
  process.env.MONGODB_URI = rs.getUri('vanrozgar_shipment_test');
  process.env.TRACK17_API_KEY = 'test-key';
  const { app } = await import('../../src/app.js');
  const { config } = await import('../../src/core/config.js');
  const { connectDB, disconnectDB } = await import('../../src/core/db.js');
  const { User } = await import('../../src/models/User.js');
  const { Order } = await import('../../src/models/Order.js');
  await connectDB();
  const realFetch = global.fetch;
  t.after(async () => { global.fetch = realFetch; await disconnectDB(); await rs.stop(); });

  // a stand-in for the tracking service
  global.fetch = async (url) => ({
    json: async () => ({ code: 0, data: { rejected: [], accepted: [String(url).endsWith('/register') ? {} : { track_info: {
      latest_status: { status: 'Delivered' },
      tracking: { providers: [{ events: [{ time_iso: '2026-12-23T10:00:00+05:30', description: 'Delivered', location: 'Nashik' }] }] }
    } }] } })
  });

  const person = async (role, phone) => {
    const u = await User.create({ name: role, phone, role, passwordHash: 'x' });
    return { id: u._id, auth: { Authorization: `Bearer ${jwt.sign({ sub: String(u._id), role }, config.JWT_SECRET)}` } };
  };
  const seller = await person('cfrholder', '+919800000001');
  const buyer = await person('buyer', '+919800000002');
  const stranger = await person('buyer', '+919800000003');
  const id = () => new mongoose.Types.ObjectId();
  const order = await Order.create({
    requestId: id(), buyerId: buyer.id, sellerId: seller.id, gramSabhaId: id(),
    line: { listingId: id(), title: { mr: 'बांबू', en: 'Bamboo' }, quantity: 1, unit: 'piece', pricePerUnitPaise: 100, totalPaise: 100 }
  });
  const url = `/api/v1/orders/${order._id}`;
  const body = { courier: 'speed_post', trackingNumber: 'ek123456789in' };

  assert.equal((await request(app).post(`${url}/dispatch`).set(buyer.auth).send(body)).status, 403);
  assert.equal((await request(app).get(`${url}/tracking`).set(buyer.auth)).status, 404);
  const sent = await request(app).post(`${url}/dispatch`).set(seller.auth).send(body);
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.equal(sent.body.data.shipment.trackingNumber, 'EK123456789IN');
  assert.equal((await request(app).post(`${url}/cancel`).set(buyer.auth).send({})).status, 409);

  const tracked = await request(app).get(`${url}/tracking`).set(buyer.auth);
  assert.equal(tracked.status, 200, JSON.stringify(tracked.body));
  assert.equal(tracked.body.data.status, 'Delivered');
  assert.equal(tracked.body.data.orderStatus, 'delivered');
  assert.equal(tracked.body.data.events[0].location, 'Nashik');
  // a populated buyer must not leak to someone else
  assert.equal((await request(app).get(`${url}/tracking`).set(stranger.auth)).status, 403);
});
