import React, { useState, useEffect, useRef } from 'react';
import { FileText, Package, Layers, Sparkles, PenTool, Image as ImageIcon } from 'lucide-react';

export default function ProductImagePlaceholder({ 
  src, 
  alt, 
  aspectRatio = "4:3", 
  category = "practical-files",
  badge,
  badgeColor = "emerald",
  tag,
  objectFit = "cover"
}) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setImageLoaded(false);
    setImageError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, [src]);

  // Aspect ratio class mapping
  const aspectClass = aspectRatio === "1:1" 
    ? "aspect-square" 
    : aspectRatio === "16:9" 
    ? "aspect-video" 
    : aspectRatio === "3:4"
    ? "aspect-[3/4]"
    : aspectRatio === "4:5"
    ? "aspect-[4/5]"
    : "aspect-[4/3]";

  // Badge color mapping
  const badgeClasses = {
    emerald: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    blue: "bg-sky-500/20 text-sky-400 border-sky-500/30",
    purple: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    amber: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  }[badgeColor] || "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";

  return (
    <div className={`relative w-full ${aspectClass} overflow-hidden rounded-xl bg-slate-900/90 border border-slate-800/80 group`}>
      {/* If real image provided and hasn't errored */}
      {src && !imageError ? (
        <img
          ref={(el) => {
            imgRef.current = el;
            if (el && el.complete && el.naturalWidth > 0 && !imageLoaded) {
              setImageLoaded(true);
            }
          }}
          src={src}
          alt={alt || "Product image"}
          loading="eager"
          decoding="async"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          className={`w-full h-full ${objectFit === 'contain' ? 'object-contain bg-slate-950 p-1' : 'object-cover object-center'} transition-transform duration-500 group-hover:scale-105 ${
            imageLoaded ? 'opacity-100' : 'opacity-90'
          }`}
        />
      ) : null}

      {/* Subtle shimmer skeleton while image bytes load */}
      {src && !imageError && !imageLoaded && (
        <div className="absolute inset-0 bg-slate-800/40 animate-pulse pointer-events-none" />
      )}

      {/* Bespoke Styled Vector Fallback Graphic (ONLY if no src or image genuinely errored) */}
      {(!src || imageError) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-800/60 via-slate-900 to-slate-950">
          {/* Subtle grid pattern background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293715_1px,transparent_1px),linear-gradient(to_bottom,#1f293715_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

          {/* Category specific graphic */}
          {category === 'practical-files' && (
            <div className="relative z-10 flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
              {/* Notebook / File Visual */}
              <div className="w-24 h-32 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-r-lg rounded-l-sm border border-amber-500/30 shadow-2xl relative flex flex-col justify-between p-2">
                {/* Gold Spine line */}
                <div className="absolute left-1.5 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400/80 via-amber-200/90 to-amber-500/80 rounded" />
                {/* CU Crest simulation */}
                <div className="mt-2 text-center">
                  <div className="inline-block p-1 rounded border border-amber-400/40 bg-amber-400/10">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  </div>
                  <p className="text-[8px] font-bold tracking-wider text-amber-300 uppercase mt-1">CU LAB FILE</p>
                </div>
                {/* Ruled lines indication */}
                <div className="space-y-1 px-1">
                  <div className="h-0.5 w-full bg-slate-700/60 rounded" />
                  <div className="h-0.5 w-4/5 bg-slate-700/60 rounded" />
                  <div className="h-0.5 w-3/4 bg-slate-700/60 rounded" />
                </div>
                {/* Bottom label */}
                <div className="h-3 bg-slate-800/80 border border-slate-700 rounded px-1 flex items-center justify-between">
                  <span className="text-[7px] text-slate-400 font-mono">SEMESTER LAB</span>
                </div>
              </div>
            </div>
          )}

          {category === 'a4-paper' && (
            <div className="relative z-10 flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
              {/* Paper Ream Visual */}
              <div className="relative w-28 h-24">
                <div className="absolute inset-0 bg-slate-700/40 rounded border border-slate-600/40 transform translate-y-2 translate-x-1" />
                <div className="absolute inset-0 bg-slate-850 rounded border border-slate-600/60 transform translate-y-1" />
                <div className="absolute inset-0 bg-gradient-to-br from-red-600/30 via-slate-800 to-slate-900 rounded border border-red-500/40 p-2 flex flex-col justify-between shadow-xl">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-black tracking-widest text-red-400">JK COPIER</span>
                    <span className="text-[8px] font-semibold text-slate-300 bg-red-950/70 px-1 rounded border border-red-500/30">75 GSM</span>
                  </div>
                  <div className="flex justify-center">
                    <Layers className="w-6 h-6 text-slate-300 opacity-60" />
                  </div>
                  <div className="text-[8px] text-amber-300 text-center font-bold font-mono tracking-wider truncate px-1">
                    {tag ? tag.toUpperCase() : "PREMIUM A4"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {category === 'combo-packs' && (
            <div className="relative z-10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
              <div className="p-4 rounded-xl bg-gradient-to-tr from-emerald-500/10 to-indigo-500/10 border border-emerald-500/30 shadow-xl flex items-center gap-2">
                <Package className="w-8 h-8 text-emerald-400" />
                <div className="text-left">
                  <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-wide">HOSTEL COMBO</p>
                  <p className="text-[9px] text-slate-400">All-in-one Kit</p>
                </div>
              </div>
            </div>
          )}

          {(category === 'stationery' || category === 'essentials') && (
            <div className="relative z-10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
              <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 shadow-xl flex items-center gap-2.5">
                <PenTool className="w-8 h-8 text-sky-400" />
                <div className="text-left">
                  <p className="text-[10px] font-bold text-sky-300 uppercase tracking-wide">CAMPUS STATIONERY</p>
                  <p className="text-[9px] text-slate-400">Exam & Daily Pens</p>
                </div>
              </div>
            </div>
          )}

          {/* Placeholder indicator label */}
          <div className="mt-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/80 border border-slate-700/60 backdrop-blur-md">
            <ImageIcon className="w-3 h-3 text-slate-400" />
            <span className="text-[10px] font-medium text-slate-300 tracking-tight">
              Aspect Ratio {aspectRatio}
            </span>
          </div>
        </div>
      )}

      {/* Floating Badges */}
      {tag && (
        <div className="absolute top-2.5 left-2.5 z-20">
          <span className={`px-2.5 py-1 text-[11px] font-semibold tracking-wide rounded-md border backdrop-blur-md shadow-lg ${badgeClasses}`}>
            {tag}
          </span>
        </div>
      )}

      {badge && (
        <div className="absolute top-2.5 right-2.5 z-20">
          <span className="px-2 py-0.5 text-[10px] font-medium tracking-wide rounded bg-slate-900/80 text-slate-300 border border-slate-700/60 backdrop-blur-md">
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}
