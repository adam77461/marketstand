/* ============================================================
   MARKETSTAND — storefront logic
   ------------------------------------------------------------
   DATA CONTRACT (what your Python script should write to
   products.json):

   [
     {
       "id": "sku-001",            // string, required, unique
       "title": "Product name",    // string, required
       "price": 29.99,             // number, required (USD)
       "original_price": 39.99,    // number, optional (shows strikethrough)
       "image": "https://...",     // string URL, optional
       "rating": 4.5,              // number 0-5, optional
       "rating_count": 1280,       // integer, optional
       "category": "Electronics",  // string, optional (powers nav pills + filter)
       "badge": "Best Seller",     // string, optional ("New", "Deal", etc.)
       "prime": true,              // boolean, optional (shows fast-shipping tag)
       "stock": 14,                // integer, optional (0 = out of stock)
       "description": "Long form description text.", // string, optional
       "created_at": "2026-06-01"  // ISO date string, optional (powers "Newest")
     },
     ...
   ]

   Only "id", "title", and "price" are required. Everything else
   is optional and the UI degrades gracefully when missing.
   ============================================================ */

const DATA_URL = '/static/products.json';
let PRODUCTS = [];
let CART = {};   // id -> quantity

const grid = document.getElementById('productGrid');
const emptyState = document.getElementById('emptyState');
const resultsHeading = document.getElementById('resultsHeading');
const subnav = document.getElementById('subnav');
const deptFilter = document.getElementById('deptFilter');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');

let activeCategory = '';
let activeQuery = '';

init();

async function init() {
  await loadProducts();
  buildCategoryNav();
  render();
  bindEvents();
}

async function loadProducts() {
  try {
    const res = await fetch(DATA_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error('no products.json');
    PRODUCTS = await res.json();
  } catch (e) {
    // Fallback when opened as file:// (fetch to local JSON is blocked by
    // some browsers). Leave PRODUCTS empty — empty state will show.
    PRODUCTS = window.__FALLBACK_PRODUCTS__ || [];
  }
}

function buildCategoryNav() {
  const cats = Array.from(new Set(PRODUCTS.map(p => p.category).filter(Boolean))).sort();

  subnav.querySelectorAll('.subnav-cat').forEach(el => el.remove());
  cats.forEach(cat => {
    const el = document.createElement('span');
    el.className = 'subnav-item subnav-cat';
    el.textContent = cat;
    el.dataset.cat = cat;
    el.addEventListener('click', () => {
      activeCategory = activeCategory === cat ? '' : cat;
      updateActiveCatUI();
      render();
    });
    subnav.appendChild(el);
  });

  deptFilter.innerHTML = '<option value="">All</option>' +
    cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
}

function updateActiveCatUI() {
  document.querySelectorAll('.subnav-cat').forEach(el => {
    el.classList.toggle('active', el.dataset.cat === activeCategory);
  });
  document.querySelector('.subnav-all').classList.toggle('active', !activeCategory);
  deptFilter.value = activeCategory;
}

function bindEvents() {
  document.querySelector('.subnav-all').addEventListener('click', () => {
    activeCategory = '';
    updateActiveCatUI();
    render();
  });

  deptFilter.addEventListener('change', () => {
    activeCategory = deptFilter.value;
    updateActiveCatUI();
    render();
  });

  searchInput.addEventListener('input', () => {
    activeQuery = searchInput.value.trim().toLowerCase();
    render();
  });

  sortSelect.addEventListener('change', render);

  document.getElementById('cartBtn').addEventListener('click', openCart);
  document.getElementById('cartClose').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);

  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'modalOverlay') closeModal();
  });
}

function getFiltered() {
  let list = PRODUCTS.slice();

  if (activeCategory) {
    list = list.filter(p => p.category === activeCategory);
  }
  if (activeQuery) {
    list = list.filter(p =>
      (p.title || '').toLowerCase().includes(activeQuery) ||
      (p.category || '').toLowerCase().includes(activeQuery)
    );
  }

  const sortBy = sortSelect.value;
  if (sortBy === 'price-asc') list.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
  else if (sortBy === 'price-desc') list.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  else if (sortBy === 'rating-desc') list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  else if (sortBy === 'newest') list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

  return list;
}

function render() {
  const list = getFiltered();

  resultsHeading.textContent = activeQuery
    ? `Results for "${searchInput.value.trim()}" (${list.length})`
    : activeCategory
      ? `${activeCategory} (${list.length})`
      : `All products (${list.length})`;

  grid.innerHTML = '';

  if (list.length === 0) {
    emptyState.classList.add('show');
    grid.style.display = 'none';
  } else {
    emptyState.classList.remove('show');
    grid.style.display = 'grid';
    list.forEach(p => grid.appendChild(buildCard(p)));
  }
}

