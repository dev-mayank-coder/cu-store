import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  ShoppingBag, BookOpen, FileText, Truck, 
  ShieldCheck, LogOut, ChevronDown, User, Lock 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function Navbar() {
  const { isManagerAuthenticated, isAdminAuthenticated, logout } = useAuth();
  const { getItemCount, setIsCartOpen } = useCart();
  const location = useLocation();
  const itemCount = getItemCount();

  const [isPortalOpen, setIsPortalOpen] = useState(false);
  const portalRef = useRef(null);

  // Close portal dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (portalRef.current && !portalRef.current.contains(event.target)) {
        setIsPortalOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Close portal when route changes
  useEffect(() => {
    setIsPortalOpen(false);
  }, [location.pathname]);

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
          <div className="flex items-center gap-5 sm:gap-10 shrink-0 tracking-wider uppercase font-black text-[11px] sm:text-xs text-emerald-400 pr-5 sm:pr-10">
            <span>🎓 Made by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>⚡ Run by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>✨ Used by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>🚀 Made by students • Run by students • Used by students</span>
            <span className="text-emerald-500/60">✦</span>
          </div>
          <div className="flex items-center gap-5 sm:gap-10 shrink-0 tracking-wider uppercase font-black text-[11px] sm:text-xs text-emerald-400 pr-5 sm:pr-10" aria-hidden="true">
            <span>🎓 Made by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>⚡ Run by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>✨ Used by students</span>
            <span className="text-emerald-500/60">✦</span>
            <span>🚀 Made by students • Run by students • Used by students</span>
            <span className="text-emerald-500/60">✦</span>
          </div>
        </div>
      </div>

      {/* Main Navbar - Compact on Mobile, Spacious on Desktop */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3 sm:gap-6">
        
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 sm:gap-3.5 group shrink-0">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-indigo-500 p-0.5 shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-200">
            <div className="w-full h-full bg-slate-950 rounded-[10px] sm:rounded-[14px] flex items-center justify-center">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 group-hover:text-white transition-colors" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-black text-lg sm:text-2xl tracking-tight text-white">CU</span>
              <span className="font-black text-lg sm:text-2xl tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">Stationery</span>
            </div>
            <p className="hidden xs:block text-[10px] sm:text-xs text-slate-400 font-semibold tracking-wide">Chandigarh University Store</p>
          </div>
        </Link>

        {/* Center Nav Links - Visible on Tablets & Desktops */}
        <nav className="hidden md:flex items-center gap-2 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 shadow-inner">
          <Link
            to="/practical-files"
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition-all ${
              location.pathname === '/practical-files' || location.pathname === '/'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20' 
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Practical Files</span>
          </Link>

          <Link
            to="/blank-a4-sheets"
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition-all ${
              location.pathname === '/blank-a4-sheets'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20' 
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Blank A4 Sheets</span>
          </Link>

          <Link
            to="/orders"
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-black transition-all ${
              location.pathname === '/orders'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20' 
                : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>My Orders</span>
          </Link>
        </nav>

        {/* Right Section: Role Gateway & Cart */}
        <div className="flex items-center gap-2 sm:gap-3.5">
          
          {/* Authenticated Role Portal or Access Dropdown */}
          <div className="relative" ref={portalRef}>
            <button
              type="button"
              onClick={() => setIsPortalOpen(prev => !prev)}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs sm:text-sm cursor-pointer hover:border-slate-500 transition-colors"
              aria-label="Role Menu"
            >
              <span className={`font-bold capitalize px-2 sm:px-2.5 py-0.5 rounded-lg text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 ${
                isAdminAuthenticated
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : isManagerAuthenticated
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}>
                {isAdminAuthenticated ? (
                  <>
                    <ShieldCheck className="w-3 h-3 text-purple-400" />
                    <span className="hidden xs:inline">Super Admin</span>
                    <span className="xs:hidden">Admin</span>
                  </>
                ) : isManagerAuthenticated ? (
                  <>
                    <Truck className="w-3 h-3 text-blue-400" />
                    <span>Manager</span>
                  </>
                ) : (
                  <>
                    <User className="w-3 h-3 text-emerald-400" />
                    <span>Student</span>
                  </>
                )}
              </span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isPortalOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Portal Menu */}
            {isPortalOpen && (
              <div className="absolute right-0 mt-2 w-56 sm:w-60 py-2 bg-slate-900/98 backdrop-blur-2xl border border-slate-700/80 rounded-2xl shadow-2xl transition-all duration-150 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800">
                  Staff & Admin Portals
                </div>

                {/* Super Admin Link */}
                <Link
                  to="/admin"
                  onClick={() => setIsPortalOpen(false)}
                  className="w-full text-left px-4 py-2.5 text-xs flex items-center justify-between hover:bg-slate-800/60 text-slate-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    <div>
                      <p className="font-bold text-white">SuperAdmin Portal</p>
                      <p className="text-[10px] text-slate-400">Live Price & Inventory</p>
                    </div>
                  </div>
                  {!isAdminAuthenticated && <Lock className="w-3 h-3 text-slate-500" />}
                </Link>

                {/* Manager Link */}
                <Link
                  to="/manager"
                  onClick={() => setIsPortalOpen(false)}
                  className="w-full text-left px-4 py-2.5 text-xs flex items-center justify-between hover:bg-slate-800/60 text-slate-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4 text-blue-400" />
                    <div>
                      <p className="font-bold text-white">Hostel Dispatch Hub</p>
                      <p className="text-[10px] text-slate-400">Manage Deliveries</p>
                    </div>
                  </div>
                  {!isManagerAuthenticated && <Lock className="w-3 h-3 text-slate-500" />}
                </Link>

                {/* Login Portal */}
                <Link
                  to="/login"
                  onClick={() => setIsPortalOpen(false)}
                  className="w-full text-left px-4 py-2 text-xs flex items-center gap-2 hover:bg-slate-800/60 text-emerald-400 font-semibold transition-colors border-t border-slate-800/80 mt-1"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Authentication Center</span>
                </Link>

                {(isAdminAuthenticated || isManagerAuthenticated) && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPortalOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-4 py-2 text-xs flex items-center gap-2 text-red-400 hover:bg-red-500/10 font-semibold transition-colors border-t border-slate-800 mt-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Lock & Sign Out</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Cart Trigger Button */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-1.5 sm:gap-2.5 px-3 sm:px-6 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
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

