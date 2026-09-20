# CU Store Backend API - Free Hosting Guide

This directory contains the standalone Node.js / Express backend for the Chandigarh University Store.

## Quick Start Locally

```bash
cd server
npm install
npm run dev
```

The API will be live at `http://localhost:5000`.

---

## 100% Free Cloud Deployment Options

### Option 1: Render.com (Recommended for Free Dedicated Backend)

1. Sign up for free at [render.com](https://render.com).
2. Click **New +** -> **Web Service**.
3. Connect your GitHub repository.
4. Set the following settings:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: **Free**
5. Add Environment Variables:
   - `CASHFREE_APP_ID`: Your Cashfree App ID (Client ID)
   - `CASHFREE_SECRET_KEY`: Your Cashfree Secret Key
   - `CASHFREE_MODE`: `sandbox` (or `production`)
   - `SUPABASE_URL`: `https://vkglavafvpamjuatpbpo.supabase.co`
   - `SUPABASE_ANON_KEY`: Your Supabase Anon Key
   - `FRONTEND_URL`: Your frontend URL (e.g., `https://cu-store.vercel.app`)
6. Click **Create Web Service**.
7. Copy your Render service URL (e.g., `https://cu-store-api.onrender.com`) and set it in your frontend environment as `VITE_API_URL`.

---

### Option 2: Railway.app (Free Starter Tier)

1. Go to [railway.app](https://railway.app) and create an account.
2. Click **New Project** -> **Deploy from GitHub repo**.
3. Select your repo and choose `server` as the root directory.
4. Add the environment variables (`CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, `CASHFREE_MODE`).
5. Railway deploys your API automatically and gives you a free HTTPS domain.

---

### Option 3: Vercel Serverless (Frontend & Backend Together for Free)

The project also includes root `/api` serverless handlers. You can deploy the entire repository directly to Vercel without a separate backend service!

---

## Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API status and overview |
| `GET` | `/api/health` | Health check & connection status |
| `POST` | `/api/create-cashfree-order` | Generates official Cashfree order & payment session ID |
| `POST` | `/api/verify-cashfree-payment` | Validates payment status against Cashfree API |
| `POST` | `/api/cashfree-webhook` | Listens for Cashfree payment success webhooks |
