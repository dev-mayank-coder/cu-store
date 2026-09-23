import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  AlertTriangle, Phone, MessageCircle, ExternalLink, 
  Clock, Package, Users, Eye, ArrowRight, ShieldAlert 
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { HELPLINE_NUMBERS, WHATSAPP_COMMUNITY_LINK } from '../../utils/constants';

export default function StoreClosedAnnouncementModal() {
  const { storeSettings } = useCart();
  const location = useLocation();
  const isStoreOpen = storeSettings?.isOpen !== false;
  const announcementText = storeSettings?.announcementBanner || "⚡ Store order intake is currently paused by campus administration. We will resume accepting hostel room drops shortly.";

  const [isDismissed, setIsDismissed] = useState(false);

  // If store opens, reset dismissal state
  useEffect(() => {
    if (isStoreOpen) {
      setIsDismissed(false);
    }
  }, [isStoreOpen]);

  // If store is open, don't show anything
  if (isStoreOpen) {
    return null;
  }

  // If user dismissed to browse catalog in read-only mode, show persistent top bar
  if (isDismissed) {
    return (
      <aside 
        aria-label="Store closed notification"
        className="sticky top-0 z-50 bg-gradient-to-r from-rose-950/95 via-amber-950/95 to-slate-950/95 backdrop-blur-xl border-b border-rose-500/40 px-3 sm:px-4 py-2 sm:py-2.5 text-white shadow-xl"
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <span className="font-bold text-rose-300 uppercase tracking-wide text-[10px] sm:text-xs">
              Store Closed (Read-Only Mode):
            </span>
            <span className="text-slate-300 font-medium truncate max-w-xs sm:max-w-xl">
              {announcementText}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={WHATSAPP_COMMUNITY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition-all shadow-sm"
            >
              <Users className="w-3 h-3" />
              <span>Community</span>
            </a>
            <button
              type="button"
              onClick={() => setIsDismissed(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] border border-slate-700 transition-all cursor-pointer"
            >
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              <span>View Helplines & Notice</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  // Full-screen announcement window
  return (
    <div 
      role="dialog" 
      aria-modal="true" 
      aria-labelledby="store-closed-title"
      className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-2xl flex flex-col items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-2xl my-auto bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 rounded-3xl border-2 border-rose-500/30 p-5 sm:p-8 shadow-2xl shadow-rose-950/40 space-y-6 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Badge & Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-black uppercase tracking-wider shadow-sm">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <span>Orders Temporarily Paused • Store Closed</span>
          </div>

          <h1 id="store-closed-title" className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Chandigarh University Campus Store
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Hostel delivery and order placement are currently paused. Please check our official campus announcement below:
          </p>
        </div>

        {/* Official Announcement Message Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-slate-900 border border-amber-500/30 shadow-inner space-y-2">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Campus Live Notice</span>
          </div>
          <p className="text-sm sm:text-base font-bold text-amber-100 leading-relaxed">
            {announcementText}
          </p>
        </div>

        {/* WhatsApp Official Community Link Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-slate-900 border border-emerald-500/30 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-400 uppercase tracking-wider">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Join Official WhatsApp Community</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Get immediate slot opening alerts, deadline file restocks, and emergency hostel drop announcements.
              </p>
            </div>
          </div>

          <a
            href={WHATSAPP_COMMUNITY_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-98 transition-all cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 fill-slate-950" />
            <span>Join CU Students WhatsApp Community</span>
            <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
          </a>
        </div>

        {/* 3 Student Helpline Numbers Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>Campus Student Helplines (Call or WhatsApp)</span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Available for urgent inquiries</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {HELPLINE_NUMBERS.map((helpline, idx) => (
              <div 
                key={helpline.phone}
                className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/40 transition-all flex flex-col justify-between space-y-2.5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-emerald-400 tracking-wider">
                      {helpline.label || `Line ${idx + 1}`}
                    </span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400/80" />
                  </div>
                  <p className="text-sm font-black text-white tracking-wide mt-1">
                    {helpline.phone}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80">
                  <a
                    href={`tel:${helpline.phone}`}
                    className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-[11px] font-bold text-center border border-slate-700/80 flex items-center justify-center gap-1 transition-colors"
                    title={`Call ${helpline.phone}`}
                  >
                    <Phone className="w-3 h-3 text-emerald-400" />
                    <span>Call</span>
                  </a>
                  <a
                    href={`https://wa.me/91${helpline.phone}?text=Hi%2C%20inquiry%20regarding%20Chandigarh%20University%20Stationery%20Store`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-[11px] font-bold text-center border border-emerald-500/30 flex items-center justify-center gap-1 transition-colors"
                    title={`WhatsApp ${helpline.phone}`}
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>Chat</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Navigation & Dismiss Actions */}
        <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <Link
            to="/orders"
            onClick={() => setIsDismissed(true)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-center gap-2 border border-slate-700 transition-colors"
          >
            <Package className="w-3.5 h-3.5 text-emerald-400" />
            <span>Track My Previous Orders</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white font-medium flex items-center justify-center gap-1.5 border border-slate-800/80 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Browse Products (Read-Only Mode)</span>
          </button>
        </div>

      </div>
    </div>
  );
}
