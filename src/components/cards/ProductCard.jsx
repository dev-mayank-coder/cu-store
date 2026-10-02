import React, { useState } from 'react';
import { Star, ShoppingBag, Check } from 'lucide-react';
import ProductImagePlaceholder from './ProductImagePlaceholder';
import { useCart } from '../../context/CartContext';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const [selectedOptions, setSelectedOptions] = useState(() => {
    const initial = {};
    if (product.options) {
      product.options.forEach(opt => {
        initial[opt.name] = opt.values[0];
      });
    }
    return initial;
  });
  const [isAdded, setIsAdded] = useState(false);

  const isOutOfStock = product.stock !== undefined && Number(product.stock) <= 0;
  const isPen = product.id?.startsWith('cu-pen') || product.category === 'essentials';

  const handleOptionChange = (optionName, val) => {
    setSelectedOptions(prev => ({ ...prev, [optionName]: val }));
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, selectedOptions, 1);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  const discountPercent = product.originalPrice 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="bg-slate-900/70 backdrop-blur-sm rounded-2xl border border-slate-800 hover:border-slate-700/80 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-950/20 flex flex-col h-full overflow-hidden group">
      {/* Product Image with exact Aspect Ratio */}
      <div className="p-2.5 sm:p-3 pb-0 relative">
        <ProductImagePlaceholder
          src={product.image}
          alt={product.name}
          aspectRatio={product.aspectRatio || "4:3"}
          category={product.category}
          tag={product.tag}
          badgeColor={product.badgeColor}
          badge={product.department !== "All Departments" ? product.department.split(' ')[0] : null}
        />
        {isOutOfStock && (
          <div className="absolute inset-x-2.5 sm:inset-x-3 top-2.5 sm:top-3 bottom-0 bg-slate-950/70 backdrop-blur-[2px] rounded-xl flex items-center justify-center z-10 pointer-events-none">
            <span className="bg-rose-500/90 text-white font-extrabold text-[11px] sm:text-xs px-3 py-1 rounded-full uppercase tracking-wider shadow-lg border border-rose-400/40">
              Not Available
            </span>
          </div>
        )}
      </div>

      {/* Body Content */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-grow justify-between space-y-2.5 sm:space-y-3">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] sm:text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                {product.department}
              </span>
              {isPen && (
                <span className="text-[10px] sm:text-[11px] font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                  Add-on Item
                </span>
              )}
              {isOutOfStock && (
                <span className="text-[10px] sm:text-[11px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                  Not Available
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-amber-400 font-semibold text-xs">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span>{product.rating}</span>
              <span className="text-slate-500 text-[10px]">({product.reviewsCount})</span>
            </div>
          </div>

          {/* Product Name */}
          <h3 className="font-bold text-white text-sm sm:text-base leading-snug group-hover:text-emerald-300 transition-colors line-clamp-2">
            {product.name}
          </h3>

          {/* Description */}
          <p className="text-xs text-slate-400 mt-1 sm:mt-1.5 line-clamp-2 leading-relaxed">
            {product.description}
          </p>

          {/* Dynamic Options (if any, like format or ruling type) */}
          {product.options && product.options.length > 0 && (
            <div className="mt-2.5 sm:mt-3 space-y-1.5 pt-2 border-t border-slate-800/80">
              {product.options.map(opt => (
                <div key={opt.name} className="text-xs">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium mb-1">
                    <span>{opt.name}:</span>
                    <span className="text-slate-200 font-bold">{selectedOptions[opt.name]}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {opt.values.map(val => {
                      const isSelected = selectedOptions[opt.name] === val;
                      return (
                        <button
                          type="button"
                          key={val}
                          onClick={() => handleOptionChange(opt.name, val)}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-all font-semibold active:scale-95 cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm ring-1 ring-emerald-500/30'
                              : 'bg-slate-800/70 text-slate-300 border border-slate-700/70 hover:text-white'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Price & Action */}
        <div className="pt-2.5 sm:pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1 sm:gap-1.5">
              <span className="text-lg sm:text-xl font-extrabold text-white">₹{product.price}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-[11px] sm:text-xs text-slate-500 line-through font-medium">₹{product.originalPrice}</span>
              )}
            </div>
            {isPen ? (
              <span className="text-[10px] text-amber-400 font-medium block truncate">
                Add-on • Min. 10 pens
              </span>
            ) : discountPercent > 0 ? (
              <span className="text-[10px] font-bold text-emerald-400 block truncate">
                Save {discountPercent}%
              </span>
            ) : null}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all shadow-md min-h-[40px] shrink-0 ${
              isOutOfStock
                ? 'bg-slate-800/90 text-slate-500 border border-slate-700/60 cursor-not-allowed'
                : isAdded
                  ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30 active:scale-95 cursor-pointer'
                  : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-500/30 active:scale-95 cursor-pointer'
            }`}
          >
            {isOutOfStock ? (
              <span>Not Available</span>
            ) : isAdded ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Added!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