function buildCard(p) {
  const card = document.createElement('div');
  card.className = 'card';
  card.addEventListener('click', (e) => {
    if (e.target.closest('.add-btn')) return;
    openModal(p);
  });

  const stock = p.stock === undefined ? null : p.stock;
  const stockHtml = stock === null ? '' :
    stock === 0 ? `<div class="card-stock out">Currently unavailable</div>` :
    stock <= 5 ? `<div class="card-stock low">Only ${stock} left in stock</div>` :
    `<div class="card-stock in">In stock</div>`;

  card.innerHTML = `
    ${p.badge ? `<div class="card-badge">${escapeHtml(p.badge)}</div>` : ''}
    <div class="card-img-wrap">
      ${p.image
        ? `<img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.title)}" loading="lazy" onerror="this.parentElement.innerHTML='${fallbackImgHtml()}'">`
        : fallbackImgHtml()}
    </div>
    <div class="card-title">${escapeHtml(p.title || 'Untitled product')}</div>
    ${renderRating(p)}
    <div class="card-price-row">
      <span class="card-price"><span class="card-price-symbol">$</span>${formatPrice(p.price)}</span>
      ${p.original_price ? `<span class="card-price-strike">$${formatPrice(p.original_price)}</span>` : ''}
    </div>
    ${p.prime ? `<div class="card-prime"><i class="ti ti-bolt" aria-hidden="true"></i> Fast delivery</div>` : ''}
    ${stockHtml}
    <button class="add-btn" ${stock === 0 ? 'disabled' : ''}>${stock === 0 ? 'Out of stock' : 'Add to cart'}</button>
  `;

  const btn = card.querySelector('.add-btn');
  if (stock !== 0) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(p.id);
      btn.textContent = 'Added ✓';
      setTimeout(() => { btn.textContent = 'Add to cart'; }, 1200);
    });
  }

  return card;
}

function renderRating(p) {
  if (p.rating === undefined || p.rating === null) return '';
  const full = Math.round(p.rating);
  const stars = '★★★★★'.slice(0, full) + '☆☆☆☆☆'.slice(0, 5 - full);
  return `
    <div class="card-rating">
      <span class="stars">${stars}</span>
      ${p.rating_count !== undefined ? `<span class="rating-count">${formatCount(p.rating_count)}</span>` : ''}
    </div>
  `;
}

function fallbackImgHtml() {
  return `<div class="card-img-fallback"><i class="ti ti-photo" aria-hidden="true"></i><span>No image</span></div>`;
}

function formatPrice(n) {
  if (n === undefined || n === null || isNaN(n)) return '0.00';
  return Number(n).toFixed(2);
}

function formatCount(n) {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(n);
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function escapeAttr(str) { return escapeHtml(str); }

/* ── Cart ── */
function addToCart(id) {
  CART[id] = (CART[id] || 0) + 1;
  renderCart();
}

function changeQty(id, delta) {
  if (!CART[id]) return;
  CART[id] += delta;
  if (CART[id] <= 0) delete CART[id];
  renderCart();
}

function removeFromCart(id) {
  delete CART[id];
  renderCart();
}

function renderCart() {
  const itemsEl = document.getElementById('cartItems');
  const countEl = document.getElementById('cartCount');
  const subtotalEl = document.getElementById('cartSubtotal');

  const ids = Object.keys(CART);
  const totalQty = ids.reduce((sum, id) => sum + CART[id], 0);
  countEl.textContent = totalQty;

  if (ids.length === 0) {
    itemsEl.innerHTML = '<p class="cart-empty-msg">Your cart is empty.</p>';
    subtotalEl.textContent = '$0.00';
    return;
  }

  let subtotal = 0;
  itemsEl.innerHTML = ids.map(id => {
    const p = PRODUCTS.find(x => x.id === id);
    if (!p) return '';
    const qty = CART[id];
    subtotal += (p.price || 0) * qty;
    return `
      <div class="cart-item">
        <div class="cart-item-img">
          ${p.image ? `<img src="${escapeAttr(p.image)}" alt="">` : `<i class="ti ti-photo" style="font-size:22px;color:#C7C7C7;"></i>`}
        </div>
        <div class="cart-item-info">
          <div class="cart-item-title">${escapeHtml(p.title)}</div>
          <div class="cart-item-price">$${formatPrice(p.price)}</div>
          <div class="cart-item-qty">
            <button onclick="changeQty('${id}', -1)" aria-label="Decrease quantity">−</button>
            <span>${qty}</span>
            <button onclick="changeQty('${id}', 1)" aria-label="Increase quantity">+</button>
            <span class="cart-item-remove" onclick="removeFromCart('${id}')">Remove</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
}

function openCart() {
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('cartOverlay').classList.add('show');
}
function closeCart() {
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('show');
}

