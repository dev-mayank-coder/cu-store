# 🌐 Chandigarh University Campus Store — Cloud Production Architecture Guide

This guide details the complete 6-pillar cloud stack configured for this project:

```
                  ┌─────────────────────────────────────────┐
                  │          Cloudflare Edge Network        │
                  │   (DNS + Full Strict SSL + WAF + DDoS)  │
                  └────────────────────┬────────────────────┘
                                       │
                ┌──────────────────────┴──────────────────────┐
                ▼                                             ▼
┌───────────────────────────────┐             ┌───────────────────────────────┐
│        Vercel (Frontend)      │             │        Render (Backend API)   │
│   • React 19 + Vite SPA       │  API Calls  │   • Express / Node.js         │
│   • Global CDN & Edge Caching │ ──────────> │   • Port 5000 / Web Service   │
│   • Auto CI/CD from GitHub    │             │   • Cashfree Order Creation   │
└───────────────┬───────────────┘             └───────────────┬───────────────┘
                │                                             │
                ├─────────────────────────────────────────────┤
                ▼                                             ▼
┌───────────────────────────────┐             ┌───────────────────────────────┐
│     Cloudinary (Media CDN)    │             │       Cashfree (Payments)     │
│   • Auto WebP/AVIF (f_auto)   │             │   • Official Student Gateway  │
│   • Intelligent Comp (q_auto) │             │   • Server Session & Verify   │
│   • High-Res Product Assets   │             │   • Webhook Capture           │
└───────────────────────────────┘             └───────────────────────────────┘
                                       ▲
                                       │
                  ┌────────────────────┴────────────────────┐
                  │           GitHub Repository             │
                  │    • Monorepo with Frontend & Server    │
                  │    • GitHub Actions Automated CI        │
                  │    • Zero-downtime Webhook Deploys      │
                  └─────────────────────────────────────────┘
```

---

## 1. 🐙 Code: GitHub Repository

### Step 1: Initialize Git and Commit
```bash
git init
git add .
git commit -m "Initialize production CU Campus Store with Vercel, Render, Cloudflare, Cloudinary, Cashfree"
git branch -M main
```

### Step 2: Push to Your GitHub Account
1. Create a new repository on [github.com](https://github.com) named `cu-store`.
2. Push your code:
```bash
git remote add origin https://github.com/<your-username>/cu-store.git
git push -u origin main
```
3. A pre-configured GitHub Actions CI workflow ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)) will automatically lint and verify builds on every push!

---

## 2. ⚡ Frontend: Vercel

