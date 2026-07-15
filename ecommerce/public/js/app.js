// ---------- tiny helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const money = (n) => '$' + Number(n).toFixed(2);

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function toast(msg, isErr = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast' + (isErr ? ' err' : '');
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), 2200);
}

// ---------- app state ----------
const state = { user: null, category: 'All', query: '' };

async function refreshUser() {
  const { user } = await api('/auth/me');
  state.user = user;
  renderUserArea();
}

async function refreshCartCount() {
  const cart = await api('/cart');
  $('#cartCount').textContent = cart.count;
}

function renderUserArea() {
  const area = $('#userArea');
  const ordersLink = $('#ordersLink');
  if (state.user) {
    area.innerHTML = `<span class="hi">Hi, ${escape(state.user.name)}</span>
      <button class="link" id="logoutBtn">Log out</button>`;
    ordersLink.hidden = false;
    $('#logoutBtn').onclick = async () => {
      await api('/auth/logout', { method: 'POST' });
      state.user = null;
      renderUserArea();
      navigate('catalog');
      toast('Logged out');
    };
  } else {
    area.innerHTML = `<button class="link" data-nav="auth" id="loginBtn">Log in</button>`;
    ordersLink.hidden = true;
    $('#loginBtn').onclick = () => navigate('auth');
  }
}

function escape(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}

// ---------- router ----------
function navigate(view, arg) {
  const routes = {
    catalog: renderCatalog,
    cart: renderCart,
    auth: renderAuth,
    checkout: renderCheckout,
    orders: renderOrders,
    product: renderProduct,
  };
  (routes[view] || renderCatalog)(arg);
  window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-nav]');
  if (nav) navigate(nav.dataset.nav);
});

$('#search').addEventListener('input', (e) => {
  state.query = e.target.value.trim();
  if (currentView === 'catalog') renderCatalog();
});

let currentView = 'catalog';

