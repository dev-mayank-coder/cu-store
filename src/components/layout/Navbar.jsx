import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  ShoppingBag, BookOpen, FileText, Printer, Package, Truck, Sparkles, Users 
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { WHATSAPP_COMMUNITY_LINK } from '../../utils/constants';

export default function Navbar() {
  const { getItemCount, setIsCartOpen, announcementBanner } = useCart();
  const location = useLocation();
  const itemCount = getItemCount();
  const bannerText = announcementBanner || "⚡ Same-Day Room Drops Across All CU Hostels (Zakir, NC & South Campus) • Order Before 11 PM";

  const isFilesActive = location.pathname === '/' || location.pathname === '/practical-files';
  const isSheetsActive = location.pathname === '/blank-a4-sheets';
  const isPrintXActive = location.pathname === '/printx';
  const isEssentialsActive = location.pathname === '/essentials';
  const isOrdersActive = location.pathname === '/orders';

  return (
    <header className="sticky top-0 z-40 bg-cu-dark/95 backdrop-blur-xl border-b border-cu-border/80 shadow-card">
      {/* Top Student Infinite Marquee Banner with Edge Blur */}
      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-950 via-slate-950 to-teal-950 border-b border-emerald-500/30 py-1.5 sm:py-2 shadow-inner select-none flex items-center">
        {/* Left Edge Blur Overlay */}
        <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-r from-[#070b12] via-[#070b12]/80 to-transparent z-10 pointer-events-none backdrop-blur-[2px]" />

        {/* Right Edge Blur Overlay */}
        <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-l from-[#070b12] via-[#070b12]/80 to-transparent z-10 pointer-events-none backdrop-blur-[2px]" />

        {/* Infinite Looping Track */}
        <div className="flex w-max animate-marquee-infinite">
          <div className="flex items-center gap-5 sm:gap-8 shrink-0 tracking-wider uppercase font-black text-[11px] sm:text-xs text-emerald-400 pr-5 sm:pr-8">
            <span>{bannerText}</span>
            <span className="text-emerald-500/60">✦</span>
            <span>🎓 Made by students • Run by students • Used by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>{bannerText}</span>
            <span className="text-emerald-500/60">✦</span>
          </div>
          <div className="flex items-center gap-5 sm:gap-8 shrink-0 tracking-wider uppercase font-black text-[11px] sm:text-xs text-emerald-400 pr-5 sm:pr-8" aria-hidden="true">
            <span>{bannerText}</span>
            <span className="text-emerald-500/60">✦</span>
            <span>🎓 Made by students • Run by students • Used by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>{bannerText}</span>
            <span className="text-emerald-500/60">✦</span>
          </div>
        </div>
      </div>

      {/* Main Navbar - Compact on Mobile, Spacious on Desktop */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between">
        
        {/* Brand Logo & Name */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-lg sm:text-xl tracking-tight text-white group-hover:text-emerald-300 transition-colors">
                CU Store
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Official
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium hidden xs:block">
              Hostel Express Fulfillment
            </p>
          </div>
        </Link>

        {/* Primary Desktop Navigation Bar */}
        <nav className="hidden md:flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800/80 shadow-inner">
          <Link
            to="/practical-files"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              isFilesActive
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Practical Files</span>
          </Link>

          <Link
            to="/blank-a4-sheets"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              isSheetsActive
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Blank A4 Sheets</span>
          </Link>

          <Link
            to="/printx"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              isPrintXActive
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>PrintX</span>
            <span className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-extrabold border ${
              isPrintXActive 
                ? 'bg-slate-950/20 text-slate-950 border-slate-950/20' 
                : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
            }`}>
              Soon
            </span>
          </Link>

          <Link
            to="/essentials"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              isEssentialsActive
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Essentials</span>
            <span className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-extrabold border ${
              isEssentialsActive 
                ? 'bg-slate-950/20 text-slate-950 border-slate-950/20' 
                : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
            }`}>
              Soon
            </span>
          </Link>

          <Link
            to="/orders"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              isOrdersActive
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>Track Orders</span>
          </Link>
        </nav>

        {/* Right Actions: Community & Cart */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Community Quick Link */}
          <a
            href={WHATSAPP_COMMUNITY_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-emerald-400 font-bold text-xs transition-all shadow-sm"
            title="Join Chandigarh University Student WhatsApp Community"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Community</span>
          </a>

          {/* Cart Trigger Button */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-1.5 sm:gap-2.5 px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
            aria-label="Open Cart"
          >
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="flex items-center justify-center min-w-[18px] h-[18px] sm:w-5 sm:h-5 px-1 bg-slate-950 text-emerald-400 text-[10px] sm:text-xs font-black rounded-full border border-emerald-400/40">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

