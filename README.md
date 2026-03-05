# BazaarX – Full-Stack E-commerce Starter (Flipkart/Meesho Style)

Ye project ek **full-stack starter** hai jo Flipkart/Meesho jaise marketplace ke core features ka working base deta hai.

## Included Features

- User registration/login (token based)
- Product listing with:
  - search
  - category filter
  - price sort
- Product detail endpoint
- Cart management (add/update/remove)
- Wishlist management
- Checkout flow
- Order history
- Basic admin product creation API
- Simple responsive frontend dashboard

> Note: Ye starter demo purpose ke liye hai. Production ke liye proper DB, secure auth (JWT + refresh), payment gateway, caching, observability, rate limiting, etc. add karein.

## Tech

- Backend: Node.js built-in `http` module (no external dependency)
- Frontend: Vanilla HTML/CSS/JS
- Storage: In-memory (server restart pe reset)

## Run

```bash
node server.js
```

Open:

- App: `http://localhost:3000`
- Health: `http://localhost:3000/api/health`

## API Quick Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/products?search=&category=&sort=price_asc|price_desc`
- `GET /api/products/:id`
- `GET /api/cart`
- `POST /api/cart`
- `PATCH /api/cart/:productId`
- `DELETE /api/cart/:productId`
- `GET /api/wishlist`
- `POST /api/wishlist`
- `DELETE /api/wishlist/:productId`
- `POST /api/checkout`
- `GET /api/orders`
- `POST /api/admin/products`

## Suggested Next Steps for "All Features"

1. Real database (PostgreSQL + Prisma)
2. Role-based auth (admin/seller/customer)
3. Seller panel
4. Coupon engine
5. Real payment integrations (Razorpay/Stripe)
6. Shipment tracking integrations
7. Review & rating moderation
8. Recommendation engine
9. Notification service (email/SMS/WhatsApp)
10. Analytics dashboard + A/B testing
