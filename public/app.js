const API = '/api';
let token = localStorage.getItem('token') || '';

const authStatus = document.getElementById('authStatus');
const productsEl = document.getElementById('products');
const cartData = document.getElementById('cartData');
const ordersData = document.getElementById('ordersData');

function setAuthStatus() {
  authStatus.textContent = token ? 'Logged in ✅' : 'Not logged in';
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

async function register() {
  try {
    const payload = {
      name: document.getElementById('name').value,
      email: document.getElementById('email').value,
      password: document.getElementById('password').value
    };
    const data = await request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
    token = data.token;
    localStorage.setItem('token', token);
    setAuthStatus();
    alert('Registered and logged in');
  } catch (e) {
    alert(e.message);
  }
}

async function login() {
  try {
    const payload = {
      email: document.getElementById('email').value,
      password: document.getElementById('password').value
    };
    const data = await request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    token = data.token;
    localStorage.setItem('token', token);
    setAuthStatus();
    alert('Logged in');
  } catch (e) {
    alert(e.message);
  }
}

async function loadProducts() {
  try {
    const search = document.getElementById('search').value;
    const category = document.getElementById('category').value;
    const sort = document.getElementById('sort').value;

    const q = new URLSearchParams({ search, category, sort });
    const data = await request(`/products?${q.toString()}`);

    productsEl.innerHTML = data.items.map(p => `
      <div class="product">
        <strong>${p.name}</strong> - ₹${p.price}
        <div><small>${p.category} | Rating ${p.rating}</small></div>
        <div class="row">
          <button onclick="addToCart('${p.id}')">Add to Cart</button>
          <button onclick="addToWishlist('${p.id}')">Wishlist</button>
        </div>
      </div>
    `).join('');
  } catch (e) {
    alert(e.message);
  }
}

async function addToCart(productId) {
  try {
    await request('/cart', { method: 'POST', body: JSON.stringify({ productId, qty: 1 }) });
    alert('Added to cart');
    refreshCart();
  } catch (e) {
    alert(e.message);
  }
}

async function addToWishlist(productId) {
  try {
    await request('/wishlist', { method: 'POST', body: JSON.stringify({ productId }) });
    alert('Added to wishlist');
  } catch (e) {
    alert(e.message);
  }
}

async function refreshCart() {
  try {
    const data = await request('/cart');
    cartData.textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    cartData.textContent = e.message;
  }
}

async function checkout() {
  try {
    const data = await request('/checkout', { method: 'POST' });
    alert(`Order placed: ${data.id}`);
    refreshCart();
    loadOrders();
  } catch (e) {
    alert(e.message);
  }
}

async function loadOrders() {
  try {
    const data = await request('/orders');
    ordersData.textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    ordersData.textContent = e.message;
  }
}

document.getElementById('registerBtn').onclick = register;
document.getElementById('loginBtn').onclick = login;
document.getElementById('loadProducts').onclick = loadProducts;
document.getElementById('refreshCart').onclick = refreshCart;
document.getElementById('checkoutBtn').onclick = checkout;
document.getElementById('loadOrders').onclick = loadOrders;

setAuthStatus();
loadProducts();
