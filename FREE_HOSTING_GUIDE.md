# 🚀 Chandigarh University Campus Store — Free Hosting & Deployment Guide

This project is architected with a **clean separation between frontend and backend**, allowing you to deploy both services **100% free of charge** on modern cloud platforms, with a **guaranteed full working preview** both locally and in production.

---

## 🏗️ Architecture Overview

```
cu-store/
├── src/                  # 🌐 Frontend React 19 + Vite + Tailwind SPA
├── server/               # ⚡ Dedicated Node.js / Express Standalone Backend API
│   ├── server.js         # API Server (Cashfree Order creation & Signature verification)
│   ├── package.json      # Dedicated backend dependencies
│   ├── .env.example      # Backend environment template
│   └── README.md         # Backend deployment instructions
├── api/                  # ☁️ Vercel Serverless Functions (Optional 1-click fullstack)
│   ├── create-cashfree-order.js
│   ├── verify-cashfree-payment.js
│   └── health.js
├── vercel.json           # SPA rewrites & serverless routing config
└── package.json          # Root frontend scripts & full preview commands
```

---

## 🌟 Option A: Separate Free Hosting (Recommended)

### Step 1: Deploy Backend for Free on [Render.com](https://render.com)

1. Sign up for a free account at [render.com](https://render.com).
2. Click **New +** → **Web Service**.
3. Connect your GitHub repository.
4. Fill in the following settings:
   - **Name**: `cu-store-backend`
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: **Free**
5. Add the **Environment Variables**:
   - `CASHFREE_APP_ID`: `your_cashfree_app_id` (from Cashfree Merchant Dashboard)
   - `CASHFREE_SECRET_KEY`: `your_cashfree_secret_key`
   - `CASHFREE_MODE`: `sandbox` (or `production`)
   - `SUPABASE_URL`: `https://vkglavafvpamjuatpbpo.supabase.co`
   - `SUPABASE_ANON_KEY`: `your_supabase_anon_key`
   - `FRONTEND_URL`: `*` (or your Vercel URL)
6. Click **Deploy Web Service**.
7. Copy your Render backend URL (e.g. `https://cu-store-backend.onrender.com`).

---

### Step 2: Deploy Frontend on [Vercel](https://vercel.com)

1. Sign up / Log in to [vercel.com](https://vercel.com).
2. Click **Add New** → **Project** and import your repository.
3. Keep default settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add **Environment Variables**:
   - `VITE_API_URL`: `https://cu-store-backend.onrender.com` (Your Render backend URL from Step 1)
   - `VITE_SUPABASE_URL`: `https://vkglavafvpamjuatpbpo.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: `your_supabase_anon_key`
   - `VITE_CASHFREE_APP_ID`: `your_cashfree_app_id`
5. Click **Deploy**. Your frontend is now live with an official free `.vercel.app` domain!

---

## ⚡ Option B: 1-Click Serverless on Vercel (Fastest)

If you prefer hosting frontend and backend together on a single free provider:
1. Import this repository into Vercel.
2. Vercel automatically deploys:
   - The React frontend from `dist/`
   - The serverless backend functions from `api/`
3. Add environment variables:
   - `VITE_SUPABASE_URL`: `https://vkglavafvpamjuatpbpo.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: `your_anon_key`
   - `VITE_CASHFREE_APP_ID`: `your_cashfree_app_id`
   - `CASHFREE_SECRET_KEY`: `your_cashfree_secret`
   - `CASHFREE_MODE`: `sandbox`
4. No separate backend configuration required!

---

## 💻 Local Development & Full Working Preview

### Run Frontend & Backend Locally:

1. **Start the Standalone Backend** (Terminal 1):
   ```bash
   npm run server
   # Runs on http://localhost:5000
   ```

2. **Start the Frontend** (Terminal 2):
   ```bash
   npm run dev
   # Runs on http://localhost:5173
   # Calls to /api are automatically proxied to http://localhost:5000
   ```

### 🛡️ Full Working Preview Guarantee
The frontend includes built-in graceful fallback:
- If the backend is running, orders and signatures are verified through the backend.
- If the backend is offline or not yet deployed, the frontend seamlessly falls back to client gateway preview mode.
- **Result:** You and your team can always demo, preview, and test the full store flow (adding items, Super Express +₹10 delivery, online Cashfree checkout, confetti celebration, live Supabase sync) with zero downtime!
