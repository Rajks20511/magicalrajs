const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;

const users = [];
const products = [
  { id: 'p1', name: 'Smartphone X12', category: 'Electronics', price: 12999, rating: 4.3, stock: 30, description: '5G smartphone, 120Hz display' },
  { id: 'p2', name: 'Women Kurti Set', category: 'Fashion', price: 899, rating: 4.1, stock: 120, description: 'Rayon printed kurti with dupatta' },
  { id: 'p3', name: 'Bluetooth Earbuds', category: 'Electronics', price: 1499, rating: 4.0, stock: 75, description: 'ANC + 30h battery backup' },
  { id: 'p4', name: 'Kitchen Storage Jars', category: 'Home', price: 699, rating: 4.2, stock: 50, description: 'Set of 6 airtight containers' },
  { id: 'p5', name: 'Men Running Shoes', category: 'Fashion', price: 1999, rating: 4.4, stock: 40, description: 'Lightweight running shoes' }
];

const carts = new Map();
const wishlists = new Map();
const orders = new Map();

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function tokenForUser(user) {
  return Buffer.from(`${user.id}:${user.email}`).toString('base64');
}

function authUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [id] = decoded.split(':');
    return users.find(u => u.id === id) || null;
  } catch {
    return null;
  }
}

function cartTotal(cartItems) {
  return cartItems.reduce((sum, item) => {
    const product = products.find(p => p.id === item.productId);
    return product ? sum + product.price * item.qty : sum;
  }, 0);
}

