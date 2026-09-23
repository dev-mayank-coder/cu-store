import React from 'react';
import { Layers, ShieldCheck, Clock } from 'lucide-react';
import ProductCard from '../../components/cards/ProductCard';
import { useProducts } from '../../context/ProductContext';
import { CLOUDINARY_ASSETS } from '../../utils/cloudinary';

const DEFAULT_5_CARDS = [
  {
    id: "cu-paper-10",
    name: "Blank A4 Sheets (12 Sheets)",
    category: "a4-paper",
    sheetCount: 12,
    department: "All Departments",
    price: 10,
    originalPrice: 15,
    rating: 4.8,
    reviewsCount: 142,
    stock: 350,
    tag: "12 Sheets Pack",
    badgeColor: "blue",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper12,
    description: "Quick 12-sheet emergency pack of blank A4 copier paper (75 GSM). Ideal for single lab reports, sudden printouts, or instant viva submission."
  },
  {
    id: "cu-paper-50",
    name: "Blank A4 Sheets (50 Sheets)",
    category: "a4-paper",
    sheetCount: 50,
    department: "All Departments",
    price: 45,
    originalPrice: 60,
    rating: 4.8,
    reviewsCount: 285,
    stock: 220,
    tag: "50 Sheets Pack",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper50,
    description: "Standard pack of 50 high-opacity blank A4 sheets. Perfect for mid-term assignments, weekly lab practicals, and workshop technology records."
  },
  {
    id: "cu-paper-100",
    name: "Blank A4 Sheets (100 Sheets)",
    category: "a4-paper",
    sheetCount: 100,
    department: "All Departments",
    price: 80,
    originalPrice: 110,
    rating: 4.9,
    reviewsCount: 520,
    stock: 180,
    tag: "100 Sheets Pack",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper100,
    description: "Most popular 100-sheet blank A4 pack. Perfect thickness for standard semester practical file binding and project documentation."
  },
  {
    id: "cu-paper-250",
    name: "Blank A4 Sheets (250 Sheets - Half Ream)",
    category: "a4-paper",
    sheetCount: 250,
    department: "All Departments",
    price: 175,
    originalPrice: 220,
    rating: 4.9,
    reviewsCount: 430,
    stock: 110,
    tag: "250 Sheets (Half Ream)",
    badgeColor: "purple",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper250,
    description: "Roommate split half-ream containing 250 sheets of genuine JK Copier A4 paper. Waterproof packed with edge protectors."
  },
  {
    id: "cu-paper-500",
    name: "Blank A4 Sheets (500 Sheets - Full Ream)",
    category: "a4-paper",
    sheetCount: 500,
    department: "All Departments",
    price: 329,
    originalPrice: 390,
    rating: 5.0,
    reviewsCount: 890,
    stock: 95,
    tag: "500 Sheets (Full Ream)",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.paper500,
    description: "Full 500 sheets factory sealed ream of authentic JK Copier A4 paper (75 GSM). ColorLok technology for crisp black text and high contrast."
  }
];

export default function BlankA4SheetsPage() {
  const { products } = useProducts();

  // Exactly and ONLY the 5 cards: 12, 50, 100, 250, 500 sheets
  const blankSheetPacks = DEFAULT_5_CARDS.map(defaultCard => {
    const liveProduct = products.find(p => p.id === defaultCard.id);
    if (!liveProduct) return defaultCard;
    return {
      ...defaultCard,
      price: liveProduct.price !== undefined ? liveProduct.price : defaultCard.price,
      originalPrice: liveProduct.originalPrice !== undefined ? liveProduct.originalPrice : defaultCard.originalPrice,
      stock: liveProduct.stock !== undefined ? liveProduct.stock : defaultCard.stock,
      image: defaultCard.image
    };
  });

  return (
    <div className="space-y-6 sm:space-y-8 pt-3 sm:pt-6 pb-32 sm:pb-24">
      
      {/* Top Header */}
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 text-center space-y-2.5 sm:space-y-3">
        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/25 text-sky-400 text-[11px] sm:text-xs font-bold">
          <Layers className="w-3.5 h-3.5" />
          <span>Original JK Copier 75 GSM A4 Paper</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
          Blank A4 Sheets
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto px-1">
          High-opacity 75 GSM paper with zero ink bleed. Available in 5 pack sizes: 12, 50, 100, 250, or 500 sheets. Delivered directly to your hostel floor.
        </p>

        {/* Quick Pack Size Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-1">
          {blankSheetPacks.map(pack => (
            <span
              key={pack.id}
              className="text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-slate-300 shadow-sm"
            >
              {pack.sheetCount} Sheets: <span className="text-emerald-400 font-extrabold">₹{pack.price}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 3. The 5 Product Cards Grid (10, 50, 100, 250, 500 Sheets) */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
          {blankSheetPacks.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>

      {/* 4. Trust & Delivery Highlights */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-xs pt-2 sm:pt-4">
        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white">Delivered in 35 Mins</p>
            <p className="text-slate-400 text-[11px]">Direct to Zakir & NC hostel rooms</p>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white">Genuine JK Copier Paper</p>
            <p className="text-slate-400 text-[11px]">ColorLok tech & smudge proof</p>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white">Instant Online Payment</p>
            <p className="text-slate-400 text-[11px]">Razorpay UPI, QR & Cards</p>
          </div>
        </div>
      </div>

    </div>
  );
}
