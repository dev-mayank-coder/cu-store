# 🚀 Deploying CU Store Frontend to Vercel (100% Free)

This project is pre-configured for **instant zero-configuration deployment on Vercel** with full React Router SPA routing, custom security headers, and automated asset optimization.

---

## ⚡ Method 1: Deploy via Vercel Web Dashboard (Recommended)

### Step 1: Push your code to GitHub
Make sure your latest code is pushed to your GitHub repository:
```bash
git add .
git commit -m "Configure frontend for Vercel deployment"
git push origin main
```

### Step 2: Import into Vercel
1. Go to [vercel.com](https://vercel.com) and log in (or sign up with GitHub for free).
2. Click **Add New...** → **Project**.
3. Select your **`cu-store`** repository from the list and click **Import**.

### Step 3: Verify Build Settings
Thanks to the included [`vercel.json`](./vercel.json), Vercel will automatically detect:
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

### Step 4: Add Environment Variables
In the **Environment Variables** section on Vercel, copy and paste these keys:

| Key | Value | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://vkglavafvpamjuatpbpo.supabase.co` | Supabase Cloud URL |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZrZ2xhdmFmdnBhbWp1YXRwYnBvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk4NzEzOTUsImV4cCI6MjEwNTQ0NzM5NX0.e_GNKcA0gVu3070vi0I1zRwRD-NTXhmOCIpciZatWtQ` | Supabase Public Key |
| `VITE_CASHFREE_APP_ID` | `your_cashfree_app_id` | Cashfree App ID (Client ID) |
| `VITE_API_URL` | *(Optional)* Your Render backend URL (e.g. `https://cu-store-api.onrender.com`) | Leave empty to use Vercel Serverless `/api` |

*(Optional for Serverless Cashfree order creation on Vercel)*:
- `CASHFREE_SECRET_KEY`: Your Cashfree Secret Key (from Cashfree Merchant Dashboard)
- `CASHFREE_MODE`: `sandbox` or `production`

### Step 5: Click Deploy
Click **Deploy**! In about 30 seconds, your site will be live with a free `https://your-project.vercel.app` domain.

---

## 💻 Method 2: Deploy directly via Terminal (Vercel CLI)

You can also deploy directly from your machine using the Vercel CLI:

```bash
# 1. Run Vercel CLI
npx -y vercel

# 2. Answer the prompts:
# ? Set up and deploy? [Y/n] y
# ? Which scope? (Select your personal account)
# ? Link to existing project? [y/N] n
# ? What's your project's name? cu-store
# ? In which directory is your code located? ./
# ? Want to modify these settings? [y/N] n

# 3. Add production environment variables:
npx vercel env add VITE_SUPABASE_URL production
npx vercel env add VITE_SUPABASE_ANON_KEY production
npx vercel env add VITE_CASHFREE_APP_ID production

# 4. Deploy to production:
npx vercel --prod
```

---

## 🛡️ What's Already Configured for You

1. **SPA Routing**: [`vercel.json`](./vercel.json) rewrites all frontend routes (`/orders`, `/practical-files`, `/blank-a4-sheets`, `/checkout`, `/admin`, `/manager`) to `/index.html` so refreshing pages never gives a 404 error.
2. **Security Headers**: Standard enterprise headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection: 1; mode=block`, `Referrer-Policy: strict-origin-when-cross-origin`) are injected automatically on every response.
3. **API Routing**: Requests to `/api/*` route to serverless handlers in [`api/`](./api/) or your backend without CORS issues.
4. **Data Isolation & Privacy**: Student orders are strictly isolated to each student's personal account and device.