function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(__dirname, 'public', safePath);

  if (!filePath.startsWith(path.join(__dirname, 'public'))) {
    sendJson(res, 403, { message: 'Forbidden' });
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      sendJson(res, 404, { message: 'Not found' });
      return;
    }

    const ext = path.extname(filePath);
    const contentType = {
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'application/javascript'
    }[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS' });
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/auth/register' && req.method === 'POST') {
      const body = await parseBody(req);
      const { name, email, password } = body;
      if (!name || !email || !password) return sendJson(res, 400, { message: 'name, email, password required' });
      if (users.some(u => u.email === email)) return sendJson(res, 409, { message: 'Email already exists' });

      const user = { id: `u${users.length + 1}`, name, email, password, role: 'customer' };
      users.push(user);
      carts.set(user.id, []);
      wishlists.set(user.id, []);
      orders.set(user.id, []);

      return sendJson(res, 201, { token: tokenForUser(user), user: { id: user.id, name, email, role: user.role } });
    }

    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const body = await parseBody(req);
      const { email, password } = body;
      const user = users.find(u => u.email === email && u.password === password);
      if (!user) return sendJson(res, 401, { message: 'Invalid credentials' });

      return sendJson(res, 200, { token: tokenForUser(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    }

    if (pathname === '/api/products' && req.method === 'GET') {
      const search = (url.searchParams.get('search') || '').toLowerCase();
      const category = (url.searchParams.get('category') || '').toLowerCase();
      const sort = url.searchParams.get('sort');

      let filtered = products.filter(p => {
        const matchSearch = !search || p.name.toLowerCase().includes(search);
        const matchCategory = !category || p.category.toLowerCase() === category;
        return matchSearch && matchCategory;
      });

      if (sort === 'price_asc') filtered = filtered.sort((a, b) => a.price - b.price);
      if (sort === 'price_desc') filtered = filtered.sort((a, b) => b.price - a.price);

      return sendJson(res, 200, { items: filtered, count: filtered.length });
    }

    if (pathname.startsWith('/api/products/') && req.method === 'GET') {
      const id = pathname.split('/').pop();
      const product = products.find(p => p.id === id);
      if (!product) return sendJson(res, 404, { message: 'Product not found' });
      return sendJson(res, 200, product);
    }

    if (pathname === '/api/admin/products' && req.method === 'POST') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const body = await parseBody(req);
      const { name, category, price, stock, description } = body;
      if (!name || !category || !price) return sendJson(res, 400, { message: 'name, category, price required' });

      const product = {
        id: `p${products.length + 1}`,
        name,
        category,
        price: Number(price),
        rating: 0,
        stock: Number(stock || 0),
        description: description || ''
      };
      products.push(product);
      return sendJson(res, 201, product);
    }

    if (pathname === '/api/cart' && req.method === 'GET') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const userCart = carts.get(user.id) || [];
      return sendJson(res, 200, { items: userCart, total: cartTotal(userCart) });
    }

    if (pathname === '/api/cart' && req.method === 'POST') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const body = await parseBody(req);
      const { productId, qty = 1 } = body;
      const product = products.find(p => p.id === productId);
      if (!product) return sendJson(res, 404, { message: 'Product not found' });

      const userCart = carts.get(user.id) || [];
      const existing = userCart.find(item => item.productId === productId);
      if (existing) existing.qty += Number(qty);
      else userCart.push({ productId, qty: Number(qty) });

      carts.set(user.id, userCart);
      return sendJson(res, 201, { items: userCart, total: cartTotal(userCart) });
    }

    if (pathname.startsWith('/api/cart/') && req.method === 'PATCH') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const productId = pathname.split('/').pop();
      const body = await parseBody(req);
      const qty = Number(body.qty);
      if (Number.isNaN(qty) || qty < 1) return sendJson(res, 400, { message: 'qty must be >= 1' });

      const userCart = carts.get(user.id) || [];
      const item = userCart.find(i => i.productId === productId);
      if (!item) return sendJson(res, 404, { message: 'Item not in cart' });
      item.qty = qty;

      return sendJson(res, 200, { items: userCart, total: cartTotal(userCart) });
    }

    if (pathname.startsWith('/api/cart/') && req.method === 'DELETE') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const productId = pathname.split('/').pop();
      const userCart = carts.get(user.id) || [];
      const updated = userCart.filter(i => i.productId !== productId);
      carts.set(user.id, updated);

      return sendJson(res, 200, { items: updated, total: cartTotal(updated) });
    }

    if (pathname === '/api/wishlist' && req.method === 'GET') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });
      return sendJson(res, 200, { items: wishlists.get(user.id) || [] });
    }

    if (pathname === '/api/wishlist' && req.method === 'POST') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const body = await parseBody(req);
      const { productId } = body;
      const product = products.find(p => p.id === productId);
      if (!product) return sendJson(res, 404, { message: 'Product not found' });

      const list = wishlists.get(user.id) || [];
      if (!list.includes(productId)) list.push(productId);
      wishlists.set(user.id, list);

      return sendJson(res, 201, { items: list });
    }

    if (pathname.startsWith('/api/wishlist/') && req.method === 'DELETE') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const productId = pathname.split('/').pop();
      const list = wishlists.get(user.id) || [];
      const updated = list.filter(id => id !== productId);
      wishlists.set(user.id, updated);

      return sendJson(res, 200, { items: updated });
    }

    if (pathname === '/api/checkout' && req.method === 'POST') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });

      const userCart = carts.get(user.id) || [];
      if (!userCart.length) return sendJson(res, 400, { message: 'Cart is empty' });

      const order = {
        id: `o${Date.now()}`,
        items: [...userCart],
        amount: cartTotal(userCart),
        status: 'CONFIRMED',
        createdAt: new Date().toISOString()
      };

      const userOrders = orders.get(user.id) || [];
      userOrders.unshift(order);
      orders.set(user.id, userOrders);
      carts.set(user.id, []);

      return sendJson(res, 201, order);
    }

    if (pathname === '/api/orders' && req.method === 'GET') {
      const user = authUser(req);
      if (!user) return sendJson(res, 401, { message: 'Unauthorized' });
      return sendJson(res, 200, { items: orders.get(user.id) || [] });
    }

    return serveStatic(req, res, pathname);
  } catch (error) {
    return sendJson(res, 500, { message: 'Server error', error: error.message });
  }
});

server.listen(PORT, () => {
  console.log(`BazaarX running on http://localhost:${PORT}`);
});
