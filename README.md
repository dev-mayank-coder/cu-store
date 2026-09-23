# 🎓 CU Stationery & Prints • E-Commerce Web Application

A full-stack, high-performance e-commerce platform built specifically for students at **Chandigarh University (CU)**. It offers official university practical files, blank JK Copier A4 paper bundles, rapid print-on-demand document fulfillment, and quick academic templates delivered directly to student hostel rooms (Zakir Blocks, NC Blocks, South Campus, and Girls Towers).

---

## ⚡ Tech Stack

- **Frontend:** React 19, React Router v7, Tailwind CSS v3, PostCSS, Autoprefixer
- **State & Roles:** Context API (`AuthContext` with role-based routing for `student`, `manager`, `admin`, and `CartContext` with real-time price & student discount calculations)
- **Icons & Effects:** Lucide React, Canvas Confetti
- **Payments:** Razorpay Payments integration & interactive UPI / Card Sandbox simulator

---

## 🚀 Getting Started

### 1. Start Development Server
```bash
cd cu-store
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 2. Build for Production
```bash
npm run build
```

---

## 📸 Image Aspect Ratios & Dropping Reference Photos

Each product card and banner is designed with exact aspect ratios:
- **Practical Files & Paper Reams:** `aspect-[4/3]` (4:3 ratio)
- **Hostel Combos & Thumbnails:** `aspect-square` (1:1 ratio)
- **Banners:** `aspect-video` (16:9 ratio)

### How to add your own photos:
1. Place your reference photos in `public/assets/products/` (e.g. `public/assets/products/file-hardbound-gold.jpg`).
2. Update the `image` field in `src/data/mockProducts.js` with your file path:
   ```javascript
   image: "/assets/products/your-photo.jpg"
   ```
*Note: If no image is provided, the bespoke vector placeholder automatically renders with official Chandigarh University lab manual & JK Copier textures!*

## 🛒 Storefront Routes & Flow

1. **Practical Files (`/` & `/practical-files`)**
   - Official Chandigarh University lab manuals and practical notebooks (₹40).
   - One-click "Add to Cart" or "Buy Now".

2. **Blank A4 Sheets (`/blank-a4-sheets`)**
   - 5 pack tiers (12 sheets: ₹10, 50 sheets: ₹45, 100 sheets: ₹80, 250 sheets: ₹175, 500 sheets: ₹329).
   - Instant pack size selection & cart sync.

3. **Checkout (`/checkout`)**
   - Instant hostel room drop details (Zakir, NC, South Campus).
   - Integrated Razorpay payment gateway (UPI, QR, Cards, NetBanking).

4. **Order Tracking (`/orders`)**
   - Live order tracking and delivery status.

---

## 🗄️ Supabase Setup

To set up or refresh your Supabase database:
1. Open your [Supabase Dashboard](https://supabase.com/dashboard).
2. Navigate to **SQL Editor** ➔ **New query**.
3. Copy and run the entire script in [`supabase/schema.sql`](supabase/schema.sql).
4. All tables (`orders`, `products`, `inventory`), authoritative catalog prices, indexes, and RLS policies will be created and synchronized automatically.
