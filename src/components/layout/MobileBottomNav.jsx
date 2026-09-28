import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, FileText, Printer, Package, Truck, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export default function MobileBottomNav() {
  const location = useLocation();
  const { getItemCount, setIsCartOpen } = useCart();
  const itemCount = getItemCount();

  // Hide on checkout to prevent distracting students during payment
  if (location.pathname === '/checkout') {
    return null;
  }

  const isFilesActive = location.pathname === '/' || location.pathname === '/practical-files';
  const isSheetsActive = location.pathname === '/blank-a4-sheets';
  const isPrintXActive = location.pathname === '/printx';
  const isEssentialsActive = location.pathname === '/essentials';
  const isOrdersActive = location.pathname === '/orders';

  return (
    <nav 
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-slate-950/95 backdrop-blur-2xl border-t border-slate-800/90 shadow-[0_-8px_25px_rgba(0,0,0,0.6)] px-1.5 pt-1.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-md mx-auto grid grid-cols-6 items-center gap-0.5">
        
        {/* 1. Practical Files */}
        <Link
          to="/practical-files"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all active:scale-95 ${
            isFilesActive 
              ? 'text-emerald-400 font-extrabold bg-emerald-500/10 border border-emerald-500/25 shadow-sm' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <BookOpen className={`w-4.5 h-4.5 ${isFilesActive ? 'text-emerald-400 stroke-[2.5]' : 'stroke-[1.8]'}`} />
            {isFilesActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-400 rounded-full" />
            )}
          </div>
          <span className="text-[9px] mt-1 tracking-tight truncate max-w-full">
            Files
          </span>
        </Link>

        {/* 2. Blank A4 Sheets */}
        <Link
          to="/blank-a4-sheets"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all active:scale-95 ${
            isSheetsActive 
              ? 'text-emerald-400 font-extrabold bg-emerald-500/10 border border-emerald-500/25 shadow-sm' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <FileText className={`w-4.5 h-4.5 ${isSheetsActive ? 'text-emerald-400 stroke-[2.5]' : 'stroke-[1.8]'}`} />
            {isSheetsActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-400 rounded-full" />
            )}
          </div>
          <span className="text-[9px] mt-1 tracking-tight truncate max-w-full">
            A4 Sheets
          </span>
        </Link>

        {/* 3. PrintX */}
        <Link
          to="/printx"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all active:scale-95 ${
            isPrintXActive 
              ? 'text-emerald-400 font-extrabold bg-emerald-500/10 border border-emerald-500/25 shadow-sm' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <Printer className={`w-4.5 h-4.5 ${isPrintXActive ? 'text-emerald-400 stroke-[2.5]' : 'stroke-[1.8]'}`} />
            {isPrintXActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-400 rounded-full" />
            )}
          </div>
          <span className="text-[9px] mt-1 tracking-tight truncate max-w-full">
            PrintX
          </span>
        </Link>

        {/* 4. Essentials */}
        <Link
          to="/essentials"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all active:scale-95 ${
            isEssentialsActive 
              ? 'text-emerald-400 font-extrabold bg-emerald-500/10 border border-emerald-500/25 shadow-sm' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <Package className={`w-4.5 h-4.5 ${isEssentialsActive ? 'text-emerald-400 stroke-[2.5]' : 'stroke-[1.8]'}`} />
            {isEssentialsActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-400 rounded-full" />
            )}
          </div>
          <span className="text-[9px] mt-1 tracking-tight truncate max-w-full">
            Essentials
          </span>
        </Link>

        {/* 5. My Orders */}
        <Link
          to="/orders"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all active:scale-95 ${
            isOrdersActive 
              ? 'text-emerald-400 font-extrabold bg-emerald-500/10 border border-emerald-500/25 shadow-sm' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <Truck className={`w-4.5 h-4.5 ${isOrdersActive ? 'text-emerald-400 stroke-[2.5]' : 'stroke-[1.8]'}`} />
            {isOrdersActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-400 rounded-full" />
            )}
          </div>
          <span className="text-[9px] mt-1 tracking-tight truncate max-w-full">
            Orders
          </span>
        </Link>

        {/* 6. Cart Drawer Action */}
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="relative flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all active:scale-95 text-slate-300 hover:text-white cursor-pointer"
        >
          <div className="relative">
            <div className="p-1 rounded-lg bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30">
              <ShoppingBag className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-0.5 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-slate-950 shadow-sm animate-pulse">
                {itemCount}
              </span>
            )}
          </div>
          <span className="text-[9px] font-bold mt-1 tracking-tight text-emerald-400 truncate max-w-full">
            Cart{itemCount > 0 ? ` (${itemCount})` : ''}
          </span>
        </button>

      </div>
    </nav>
  );
}
