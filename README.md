# 🎓 CU Stationery & Prints • E-Commerce Web Application

A full-stack, high-performance e-commerce platform built specifically for students at **Chandigarh University (CU)**. It offers official university practical files, blank JK Copier A4 paper bundles, rapid print-on-demand document fulfillment, and quick academic templates delivered directly to student hostel rooms (Zakir Blocks, NC Blocks, South Campus, and Girls Towers).

---

## ⚡ Tech Stack

- **Frontend:** React 19, React Router v7, Tailwind CSS v3, PostCSS, Autoprefixer
- **State & Roles:** Context API (`AuthContext` with role-based routing for `student`, `manager`, `admin`, and `CartContext` with real-time price & student discount calculations)
- **Icons & Effects:** Lucide React, Canvas Confetti
- **Payments:** Cashfree Payments integration & interactive UPI / Card Sandbox simulator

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

---

## 🛡️ Role-Based Routing & Testing

You can instantly switch roles using the **Role Selector** in the navigation bar, or sign in via the `/login` portal:

1. **Student (`/`)**
   - Browse CU department practical files (CSE/AIT, ME, Pharmacy, ECE, Law, MBA).
   - Document upload & print calculator (Printing Wallah feature).
   - Quick academic templates (Assignment Front Page generator, Detention slip).
   - Express hostel checkout (Zakir, NC, Shivalik, Sukhna) with simulated UPI / COD.
   - Live order tracking at `/orders`.

2. **Hostel Fulfillment Manager (`/manager`)**
   - Live hostel dispatch queue.
   - One-click order state transitions (Printing & Packing ➔ Out to Hostel ➔ Delivered).
   - Direct WhatsApp student contact links.
   - Hub inventory & stock replenishment.

3. **Super Administrator (`/admin`)**
   - Campus revenue analytics & department demand breakdown.
   - Add/edit/delete practical files and pricing.
   - Hostel delivery zones & surcharge configurations.
