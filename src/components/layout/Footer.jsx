import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, MapPin, Clock, Phone, ShieldCheck, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 text-sm mt-12 sm:mt-20 pb-28 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 p-0.5">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                </div>
              </div>
              <span className="font-extrabold text-white text-base tracking-tight">CU Stationery Store</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Official university practical files, JK Copier blank A4 papers, and standardized margin sheets delivered directly to student hostel rooms at Chandigarh University.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg w-fit">
              <ShieldCheck className="w-4 h-4" />
              <span>100% CU Dept. Format Approved</span>
            </div>
          </div>

          {/* Quick Categories */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Stationery Sections</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/practical-files" className="hover:text-emerald-400 transition-colors">Official CU Practical Files</Link></li>
              <li><Link to="/blank-a4-sheets" className="hover:text-emerald-400 transition-colors">JK Copier A4 Paper Full Reams (500s)</Link></li>
              <li><Link to="/blank-a4-sheets" className="hover:text-emerald-400 transition-colors">Roommate Split Packs (250 Sheets)</Link></li>
              <li><Link to="/blank-a4-sheets" className="hover:text-emerald-400 transition-colors">Emergency Packs (10, 50, 100 Sheets)</Link></li>
            </ul>
          </div>

          {/* Delivery Hostels */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Hostel Delivery Coverage</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>Zakir A, B, C & D Hostels</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>NC 1 to NC 11 Hostels</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>Shivalik, Sukhna, Govind Hostels</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>Kalpana Chawla & Girls Towers</span>
              </li>
            </ul>
          </div>

          {/* Timings & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Hostel Timings & Help</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Daily: 8:00 AM – 12:30 AM (Midnight)</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>WhatsApp Helpline: +91 98765 43210</span>
              </div>
              <p className="text-[11px] text-slate-500 pt-2">
                Stationed at Block 1 Ground Floor Dispatch Desk, Chandigarh University
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800/80 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <div className="flex items-center gap-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-red-400 fill-red-400" />
            <span>for Chandigarh University Students</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/orders" className="hover:text-white">Track Order</Link>
            <span>•</span>
            <Link to="/manager" className="hover:text-white">Hostel Manager</Link>
            <span>•</span>
            <Link to="/admin" className="hover:text-white">Super Admin</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