// ---------- catalog ----------
async function renderCatalog() {
  currentView = 'catalog';
  const params = new URLSearchParams();
  if (state.category !== 'All') params.set('category', state.category);
  if (state.query) params.set('q', state.query);
  const { products } = await api('/products?' + params.toString());
  const cats = ['All', ...new Set((await api('/products')).products.map((p) => p.category))];

  app.innerHTML = `
    <h1>Shop</h1>
    <div class="filters">
      ${cats.map((c) => `<button class="chip ${c === state.category ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('')}
    </div>
    <div class="grid">
      ${products.map(productCard).join('') || '<p class="empty">No products match your search.</p>'}
    </div>`;

  app.querySelectorAll('[data-cat]').forEach((chip) => {
    chip.onclick = () => { state.category = chip.dataset.cat; renderCatalog(); };
  });
  app.querySelectorAll('[data-add]').forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); addToCart(b.dataset.add); };
  });
  app.querySelectorAll('[data-view]').forEach((c) => {
    c.onclick = () => navigate('product', c.dataset.view);
  });
}

function productCard(p) {
  const out = p.stock <= 0;
  return `
    <div class="card">
      <img src="${p.image}" alt="${escape(p.name)}" data-view="${p.id}" style="cursor:pointer" />
      <div class="card-body">
        <span class="cat">${escape(p.category)}</span>
        <span class="name" data-view="${p.id}" style="cursor:pointer">${escape(p.name)}</span>
        <span class="desc">${escape(p.description)}</span>
        <div class="row">
          <span class="price">${money(p.price)}</span>
          ${out ? '<span class="out">Out of stock</span>'
                : `<button class="buy" data-add="${p.id}">Add to cart</button>`}
        </div>
      </div>
    </div>`;
}

// ---------- product detail ----------
async function renderProduct(id) {
  currentView = 'product';
  const { product: p } = await api('/products/' + id);
  const out = p.stock <= 0;
  app.innerHTML = `
    <button class="link" data-nav="catalog">← Back to shop</button>
    <div class="grid" style="grid-template-columns: 1fr 1fr; align-items:start; margin-top:1rem">
      <img src="${p.image}" alt="${escape(p.name)}" style="width:100%;border-radius:12px" />
      <div>
        <span class="cat">${escape(p.category)}</span>
        <h1>${escape(p.name)}</h1>
        <p class="price" style="font-size:1.5rem">${money(p.price)}</p>
        <p>${escape(p.description)}</p>
        <p class="${out ? 'out' : ''}">${out ? 'Out of stock' : p.stock + ' in stock'}</p>
        <button class="btn" id="addDetail" ${out ? 'disabled' : ''}>Add to cart</button>
      </div>
    </div>`;
  if (!out) $('#addDetail').onclick = () => addToCart(id);
}

async function addToCart(productId) {
  try {
    const cart = await api('/cart', { method: 'POST', body: JSON.stringify({ productId, qty: 1 }) });
    $('#cartCount').textContent = cart.count;
    toast('Added to cart');
  } catch (err) {
    toast(err.message, true);
  }
}

// ---------- cart ----------
async function renderCart() {
  currentView = 'cart';
  const cart = await api('/cart');
  $('#cartCount').textContent = cart.count;
  if (cart.items.length === 0) {
    app.innerHTML = `<h1>Your Cart</h1><p class="empty">Your cart is empty. <button class="link" data-nav="catalog">Start shopping →</button></p>`;
    return;
  }
  app.innerHTML = `
    <h1>Your Cart</h1>
    <div id="cartItems">${cart.items.map(cartRow).join('')}</div>
    <div class="summary">
      <div class="line"><span>Subtotal</span><span id="subtotal">${money(cart.subtotal)}</span></div>
      <div class="line total"><span>Total</span><span id="total">${money(cart.subtotal)}</span></div>
      <button class="btn" id="checkoutBtn" style="margin-top:1rem">Proceed to checkout</button>
    </div>`;

  bindCartRows();
  $('#checkoutBtn').onclick = () => navigate('checkout');
}

function cartRow(i) {
  return `
    <div class="cart-item" data-id="${i.id}">
      <img src="${i.image}" alt="${escape(i.name)}" />
      <div>
        <div class="name">${escape(i.name)}</div>
        <div class="desc">${money(i.price)} each</div>
      </div>
      <div class="qty">
        <button data-dec="${i.id}">−</button>
        <input type="number" min="0" value="${i.qty}" data-qty="${i.id}" />
        <button data-inc="${i.id}">+</button>
      </div>
      <div style="text-align:right">
        <div class="price">${money(i.lineTotal)}</div>
        <button class="remove" data-remove="${i.id}">Remove</button>
      </div>
    </div>`;
}

function bindCartRows() {
  const setQty = async (id, qty) => {
    try {
      await api('/cart/' + id, { method: 'PUT', body: JSON.stringify({ qty }) });
      renderCart();
    } catch (err) { toast(err.message, true); renderCart(); }
  };
  app.querySelectorAll('[data-inc]').forEach((b) => {
    const id = b.dataset.inc;
    const cur = +app.querySelector(`[data-qty="${id}"]`).value;
    b.onclick = () => setQty(id, cur + 1);
  });
  app.querySelectorAll('[data-dec]').forEach((b) => {
    const id = b.dataset.dec;
    const cur = +app.querySelector(`[data-qty="${id}"]`).value;
    b.onclick = () => setQty(id, cur - 1);
  });
  app.querySelectorAll('[data-qty]').forEach((inp) => {
    inp.onchange = () => setQty(inp.dataset.qty, Math.max(0, +inp.value));
  });
  app.querySelectorAll('[data-remove]').forEach((b) => {
    b.onclick = async () => {
      await api('/cart/' + b.dataset.remove, { method: 'DELETE' });
      renderCart();
    };
  });
}

// ---------- auth ----------
function renderAuth(mode = 'login') {
  currentView = 'auth';
  const isLogin = mode !== 'register';
  app.innerHTML = `
    <div class="panel">
      <h1>${isLogin ? 'Log in' : 'Create account'}</h1>
      <div class="error" id="authErr" hidden></div>
      <form id="authForm">
        ${isLogin ? '' : `<div class="field"><label>Name</label><input name="name" required /></div>`}
        <div class="field"><label>Email</label><input name="email" type="email" required /></div>
        <div class="field"><label>Password</label><input name="password" type="password" required minlength="6" /></div>
        <button class="btn" type="submit">${isLogin ? 'Log in' : 'Sign up'}</button>
      </form>
      <div class="switch">
        ${isLogin
          ? `New here? <button id="toRegister">Create an account</button>`
          : `Already have an account? <button id="toLogin">Log in</button>`}
      </div>
    </div>`;

  if (isLogin) $('#toRegister').onclick = () => renderAuth('register');
  else $('#toLogin').onclick = () => renderAuth('login');

  $('#authForm').onsubmit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      const { user } = await api(isLogin ? '/auth/login' : '/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      state.user = user;
      renderUserArea();
      toast('Welcome, ' + user.name);
      navigate('catalog');
    } catch (err) {
      const box = $('#authErr');
      box.textContent = err.message;
      box.hidden = false;
    }
  };
}

// ---------- checkout ----------
async function renderCheckout() {
  currentView = 'checkout';
  if (!state.user) {
    toast('Please log in to check out', true);
    return renderAuth('login');
  }
  const cart = await api('/cart');
  if (cart.items.length === 0) {
    app.innerHTML = `<h1>Checkout</h1><p class="empty">Your cart is empty.</p>`;
    return;
  }
  app.innerHTML = `
    <h1>Checkout</h1>
    <div class="grid" style="grid-template-columns: 1fr 1fr; align-items:start">
      <div class="panel" style="margin:0">
        <h2>Shipping details</h2>
        <div class="error" id="coErr" hidden></div>
        <form id="coForm">
          <div class="field"><label>Full name</label><input name="name" value="${escape(state.user.name)}" required /></div>
          <div class="field"><label>Address</label><input name="address" placeholder="123 Main St, City" required /></div>
          <button class="btn" type="submit">Place order</button>
        </form>
      </div>
      <div class="summary" style="margin:0">
        <h2>Order summary</h2>
        ${cart.items.map((i) => `<div class="line"><span>${escape(i.name)} × ${i.qty}</span><span>${money(i.lineTotal)}</span></div>`).join('')}
        <div class="line total" style="margin-top:0.75rem"><span>Total</span><span>${money(cart.subtotal)}</span></div>
      </div>
    </div>`;

  $('#coForm').onsubmit = async (e) => {
    e.preventDefault();
    const shipping = Object.fromEntries(new FormData(e.target).entries());
    try {
      const { order } = await api('/checkout', { method: 'POST', body: JSON.stringify({ shipping }) });
      $('#cartCount').textContent = '0';
      renderOrderConfirmation(order);
    } catch (err) {
      const box = $('#coErr');
      box.textContent = err.message;
      box.hidden = false;
    }
  };
}

function renderOrderConfirmation(order) {
  app.innerHTML = `
    <div class="panel">
      <h1>✅ Order confirmed</h1>
      <p>Thank you, ${escape(order.shipping.name)}! Your order <strong>#${order.id.slice(0, 8)}</strong> has been placed.</p>
      <div class="summary" style="margin-top:1rem">
        ${order.items.map((i) => `<div class="line"><span>${escape(i.name)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>`).join('')}
        <div class="line total"><span>Total</span><span>${money(order.subtotal)}</span></div>
      </div>
      <button class="btn" data-nav="orders" style="margin-top:1rem">View my orders</button>
      <button class="btn secondary" data-nav="catalog" style="margin-top:0.5rem">Continue shopping</button>
    </div>`;
}

// ---------- orders ----------
async function renderOrders() {
  currentView = 'orders';
  if (!state.user) return renderAuth('login');
  const { orders } = await api('/orders');
  if (orders.length === 0) {
    app.innerHTML = `<h1>My Orders</h1><p class="empty">You have no orders yet.</p>`;
    return;
  }
  app.innerHTML = `<h1>My Orders</h1>` + orders
    .slice()
    .reverse()
    .map((o) => `
      <div class="order">
        <div class="head">
          <span>Order #${o.id.slice(0, 8)} · ${new Date(o.createdAt).toLocaleString()}</span>
          <span class="tag">${o.status}</span>
        </div>
        ${o.items.map((i) => `<div class="line"><span>${escape(i.name)} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></div>`).join('')}
        <div class="line total"><span>Total</span><span>${money(o.subtotal)}</span></div>
      </div>`)
    .join('');
}

// ---------- boot ----------
(async function boot() {
  await refreshUser();
  await refreshCartCount();
  navigate('catalog');
})();
