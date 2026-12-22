import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

// Needs a real MongoDB replica set (started in memory); skipped when the binary cannot be downloaded.
let rs = null;
try {
  const { MongoMemoryReplSet } = await import('mongodb-memory-server');
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
} catch (err) {
  console.warn(`integration tests skipped: ${err.message.split('\n')[0]}`);
}

test('auth: register, then log in by phone or email; anything else is refused', { skip: !rs }, async (t) => {
  process.env.MONGODB_URI = rs.getUri('vanrozgar_auth_test');
  const { app } = await import('../../src/app.js');
  const { connectDB, disconnectDB } = await import('../../src/core/db.js');
  await connectDB();
  t.after(async () => { await disconnectDB(); await rs.stop(); });
  const post = (path, body) => request(app).post(`/api/v1/auth/${path}`).send(body);
  const buyer = { role: 'buyer', name: 'Asha', phone: '+919876543210', password: '482913', email: 'asha@example.com' };

  assert.equal((await post('register', buyer)).status, 201);
  assert.equal((await post('register', { ...buyer, phone: '+919876543211' })).status, 409, 'same email twice');
  assert.equal((await post('register', { ...buyer, role: 'team', phone: '+919876543212', email: '' })).status, 422, 'nobody can register as admin');
  const seller = { role: 'cfrholder', name: 'Ravi', phone: '+919876543213', password: '135790', village: 'Ambai', taluka: 'Trimbakeshwar' };
  assert.equal((await post('register', seller)).status, 201);

  const plain = await post('register', { role: 'seller', name: 'Meena', phone: '+919876543214', password: '246802', email: 'meena@example.com' });
  assert.equal(plain.body.data?.user.role, 'seller', 'a seller needs no village');

  const long = { ...buyer, phone: '+919876543215', email: 'long@example.com', password: 'mangoTree42' };
  assert.equal((await post('register', long)).status, 201, 'a buyer may use a longer password');
  assert.equal((await post('login', { phone: long.email, password: long.password })).status, 200);
  assert.equal((await post('register', { ...long, role: 'seller', phone: '+919876543216', email: 'l2@example.com' })).status, 422);

  for (const phone of ['9876543210', '+919876543210', 'ASHA@example.com']) {
    assert.equal((await post('login', { phone, password: '482913' })).status, 200, phone);
  }
  for (const body of [{ phone: 'asha@example.com', password: '000000' }, { phone: 'nobody@example.com', password: '482913' }]) {
    const res = await post('login', body);
    assert.equal(res.status, 401);
    assert.equal(res.body.error.message, 'Incorrect credentials');
  }
});
