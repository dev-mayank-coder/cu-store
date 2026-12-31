# CU Stationery Store & Admin Console

Full-stack campus e-commerce platform built for **Chandigarh University (CU)** students, featuring a mobile-first student storefront, a real-time operations & inventory admin portal, Razorpay checkout with server-side signature verification, and live Supabase cloud synchronization.

----

## Architecture

```text
+---------------------------+        +---------------------------+
|   Student Storefront      |        |   Operations Admin Portal |
|   React 19 + Vite + TW    |        |   React 19 + Vite (/admin)|
+-------------+-------------+        +-------------+-------------+
              |                                    |
              +-----------------+------------------+
                                |
                                v
              +------------------------------------+
              |   Backend API (Vercel / Express)   |
              |   /api/* serverless & /server      |
              +--------+------------------+--------+
                       |                  |
                       v                  v
              +----------------+  +----------------+
              |    Supabase    |  |    Razorpay    |
              | Orders & Stock |  | UPI / Cards    |
              +----------------+  +----------------+
```

---

## Key Features

### Student Storefront (`/`)
- **Catalog & Categories:** Practical files (`/practical-files`), blank A4 paper packs (`/blank-a4-sheets`), stationery essentials (`/essentials`), and PrintX preview (`/printx`).
- **Hostel Room Delivery:** Supports Zakir (`Zakir A–D`) and NC (`NC 1–11`) hostel blocks with delivery slot selection and super-express support.
- **Cart & Checkout (`/checkout`):** Persistent cart drawer, server-side catalog price validation, and Razorpay checkout (`/api/create-razorpay-order`, `/api/verify-payment`, `/api/check-order-status`).
- **Order Tracking (`/orders`):** Live order status updates synchronized from Supabase and backend APIs.

### Admin & Manager Dashboard (`/admin`)
- **Operations Hub:** Order fulfillment tracking, delivery status updates, and dispatch management (`admin/src/pages/AdminDashboard.jsx`).
- **Live Inventory & Pricing:** Toggle item availability (`ON`/`OFF`) and update product prices/stock in real time across the storefront.
- **Authentication:** Staff sign-in verified via `/api/auth/verify` (`ADMIN_USERNAME` / `ADMIN_PASSWORD` environment variables).

### Backend (`/api` & `/server`)
- **Dual Deployment Support:** Vercel serverless functions in `api/` and standalone Express API in `server/server.js` (with `render.yaml` for Render).
- **Security Hardening:** Server-side catalog price verification, timing-safe HMAC-SHA256 Razorpay signature checks, rate limiting, and zero hardcoded credentials.

---

## Repository Structure

```text
cu-store/
├── api/                  # Vercel serverless API routes (orders, products, settings, payments, auth)
├── server/               # Standalone Express server (Render-ready)
├── src/                  # Student storefront React application
├── admin/                # Merged CU Admin & Manager Dashboard (Vite + React)
├── supabase/schema.sql   # PostgreSQL schema, indexes & RLS policies
├── public/               # Static assets and product imagery
├── .env.example          # Environment variable template (Storefront & API)
└── admin/.env.example    # Environment variable template (Admin Portal)
```

---

## Getting Started

### 1. Configure Environment Variables

Copy the example environment files and fill in your own Supabase, Razorpay, and staff auth credentials:

```bash
cp .env.example .env
cp server/.env.example server/.env
cp admin/.env.example admin/.env
```

> **Note:** Never commit `.env` files or real API secrets. All keys are loaded from environment variables.

### 2. Run the Storefront

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`.

### 3. Run the Admin Portal

```bash
cd admin
npm install
npm run dev
```

Opens at `http://localhost:5174`.

### 4. Run the Backend Server (Optional Standalone Mode)

```bash
cd server
npm install
npm start
```

Runs on `http://localhost:5000`.

### 5. Database Setup (Supabase)

1. Open your [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** -> **New query**.
3. Run [`supabase/schema.sql`](supabase/schema.sql) to initialize the `orders`, `products`, and `inventory` tables and policies.

---

## Production Build & Checks

```bash
npm run lint
npm run build
node --check server/server.js
npm --prefix admin run build
```

---

## Collaborators

- [@dev-mayank-coder](https://github.com/dev-mayank-coder)
- [@PriyanshuQC](https://github.com/PriyanshuQC)