1. Log in to [vercel.com](https://vercel.com) using your GitHub account.
2. Click **Add New...** → **Project** and select `cu-store`.
3. Vercel automatically detects [`vercel.json`](./vercel.json):
   - **Framework**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add **Environment Variables** in Vercel:

| Key | Value | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://vkglavafvpamjuatpbpo.supabase.co` | Supabase Database |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1Ni...` | Supabase Public Key |
| `VITE_CASHFREE_APP_ID` | `your_cashfree_app_id` (or live key) | Cashfree Client App ID |
| `VITE_API_URL` | `https://api.yourdomain.com` (or Render URL) | Backend API endpoint |
| `VITE_CLOUDINARY_CLOUD_NAME` | `cu-store-campus` (or your cloud name) | Cloudinary Asset Delivery |

5. Click **Deploy**.

---

## 3. 🚀 Backend API: Render

1. Log in to [render.com](https://render.com).
2. Click **New +** → **Blueprint** (or **Web Service**).
   - If using **Blueprint**, select your repo and Render automatically parses [`render.yaml`](./render.yaml).
   - If creating manually:
     - **Root Directory**: `server`
     - **Build Command**: `npm install`
     - **Start Command**: `node server.js`
     - **Health Check Path**: `/api/health`
3. Set **Environment Variables** in Render:

| Key | Value | Purpose |
|---|---|---|
| `PORT` | `5000` | Port for Express API |
| `CASHFREE_APP_ID` | `your_cashfree_app_id` | Cashfree App ID |
| `CASHFREE_SECRET_KEY` | `your_cashfree_secret_key` | Cashfree Secret Key |
| `CASHFREE_MODE` | `sandbox` (or `production`) | Environment Mode |
| `SUPABASE_URL` | `https://vkglavafvpamjuatpbpo.supabase.co` | Supabase Database |
| `SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1Ni...` | Supabase Anon Key |
| `FRONTEND_URL` | `https://yourdomain.com` (or Vercel URL) | CORS restriction |

4. Copy your backend URL (e.g. `https://cu-store-api.onrender.com`).

---

## 4. 🛡️ DNS + HTTPS + WAF: Cloudflare

Cloudflare provides global CDN caching, DDoS protection, edge SSL encryption, and Web Application Firewall rules.

### Step 1: Add Custom Domain to Cloudflare
1. Go to [cloudflare.com](https://cloudflare.com) and click **Add a Domain**.
2. Change your domain registrar nameservers to Cloudflare's assigned nameservers.

### Step 2: Configure DNS Records
In **Cloudflare Dashboard → DNS → Records**:

| Type | Name | Target | Proxy Status |
|---|---|---|---|
| `CNAME` | `@` | `cname.vercel-dns.com` | 🟧 Proxied |
| `CNAME` | `www` | `cname.vercel-dns.com` | 🟧 Proxied |
| `CNAME` | `api` | `cu-store-api.onrender.com` | 🟧 Proxied |

### Step 3: SSL/TLS Security
In **Cloudflare Dashboard → SSL/TLS**:
- **Encryption Mode**: Set to **Full (Strict)**.
- **Edge Certificates**:
  - Turn **Always Use HTTPS**: **ON**
  - Turn **Automatic HTTPS Rewrites**: **ON**
  - Minimum TLS Version: **TLS 1.3** (or TLS 1.2)

### Step 4: Web Application Firewall (WAF) & Bot Mitigation
In **Cloudflare Dashboard → Security**:
- **Bots**: Enable **Bot Fight Mode** to block automated scrapers.
- **Security Level**: Set to **Medium**.
- **Custom WAF Rule (Edge Path Protection)**:
  - Expression: `(http.request.uri.path contains ".env") or (http.request.uri.path contains ".sql") or (http.request.uri.path contains ".git")`
  - Action: **Block** (Drops attacks before they reach Vercel or Render).
- **Rate Limiting Rule**:
  - URL: `api.yourdomain.com/api/*`
  - Threshold: 60 requests per minute per IP
  - Action: **Block for 1 minute**

---

## 5. 🖼️ Product Images: Cloudinary

1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. Note your **Cloud Name** from the dashboard.
3. In [`src/utils/cloudinary.js`](./src/utils/cloudinary.js), product images automatically receive:
   - `f_auto`: Delivers WebP to Chrome/Android, AVIF to modern iOS/Safari, JPEG to legacy browsers.
   - `q_auto`: Perceptual compression saving ~80% bandwidth without quality loss.
   - `w_800,c_limit`: Scales images to device viewport width.
4. Add your Cloud Name in Vercel as `VITE_CLOUDINARY_CLOUD_NAME`.

---

## 6. 💳 Payments: Cashfree

1. In [merchant.cashfree.com](https://merchant.cashfree.com):
   - Navigate to **Payment Gateway → Developers → API Keys**.
   - Generate your App ID and Secret Key (Sandbox or Production).
2. In **Developers → Webhooks**:
   - Add Webhook URL: `https://api.yourdomain.com/api/cashfree-webhook` (or Render / Vercel URL).
   - Active Events: Select `PAYMENT_SUCCESS_WEBHOOK`, `ORDER_PAID`.
3. Cash on Delivery is completely disabled; all transactions process through Cashfree UPI, dynamic QR, and Cards.

---

## ✅ Production Verification Checklist

- [x] **Frontend (Vercel)**: SPA routes (`/orders`, `/practical-files`, `/blank-a4-sheets`, `/checkout`, `/admin`) reload without 404.
- [x] **Backend (Render)**: Health check `GET /api/health` returns `200 OK`.
- [x] **Security (Cloudflare + Headers)**: Direct requests to `/.env` or `/*.sql` return 403/404.
- [x] **Privacy**: Student A cannot view Student B's orders or personal details.
- [x] **Images (Cloudinary)**: Product images delivered via optimized cloud CDN.
- [x] **Payments (Cashfree)**: Order created on server, Cashfree drop-in modal checkout loaded, payment verified.
- [x] **Code (GitHub)**: GitHub Actions CI workflow validates linting and builds on every push.
