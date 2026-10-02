import React from 'react';
import { Package, ShieldCheck, Clock, Sparkles } from 'lucide-react';
import ProductCard from '../../components/cards/ProductCard';
import { useProducts } from '../../context/ProductContext';
import { CLOUDINARY_ASSETS } from '../../utils/cloudinary';

const DEFAULT_ESSENTIALS = [
  {
    id: "cu-pen-hauser-xo",
    name: "Hauser XO Ball Pen",
    category: "essentials",
    department: "Stationery",
    price: 10,
    originalPrice: 10,
    rating: 4.9,
    reviewsCount: 340,
    stock: 250,
    tag: "₹10 Exam Pen",
    badgeColor: "blue",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.hauserXO,
    description: "Smooth German fluid ink ball pen with comfortable matte grip for fast, fatigue-free exam writing. Available in Blue, Black, and Red.",
    options: [
      {
        name: "Color",
        values: ["Blue", "Black", "Red"]
      }
    ],
    features: [
      "Ultra-smooth German fluid ink technology",
      "Choice of Blue, Black, and Red ink",
      "Soft-touch matte grip for long exams"
    ]
  },
  {
    id: "cu-pen-elkos-10",
    name: "Elkos Blue Pen",
    category: "essentials",
    department: "Stationery",
    price: 10,
    originalPrice: 10,
    rating: 4.8,
    reviewsCount: 215,
    stock: 300,
    tag: "Blue Pen",
    badgeColor: "emerald",
    aspectRatio: "4:3",
    image: CLOUDINARY_ASSETS.elkos10,
    description: "Classic smooth-flow Elkos ball pen with fine 0.7mm tip and waterproof blue ink. Reliable everyday campus pen.",
    options: [
      {
        name: "Color",
        values: ["Blue"]
      }
    ],
    features: [
      "Fine 0.7mm Swiss ball tip",
      "Waterproof smudge-free blue ink",
      "Long-lasting high-capacity refill"
    ]
  }
];

export default function EssentialsPage() {
  const { products } = useProducts();

  const essentialsList = DEFAULT_ESSENTIALS.map(item => {
    const liveProduct = products.find(p => p.id === item.id);
    if (!liveProduct) return item;
    return {
      ...item,
      price: liveProduct.price !== undefined ? liveProduct.price : item.price,
      originalPrice: liveProduct.originalPrice !== undefined ? liveProduct.originalPrice : item.originalPrice,
      stock: liveProduct.stock !== undefined ? liveProduct.stock : item.stock,
      image: item.image
    };
  });

  return (
    <div className="space-y-4 sm:space-y-6 pt-2 sm:pt-6 pb-28 sm:pb-24">
      {/* Top Header */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-1.5 sm:space-y-2.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] sm:text-xs font-bold">
          <Package className="w-3.5 h-3.5" />
          <span>Hostel Campus Essentials & Stationery</span>
        </div>
        <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white">
          Stationery & Daily Essentials
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
          Exam-ready ball pens and daily hostel necessities delivered to your room at Chandigarh University.
        </p>
      </div>

      {/* Product Cards Grid */}
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-6">
          {essentialsList.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>

      {/* Trust & Delivery Highlights */}
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 text-xs pt-2">
        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-2.5 sm:gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white text-xs sm:text-sm">Delivered in 35 Mins</p>
            <p className="text-slate-400 text-[10px] sm:text-[11px]">Direct to Zakir & NC hostel rooms</p>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-2.5 sm:gap-3">
          <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white text-xs sm:text-sm">100% Genuine Stationery</p>
            <p className="text-slate-400 text-[10px] sm:text-[11px]">Original Hauser & Elkos pens</p>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-2.5 sm:gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <p className="font-bold text-white text-xs sm:text-sm">Instant Online Payment</p>
            <p className="text-slate-400 text-[10px] sm:text-[11px]">Razorpay UPI, QR & Cards</p>
          </div>
        </div>
      </div>
    </div>
  );
}
