// A tiny JSON-file-backed data store. Keeps the project dependency-free
// while still persisting users and orders across restarts.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { products } from '../data/products.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const DB_FILE = join(DATA_DIR, 'db.json');

let db = { users: [], orders: [] };

function load() {
  if (existsSync(DB_FILE)) {
    try {
      db = JSON.parse(readFileSync(DB_FILE, 'utf8'));
      db.users ||= [];
      db.orders ||= [];
    } catch {
      db = { users: [], orders: [] };
    }
  }
}

function persist() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

load();

// Products live in memory (seed data); stock is mutated on checkout.
const catalog = products.map((p) => ({ ...p }));

export const store = {
  // ----- products -----
  listProducts() {
    return catalog.map((p) => ({ ...p }));
  },
  getProduct(id) {
    const p = catalog.find((x) => x.id === id);
    return p ? { ...p } : null;
  },
  _rawProduct(id) {
    return catalog.find((x) => x.id === id);
  },

  // ----- users -----
  findUserByEmail(email) {
    return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  },
  getUser(id) {
    return db.users.find((u) => u.id === id);
  },
  createUser(user) {
    db.users.push(user);
    persist();
    return user;
  },

  // ----- orders -----
  createOrder(order) {
    db.orders.push(order);
    persist();
    return order;
  },
  listOrdersForUser(userId) {
    return db.orders.filter((o) => o.userId === userId);
  },

  // ----- stock -----
  decrementStock(id, qty) {
    const p = catalog.find((x) => x.id === id);
    if (p) p.stock = Math.max(0, p.stock - qty);
  },
};
