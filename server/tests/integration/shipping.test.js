import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { cheapestRate } from '../../src/services/shipping.service.js';

test('cheapest courier wins, GST added, extra kilos counted', () => {
  const card = (rupees) => ({ slabs: [[500, rupees, rupees, rupees, rupees]], extraKg: [10, 10, 10, 10], gstPercent: 0 });
  const where = { from: '422001', to: '411001' };
  assert.deepEqual(cheapestRate({ grams: 400, ...where }, { speed_post: card(90), dtdc: card(70) }), { courier: 'dtdc', chargePaise: 7000 });
  assert.equal(cheapestRate({ grams: 1600, ...where }, { speed_post: card(90), dtdc: null }).chargePaise, 11000);
  assert.equal(cheapestRate({ grams: 400, ...where }).chargePaise, 8968); // Speed Post, within Maharashtra: 76 + 18%
  assert.equal(cheapestRate({ grams: 400, from: '422001', to: '403001' }).chargePaise, 9676); // Goa is not Maharashtra
});

let rs = null;
try {
  const { MongoMemoryReplSet } = await import('mongodb-memory-server');
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
} catch (err) {
  console.warn(`integration tests skipped: ${err.message.split('\n')[0]}`);
}

test('courier order: quoted before ordering, same charge on the order and in the amount to pay', { skip: !rs }, async (t) => {
  process.env.MONGODB_URI = rs.getUri('vanrozgar_shipping_test');
  const { app } = await import('../../src/app.js');
  const { config } = await import('../../src/core/config.js');
  const { connectDB, disconnectDB } = await import('../../src/core/db.js');
  const { User } = await import('../../src/models/User.js');
  const { Listing } = await import('../../src/models/Listing.js');
  const { Order } = await import('../../src/models/Order.js');
  await connectDB();
  t.after(async () => { await disconnectDB(); await rs.stop(); });

  const person = async (role, phone, pincode) => {
    const u = await User.create({ name: role, phone, role, pincode, passwordHash: 'x' });
    return { id: u._id, auth: { Authorization: `Bearer ${jwt.sign({ sub: String(u._id), role }, config.JWT_SECRET)}` } };
  };
  const seller = await person('cfrholder', '+919800000001', '422001');
  const buyer = await person('buyer', '+919800000002');
  const id = () => new mongoose.Types.ObjectId();
  const listing = await Listing.create({
    ownerType: 'cfrholder', ownerId: seller.id, gramSabhaId: id(), categoryId: id(), title: { mr: 'मध', en: 'Honey' },
    quantityAvailable: 10, unit: 'jar', weightGrams: 400, pricePerUnitPaise: 50000, village: 'Devgaon', taluka: 'Trimbakeshwar'
  });

  const quote = await request(app).post('/api/v1/shop/shipping-quote').send({ items: [{ listingId: String(listing._id), quantity: 1 }], pincode: '411001' });
  assert.equal(quote.status, 200, JSON.stringify(quote.body));
  assert.equal(quote.body.data[0].chargePaise, 8968);

  const base = { listingId: String(listing._id), quantity: 1, deliveryPref: 'courier' };
  assert.equal((await request(app).post('/api/v1/requests').set(buyer.auth).send(base)).status, 422, 'address is required');
  const asked = await request(app).post('/api/v1/requests').set(buyer.auth).send({ ...base, pincode: '411001', address: '12 Main Road, Pune' });
  assert.equal(asked.status, 201, JSON.stringify(asked.body));
  const approved = await request(app).patch(`/api/v1/requests/${asked.body.data._id}/status`).set(seller.auth).send({ action: 'approve' });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));

  const order = await Order.findOne({ buyerId: buyer.id });
  assert.equal(order.shipping.chargePaise, 8968);
  assert.equal(order.shipping.courier, 'speed_post');
  assert.equal(order.deliveryId, undefined, 'no local delivery job for a courier parcel');
  const url = `/api/v1/orders/${order._id}`;
  const wrong = await request(app).post(`${url}/dispatch`).set(seller.auth).send({ courier: 'dtdc', trackingNumber: 'D12345678' });
  assert.equal(wrong.status, 409);
});
