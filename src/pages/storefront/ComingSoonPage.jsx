import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Printer, Package, Sparkles, Clock, CheckCircle2, 
  ArrowRight, Users, ExternalLink, ShieldCheck 
} from 'lucide-react';
import { WHATSAPP_COMMUNITY_LINK } from '../../utils/constants';

export default function ComingSoonPage({ type = 'printx' }) {
  const isPrintX = type === 'printx';

  const config = isPrintX
    ? {
        name: "PrintX",
        tagline: "High-Speed Campus Hostel Printing & Document Binding",
        icon: Printer,
        description: "On-demand hostel document printing, lab manual printouts, spiral binding, and project reports delivered directly to your room at Chandigarh University.",
        features: [
          { title: "Direct PDF & File Upload", desc: "Send files directly from WhatsApp or browser" },
          { title: "Spiral & Hardbound Binding", desc: "Viva-ready formatting for all CU engineering departments" },
          { title: "Fast Hostel Room Drops", desc: "Delivered straight to Zakir & NC hostel blocks" },
          { title: "B&W and Color Printing", desc: "Crisp 75 GSM paper with sharp, high-opacity output" },
        ],
      }
    : {
        name: "Essentials",
        tagline: "Student Daily Supplies & Campus Hostel Essentials",
        icon: Package,
        description: "Daily hostel student stationery, pens, notebooks, sticky notes, calculators, and exam essentials delivered directly to your room at Chandigarh University.",
        features: [
          { title: "Exam & Viva Kits", desc: "Gel pens, highlighters, scales, and scientific calculators" },
          { title: "Lab & Project Accessories", desc: "Graph sheets, tracing paper, file tags & report covers" },
          { title: "Quick Hostel Drops", desc: "Emergency late-night delivery to your hostel room" },
          { title: "Affordable Student Pricing", desc: "Genuine quality supplies at fair campus student prices" },
        ],
      };

  const IconComponent = config.icon;

  return (
    <div className="pt-4 sm:pt-12 pb-32 sm:pb-28 space-y-6 sm:space-y-10">
      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4 sm:space-y-6">
        
        {/* Top Announcement Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs sm:text-sm font-black shadow-glow-emerald tracking-wide">
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
          <span>Chandigarh University Hostel Express</span>
        </div>

        {/* Section Heading */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white">
          {config.name}
        </h1>

        {/* Big Prominent COMING SOON Banner */}
        <div className="inline-flex items-center gap-2.5 px-6 py-2 rounded-2xl bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-teal-500/20 border-2 border-emerald-500/40 text-emerald-300 font-black text-sm sm:text-lg tracking-widest uppercase shadow-lg shadow-emerald-500/10 animate-pulse">
          <Clock className="w-5 h-5 text-emerald-400" />
          <span>COMING SOON</span>
        </div>

        <p className="text-xs sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          {config.description}
        </p>

        {/* Feature Preview Card */}
        <div className="mt-8 bg-slate-900/90 backdrop-blur-2xl rounded-3xl border border-slate-800 p-6 sm:p-10 shadow-2xl text-left space-y-6">
          <div className="flex items-center gap-4 border-b border-slate-800/80 pb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shrink-0 shadow-lg shadow-emerald-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <IconComponent className="w-7 h-7 text-emerald-400" />
              </div>
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white">{config.tagline}</h2>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                In Development • Launching Soon for CU Students
              </span>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {config.features.map((feat, idx) => (
              <div 
                key={idx}
                className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/90 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-white">{feat.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Call to Actions */}
          <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <a
              href={WHATSAPP_COMMUNITY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
            >
              <Users className="w-4 h-4 stroke-[2.5]" />
              <span>Get Notified on Launch (WhatsApp Community)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <Link
              to="/practical-files"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm border border-slate-700 transition-all"
            >
              <span>Browse Practical Files</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Quality Guarantee Note */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500/70" />
          <span>Chandigarh University Hostel Express Fulfillment Guarantee</span>
        </div>

      </div>
    </div>
  );
}