/* ── Product modal ── */
function openModal(p) {
  const modal = document.getElementById('productModal');
  const stock = p.stock === undefined ? null : p.stock;
  const stockHtml = stock === null ? '' :
    stock === 0 ? `<div class="card-stock out">Currently unavailable</div>` :
    stock <= 5 ? `<div class="card-stock low">Only ${stock} left in stock</div>` :
    `<div class="card-stock in">In stock</div>`;

  modal.innerHTML = `
    <button class="modal-close" onclick="closeModal()" aria-label="Close">
      <i class="ti ti-x" aria-hidden="true"></i>
    </button>
    <div class="modal-body">
      <div class="modal-img">
        ${p.image
          ? `<img src="${escapeAttr(p.image)}" alt="${escapeAttr(p.title)}" onerror="this.parentElement.innerHTML='${fallbackImgHtml()}'">`
          : fallbackImgHtml()}
      </div>
      <div class="modal-info">
        ${p.badge ? `<div class="card-badge" style="position:static;display:inline-block;margin-bottom:8px;">${escapeHtml(p.badge)}</div>` : ''}
        <h2>${escapeHtml(p.title || 'Untitled product')}</h2>
        ${renderRating(p)}
        <hr class="modal-divider">
        <div class="card-price-row">
          <span class="card-price"><span class="card-price-symbol">$</span>${formatPrice(p.price)}</span>
          ${p.original_price ? `<span class="card-price-strike">$${formatPrice(p.original_price)}</span>` : ''}
        </div>
        ${p.prime ? `<div class="card-prime" style="margin-top:8px;"><i class="ti ti-bolt" aria-hidden="true"></i> Fast delivery</div>` : ''}
        <div style="margin-top:8px;">${stockHtml}</div>
        ${p.description ? `<p class="modal-desc">${escapeHtml(p.description)}</p>` : ''}
        <button class="add-btn modal-add" ${stock === 0 ? 'disabled' : ''} onclick="addToCart('${p.id}')">
          ${stock === 0 ? 'Out of stock' : 'Add to cart'}
        </button>
      </div>
    </div>
  `;
  document.getElementById('modalOverlay').classList.add('show');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('show');
}

// ══════════════════════════════════════════════
// AUTH STATE
// ══════════════════════════════════════════════
let authToken = localStorage.getItem('market_token') || '';
let authUser  = localStorage.getItem('market_user')  || '';

function Getuser(){
  let userELM = document.getElementById("user");
  userELM.innerHTML = authUser;
}

function authHeaders(){
  return authToken ? {'Content-Type':'application/json','Authorization':'Bearer '+authToken}
                   : {'Content-Type':'application/json'};
}

function showLoginTab(tab){
  document.getElementById('login-form').style.display    = tab==='login'    ? '' : 'none';
  document.getElementById('register-form').style.display = tab==='register' ? '' : 'none';
  document.getElementById('ltab-login').classList.toggle('active',    tab==='login');
  document.getElementById('ltab-register').classList.toggle('active', tab==='register');
  document.getElementById('login-err').textContent = '';
}


async function doLogin(){
  const btn = document.getElementById('login-btn');
  const u = document.getElementById('l-user').value.trim();
  const p = document.getElementById('l-pass').value;
  if(!u||!p){document.getElementById('login-err').textContent='Fill in all fields';return;}
  btn.disabled = true; btn.textContent = 'Signing in…';
  try{
    const r = await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u,password:p})});
    const d = await r.json();
    if(d.token){ onAuthSuccess(d.token, d.username); }
    else { document.getElementById('login-err').textContent = d.error||'Login failed'; }
  }catch(e){ document.getElementById('login-err').textContent = 'Network error'; }
  finally{ btn.disabled=false; btn.textContent='Sign in →'; }
  Getuser()
}

async function doRegister(){
  const btn = document.getElementById('register-btn');
  const u = document.getElementById('r-user').value.trim();
  const p = document.getElementById('r-pass').value;
  if(!u||!p){document.getElementById('login-err').textContent='Fill in all fields';return;}
  btn.disabled=true; btn.textContent='Creating…';
  try{
    const r = await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u,password:p})});
    const d = await r.json();
    if(d.token){ onAuthSuccess(d.token, d.username); }
    else { document.getElementById('login-err').textContent = d.error||'Registration failed'; }
  }catch(e){ document.getElementById('login-err').textContent = 'Network error'; }
  finally{ btn.disabled=false; btn.textContent='Create account →'; }
}

function onAuthSuccess(token, username){
  authToken = token; authUser = username;
  localStorage.setItem('market_token', token);
  localStorage.setItem('market_user', username);
  document.getElementById('login-view').classList.add('hidden');
  document.getElementById('user').textContent = username;
  poll();
}