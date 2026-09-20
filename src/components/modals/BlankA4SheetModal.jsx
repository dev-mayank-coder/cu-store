import React, { useState } from 'react';
import { X, ShoppingBag, Check, Eye } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export default function BlankA4SheetModal({ isOpen, onClose, product }) {
  const { addToCart } = useCart();
  const [selectedPack, setSelectedPack] = useState("100 Sheets (Standard)");
  const [selectedHoles, setSelectedHoles] = useState("Pre-Punched 2-Hole");
  const [isAdded, setIsAdded] = useState(false);

  if (!isOpen || !product) return null;

  const handleAddToCart = () => {
    addToCart(product, {
      "Sheet Pack": selectedPack,
      "Hole Punching": selectedHoles
    }, 1);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
        
        {/* Left Side: Options & Customization */}
        <div className="w-full md:w-1/2 p-6 sm:p-8 overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wide bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
              Official CU Template Sheet
            </span>
          </div>

          <div>
            <h3 className="text-xl font-extrabold text-white leading-tight">
              {product.name}
            </h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Standard format sheets designed for assignment and lab submission across Chandigarh University engineering, science, and computer application departments.
            </p>
          </div>

          <div className="space-y-4 text-xs pt-2 border-t border-slate-800">
            <div>
              <label className="block text-slate-300 font-bold mb-2">Select Pack Size</label>
              <div className="grid grid-cols-2 gap-2">
                {["100 Sheets (Standard)", "50 Sheets (Mini Pack)", "200 Sheets (Sem Pack)"].map(pack => (
                  <button
                    key={pack}
                    type="button"
                    onClick={() => setSelectedPack(pack)}
                    className={`p-2.5 rounded-xl text-left border transition-all ${
                      selectedPack === pack
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {pack}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-2">Hole Punching Option</label>
              <div className="grid grid-cols-2 gap-2">
                {["Pre-Punched 2-Hole", "Plain Unpunched"].map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedHoles(opt)}
                    className={`p-2.5 rounded-xl text-left border transition-all ${
                      selectedHoles === opt
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-500 block">Student Price</span>
              <span className="text-2xl font-black text-white">₹{product.price}</span>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className={`px-5 py-3 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg active:scale-95 transition-all ${
                isAdded 
                  ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Added to Cart!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Hostel Cart</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Side: Exact Realistic A4 Paper Sheet Preview */}
        <div className="w-full md:w-1/2 p-6 sm:p-8 bg-slate-950 flex flex-col items-center justify-center relative select-none">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-900 border border-slate-800 transition-colors z-20"
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-[11px] text-slate-500 mb-2 font-mono flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-emerald-400" />
            <span>Live A4 Margin Sheet Preview</span>
          </span>

          {/* White Paper Simulation */}
          <div className="w-full max-w-xs aspect-[1/1.414] bg-white text-slate-900 p-5 rounded-lg shadow-2xl border border-slate-300 relative flex flex-col justify-between overflow-hidden">
            {/* 2-Hole Pre-Punched visualization if selected */}
            {selectedHoles.includes('Pre-Punched') && (
              <>
                <div className="absolute left-2.5 top-1/4 w-2 h-2 rounded-full bg-slate-900 shadow-inner" />
                <div className="absolute left-2.5 bottom-1/4 w-2 h-2 rounded-full bg-slate-900 shadow-inner" />
              </>
            )}

            {/* Left 25mm Red Margin Line */}
            <div className="absolute left-7 top-0 bottom-0 w-0.5 bg-red-400/80" />

            {/* Content inside margin */}
            <div className="pl-6 space-y-3">
              {/* Header Box */}
              <div className="border border-slate-400 p-1.5 rounded text-center">
                <p className="text-[8px] font-black text-red-900 uppercase tracking-wider">CHANDIGARH UNIVERSITY</p>
                <div className="grid grid-cols-2 text-[7px] text-slate-600 mt-1 border-t border-slate-300 pt-1">
                  <span>Exp No: _____</span>
                  <span>Date: __/__/20__</span>
                </div>
              </div>

              {/* Title & Page Header */}
              <div className="border-b border-slate-300 pb-1 flex justify-between text-[7px] text-slate-700 font-semibold">
                <span>Experiment Title: ____________________</span>
                <span>Page: ___</span>
              </div>

              {/* Faint Ruled Lines if ruled, or empty drawing canvas if plain */}
              {product.id.includes('ruled') ? (
                <div className="space-y-2 pt-2">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <div key={i} className="h-px w-full bg-sky-200" />
                  ))}
                </div>
              ) : (
                <div className="h-44 border border-dashed border-slate-200 rounded flex items-center justify-center text-[8px] text-slate-400 font-mono italic">
                  [ Blank Area for CAD Diagrams, Code & Circuit Schematics ]
                </div>
              )}
            </div>

            {/* Bottom Evaluation Block */}
            <div className="pl-6 border-t border-slate-300 pt-1.5 flex justify-between text-[7px] text-slate-600 font-medium">
              <span>Max Marks: [ 10 ]</span>
              <span>Marks Awarded: [ &nbsp;&nbsp;&nbsp; ]</span>
              <span>Faculty Sign: ________</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
