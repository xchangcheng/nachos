import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/server.js';

let server, base, cookie;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

after(() => server.close());

// Small fetch wrapper that carries the session cookie between calls.
async function call(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(base + path, { ...opts, headers });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

test('lists products', async () => {
  const { status, body } = await call('/api/products');
  assert.equal(status, 200);
  assert.ok(body.products.length > 0);
});

test('filters products by search query', async () => {
  const { body } = await call('/api/products?q=keyboard');
  assert.ok(body.products.every((p) => /keyboard/i.test(p.name + p.description)));
});

test('cart add / update / total flow', async () => {
  let res = await call('/api/cart', { method: 'POST', body: JSON.stringify({ productId: 'p1', qty: 2 }) });
  assert.equal(res.status, 200);
  assert.equal(res.body.count, 2);

  res = await call('/api/cart/p1', { method: 'PUT', body: JSON.stringify({ qty: 3 }) });
  assert.equal(res.body.count, 3);
  assert.equal(res.body.subtotal, +(79.99 * 3).toFixed(2));

  res = await call('/api/cart/p1', { method: 'DELETE' });
  assert.equal(res.body.count, 0);
});

test('rejects adding more than stock', async () => {
  const { status, body } = await call('/api/cart', {
    method: 'POST',
    body: JSON.stringify({ productId: 'p3', qty: 999 }),
  });
  assert.equal(status, 400);
  assert.match(body.error, /stock/);
});

test('checkout requires auth', async () => {
  const { status } = await call('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({ shipping: { name: 'A', address: 'B' } }),
  });
  assert.equal(status, 401);
});

test('register, add to cart, and checkout', async () => {
  const email = `user${Date.now()}@example.com`;
  let res = await call('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name: 'Test User', email, password: 'secret123' }),
  });
  assert.equal(res.status, 201);

  await call('/api/cart', { method: 'POST', body: JSON.stringify({ productId: 'p4', qty: 1 }) });

  res = await call('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({ shipping: { name: 'Test User', address: '1 Test Rd' } }),
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.order.status, 'confirmed');

  res = await call('/api/orders');
  assert.equal(res.status, 200);
  assert.equal(res.body.orders.length, 1);
});

test('rejects duplicate email registration', async () => {
  const email = `dupe${Date.now()}@example.com`;
  const payload = { name: 'Dupe', email, password: 'secret123' };
  await call('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  const { status } = await call('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  assert.equal(status, 409);
});
