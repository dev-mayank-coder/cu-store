import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, MapPin, Clock, ShieldCheck, Heart, Users, ExternalLink } from 'lucide-react';
import { WHATSAPP_COMMUNITY_LINK } from '../../utils/constants';

export default function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 text-sm mt-12 sm:mt-20 pb-28 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          {/* Brand - Span 2 on mobile */}
          <div className="col-span-2 md:col-span-1 space-y-3 sm:space-y-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 p-0.5">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                </div>
              </div>
              <span className="font-extrabold text-white text-sm sm:text-base tracking-tight">CU Stationery Store</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Official university practical files, JK Copier blank A4 papers, and standardized margin sheets delivered directly to student hostel rooms at Chandigarh University.
            </p>
            <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg w-fit">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>100% CU Dept. Format Approved</span>
            </div>
          </div>

          {/* Quick Categories */}
          <div className="space-y-2.5 sm:space-y-3">
            <h4 className="text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider">Stationery Sections</h4>
            <ul className="space-y-1.5 sm:space-y-2 text-xs">
              <li><Link to="/practical-files" className="hover:text-emerald-400 transition-colors">Practical Files</Link></li>
              <li><Link to="/blank-a4-sheets" className="hover:text-emerald-400 transition-colors">A4 Paper Reams</Link></li>
              <li><Link to="/printx" className="hover:text-emerald-400 transition-colors">PrintX (Soon)</Link></li>
              <li><Link to="/essentials" className="hover:text-emerald-400 transition-colors">Essentials (Soon)</Link></li>
            </ul>
          </div>

          {/* Delivery Hostels */}
          <div className="space-y-2.5 sm:space-y-3">
            <h4 className="text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider">Hostel Drops</h4>
            <ul className="space-y-1.5 sm:space-y-2 text-xs">
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                <span>Zakir A, B, C, D</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                <span>NC 1 to NC 11</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                <span>Shivalik, Sukhna</span>
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                <span>Girls Hostels</span>
              </li>
            </ul>
          </div>

          {/* Timings & Support */}
          <div className="col-span-2 md:col-span-1 space-y-2.5 sm:space-y-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-800/60">
            <h4 className="text-[11px] sm:text-xs font-bold text-white uppercase tracking-wider">Support & Community</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Daily: 8:00 AM – 12:30 AM</span>
              </div>

              <div className="pt-1">
                <a
                  href={WHATSAPP_COMMUNITY_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all shadow-sm"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Join WhatsApp Community</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800/80 mt-8 pt-5 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
          <div className="flex items-center gap-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-red-400 fill-red-400" />
            <span>for Chandigarh University Students</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/orders" className="hover:text-white transition-colors">Track Order</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
