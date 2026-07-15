# Nacho Shop — Basic Ecommerce Site

A small but complete ecommerce web app built with **Node.js + Express** and a
vanilla-JS single-page frontend. It implements the authentic core functions of
an online store with **no build step and no external services**.

## Features

- **Product catalog** — browse products, filter by category, and live search.
- **Product detail** pages.
- **Shopping cart** — add items, change quantities, remove items, live subtotal.
  Stock limits are enforced server-side.
- **User accounts** — register and log in. Passwords are hashed with scrypt.
- **Checkout** — enter shipping details and place an order (auth required).
- **Order history** — view past orders per account.
- **Persistence** — users and orders are saved to `data/db.json`.

## Tech stack

| Layer     | Choice                                             |
|-----------|----------------------------------------------------|
| Server    | Express 4                                          |
| Sessions  | express-session (cart + auth)                      |
| Auth      | Node `crypto` scrypt password hashing              |
| Storage   | JSON file (`data/db.json`) — zero-config           |
| Frontend  | Vanilla JS SPA, no framework, no bundler           |
| Images    | Inline SVG data URIs (fully offline)               |

## Getting started

```bash
cd ecommerce
npm install
npm start
# open http://localhost:3000
```

Run in watch mode during development:

```bash
npm run dev
```

## Tests

```bash
npm test
```

The test suite (`node --test`) covers the product API, cart flow, stock limits,
auth, and the full register → cart → checkout → orders path.

## API overview

| Method | Endpoint                | Description                     |
|--------|-------------------------|---------------------------------|
| GET    | `/api/products`         | List products (`?category=&q=`) |
| GET    | `/api/products/:id`     | Product detail                  |
| POST   | `/api/auth/register`    | Create account                  |
| POST   | `/api/auth/login`       | Log in                          |
| POST   | `/api/auth/logout`      | Log out                         |
| GET    | `/api/auth/me`          | Current user                    |
| GET    | `/api/cart`             | View cart                       |
| POST   | `/api/cart`             | Add item                        |
| PUT    | `/api/cart/:id`         | Set item quantity               |
| DELETE | `/api/cart/:id`         | Remove item                     |
| POST   | `/api/checkout`         | Place order (auth)              |
| GET    | `/api/orders`           | Order history (auth)            |

> This is a demo project — no real payments are processed.
