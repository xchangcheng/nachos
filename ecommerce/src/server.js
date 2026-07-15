import express from 'express';
import session from 'express-session';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { store } from './store.js';
import { hashPassword, verifyPassword } from './auth.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'basic-ecommerce-dev-secret',
    resave: false,
    saveUninitialized: true,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 },
  })
);

// Ensure every session has a cart: { [productId]: qty }
app.use((req, _res, next) => {
  if (!req.session.cart) req.session.cart = {};
  next();
});

// ---------- helpers ----------
function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email };
}

function buildCart(cart) {
  const items = [];
  let subtotal = 0;
  for (const [id, qty] of Object.entries(cart)) {
    const product = store.getProduct(id);
    if (!product) continue;
    const lineTotal = +(product.price * qty).toFixed(2);
    subtotal += lineTotal;
    items.push({
      id,
      name: product.name,
      price: product.price,
      image: product.image,
      qty,
      lineTotal,
      stock: product.stock,
    });
  }
  subtotal = +subtotal.toFixed(2);
  const count = items.reduce((n, i) => n + i.qty, 0);
  return { items, subtotal, count };
}

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }
  next();
}

// ---------- product API ----------
app.get('/api/products', (req, res) => {
  const { category, q } = req.query;
  let list = store.listProducts();
  if (category) list = list.filter((p) => p.category === category);
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle)
    );
  }
  res.json({ products: list });
});

app.get('/api/products/:id', (req, res) => {
  const product = store.getProduct(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json({ product });
});

// ---------- auth API ----------
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  if (store.findUserByEmail(email)) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }
  const user = store.createUser({
    id: randomUUID(),
    name: String(name).trim(),
    email: String(email).trim(),
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  });
  req.session.userId = user.id;
  res.status(201).json({ user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = email && store.findUserByEmail(email);
  if (!user || !verifyPassword(password || '', user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  req.session.userId = user.id;
  res.json({ user: publicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.userId = null;
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = req.session.userId ? store.getUser(req.session.userId) : null;
  res.json({ user: publicUser(user) });
});

// ---------- cart API ----------
app.get('/api/cart', (req, res) => {
  res.json(buildCart(req.session.cart));
});

app.post('/api/cart', (req, res) => {
  const { productId, qty = 1 } = req.body || {};
  const product = store.getProduct(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const quantity = Math.max(1, parseInt(qty, 10) || 1);
  const current = req.session.cart[productId] || 0;
  const desired = current + quantity;
  if (desired > product.stock) {
    return res.status(400).json({ error: `Only ${product.stock} in stock.` });
  }
  req.session.cart[productId] = desired;
  res.json(buildCart(req.session.cart));
});

app.put('/api/cart/:productId', (req, res) => {
  const { productId } = req.params;
  const { qty } = req.body || {};
  const product = store.getProduct(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  const quantity = parseInt(qty, 10);
  if (Number.isNaN(quantity) || quantity < 0) {
    return res.status(400).json({ error: 'Invalid quantity.' });
  }
  if (quantity > product.stock) {
    return res.status(400).json({ error: `Only ${product.stock} in stock.` });
  }
  if (quantity === 0) delete req.session.cart[productId];
  else req.session.cart[productId] = quantity;
  res.json(buildCart(req.session.cart));
});

app.delete('/api/cart/:productId', (req, res) => {
  delete req.session.cart[req.params.productId];
  res.json(buildCart(req.session.cart));
});

// ---------- checkout / orders ----------
app.post('/api/checkout', requireAuth, (req, res) => {
  const { shipping } = req.body || {};
  if (!shipping || !shipping.name || !shipping.address) {
    return res.status(400).json({ error: 'Shipping name and address are required.' });
  }
  const cart = buildCart(req.session.cart);
  if (cart.items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }
  // Validate stock before committing.
  for (const item of cart.items) {
    const product = store.getProduct(item.id);
    if (!product || item.qty > product.stock) {
      return res.status(400).json({ error: `Not enough stock for ${item.name}.` });
    }
  }
  // Commit: decrement stock and record order.
  for (const item of cart.items) store.decrementStock(item.id, item.qty);
  const order = store.createOrder({
    id: randomUUID(),
    userId: req.session.userId,
    items: cart.items.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty })),
    subtotal: cart.subtotal,
    shipping: { name: shipping.name, address: shipping.address },
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  });
  req.session.cart = {};
  res.status(201).json({ order });
});

app.get('/api/orders', requireAuth, (req, res) => {
  res.json({ orders: store.listOrdersForUser(req.session.userId) });
});

// ---------- static frontend ----------
app.use(express.static(join(__dirname, '..', 'public')));

// Only start the server when run directly (keeps it importable for tests).
const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  app.listen(PORT, () => {
    console.log(`🛒 Basic ecommerce site running at http://localhost:${PORT}`);
  });
}

export { app, buildCart };
