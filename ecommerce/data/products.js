// Seed catalog. Images are inline SVG data URIs so the site is fully
// self-contained and needs no external network access.
function svg(bg, emoji) {
  const raw = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">` +
    `<rect width="400" height="300" fill="${bg}"/>` +
    `<text x="50%" y="50%" font-size="120" text-anchor="middle" dominant-baseline="central">${emoji}</text>` +
    `</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(raw);
}

export const products = [
  {
    id: 'p1',
    name: 'Wireless Headphones',
    price: 79.99,
    category: 'Audio',
    stock: 25,
    description: 'Over-ear wireless headphones with 30-hour battery life and active noise cancellation.',
    image: svg('#4f46e5', '🎧'),
  },
  {
    id: 'p2',
    name: 'Mechanical Keyboard',
    price: 119.0,
    category: 'Accessories',
    stock: 14,
    description: 'Hot-swappable mechanical keyboard with tactile switches and RGB backlighting.',
    image: svg('#0891b2', '⌨️'),
  },
  {
    id: 'p3',
    name: 'Smart Watch',
    price: 199.5,
    category: 'Wearables',
    stock: 8,
    description: 'Fitness-focused smart watch with heart-rate tracking, GPS, and a 7-day battery.',
    image: svg('#059669', '⌚'),
  },
  {
    id: 'p4',
    name: 'USB-C Charger',
    price: 24.99,
    category: 'Accessories',
    stock: 60,
    description: 'Compact 65W USB-C charger that fast-charges laptops, tablets, and phones.',
    image: svg('#d97706', '🔌'),
  },
  {
    id: 'p5',
    name: 'Bluetooth Speaker',
    price: 49.99,
    category: 'Audio',
    stock: 30,
    description: 'Portable waterproof speaker with deep bass and 12 hours of playtime.',
    image: svg('#dc2626', '🔊'),
  },
  {
    id: 'p6',
    name: 'Wireless Mouse',
    price: 34.5,
    category: 'Accessories',
    stock: 40,
    description: 'Ergonomic wireless mouse with silent clicks and adjustable DPI.',
    image: svg('#7c3aed', '🖱️'),
  },
  {
    id: 'p7',
    name: 'Laptop Stand',
    price: 39.0,
    category: 'Office',
    stock: 22,
    description: 'Adjustable aluminium laptop stand that improves posture and airflow.',
    image: svg('#2563eb', '💻'),
  },
  {
    id: 'p8',
    name: 'Webcam 1080p',
    price: 59.99,
    category: 'Office',
    stock: 0,
    description: 'Full-HD webcam with autofocus and a built-in noise-reducing microphone.',
    image: svg('#db2777', '📷'),
  },
];
