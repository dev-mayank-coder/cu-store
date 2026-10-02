import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, ShieldCheck, Check, ShoppingBag, 
  Clock, Award, CheckCircle2, RotateCw, AlertCircle,
  Package, ArrowRight
} from 'lucide-react';
import ProductImagePlaceholder from '../../components/cards/ProductImagePlaceholder';
import ProductCard from '../../components/cards/ProductCard';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductContext';
import { CLOUDINARY_ASSETS } from '../../utils/cloudinary';

export default function PracticalFilesPage() {
  const { addToCart } = useCart();
  const { products } = useProducts();
  const essentialPens = products.filter(p => p.id === 'cu-pen-hauser-xo' || p.id === 'cu-pen-elkos-10');

  // Find base practical file product from catalog
  const baseProduct = products.find(p => p.id === 'cu-file-hardbound-gold' || p.category === 'practical-files') || {
    id: "cu-file-hardbound-gold",
    name: "Practical File",
    price: 40,
    originalPrice: 60
  };

  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [isBook3DRotated, setIsBook3DRotated] = useState(false);

  const isOutOfStock = baseProduct.stock !== undefined && Number(baseProduct.stock) <= 0;
  const currentPrice = baseProduct.price;
  const originalPrice = baseProduct.originalPrice || Math.round(currentPrice * 1.35);

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const item = {
      id: baseProduct.id || 'cu-file-hardbound-gold',
      name: "Practical File",
      price: currentPrice,
      originalPrice: originalPrice,
      category: "practical-files",
      aspectRatio: "3:4",
      image: baseProduct.image || CLOUDINARY_ASSETS.practicalFile,
      department: "All Departments"
    };

    addToCart(item, {}, quantity);

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  return (
    <div className="pt-4 sm:pt-12 pb-32 sm:pb-28 space-y-6 sm:space-y-12">
      {/* Top Header - Responsive Spacing */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2.5 sm:space-y-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] sm:text-sm font-black shadow-glow-emerald tracking-wide">
          <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Chandigarh University Department Submission Standard</span>
        </div>
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white">
          Practical File
        </h1>
        <p className="text-xs sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Official Chandigarh University submission practical notebook featuring signature red & white university design, embossed crest, and 80 GSM bleed-resistant bond sheets with official 25mm filing margins.
        </p>
      </div>

      {/* 3. THE NORMAL PRACTICAL FILE CARD - Spacious & Premium */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="bg-slate-900/90 backdrop-blur-2xl rounded-2xl sm:rounded-3xl border border-slate-800 hover:border-slate-700/80 shadow-2xl transition-all duration-300">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 p-3.5 sm:p-8 lg:p-12">
            
            {/* Left 5 Columns: 3D Interactive Notebook Preview */}
            <div className="md:col-span-5 flex flex-col justify-between space-y-4 sm:space-y-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3 text-xs sm:text-sm">
                  <span className="font-black text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                    Official CU Format
                  </span>
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    ★ 4.9 <span className="text-slate-500 text-xs">(1,420 orders)</span>
                  </span>
                </div>

                {/* 3D Interactive Notebook Stage - High Visibility */}
                <div className="relative rounded-2xl sm:rounded-3xl border border-slate-800/90 bg-gradient-to-b from-slate-900/95 via-slate-950 to-slate-900/95 py-8 sm:py-10 px-3 flex flex-col items-center justify-center overflow-visible shadow-2xl">
                  {/* Subtle emerald spotlight to make the notebook pop against the dark backdrop */}
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(16,185,129,0.18),transparent_65%)] pointer-events-none rounded-2xl sm:rounded-3xl" />

                  <div className="book-3d-stage w-full">
                    <div 
                      className={`book-3d ${isBook3DRotated ? 'is-rotated' : ''}`}
                      onClick={() => setIsBook3DRotated(prev => !prev)}
                      title="Tap or hover to inspect 3D university spine"
                    >
                      {/* Front Cover Layer */}
                      <div className="front">
                        <div className="cover">
                          <img 
                            src={baseProduct.image || CLOUDINARY_ASSETS.practicalFile}
                            alt="Chandigarh University Official Practical File"
                            className="w-full h-full object-cover"
                            loading="eager"
                          />
                        </div>
                      </div>
                      
                      {/* Left Spine Layer */}
                      <div className="left-side">
                        <h2>
                          <span>CHANDIGARH UNIVERSITY</span>
                          <span>PRACTICAL FILE</span>
                        </h2>
                      </div>
                    </div>
                  </div>

                  {/* 3D Interactive Prompt / Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setIsBook3DRotated(prev => !prev)}
                    className="mt-5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-900/95 border border-slate-700/90 hover:border-emerald-500/50 text-[11px] font-bold text-slate-300 hover:text-emerald-300 transition-all cursor-pointer shadow-md active:scale-95"
                  >
                    <RotateCw className={`w-3.5 h-3.5 text-emerald-400 transition-transform duration-500 ${isBook3DRotated ? 'rotate-180' : ''}`} />
                    <span>{isBook3DRotated ? 'Reset to Front View' : '3D View • Tap to inspect spine'}</span>
                  </button>
                </div>
              </div>

              {/* Department Approval Checklist (Desktop view) */}
              <div className="hidden md:block p-5 rounded-2xl bg-slate-950/90 border border-slate-800/90 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <ShieldCheck className="w-4.5 h-4.5" />
                  <span>CU Department Guaranteed</span>
                </div>
                <ul className="space-y-1.5 text-slate-300 text-xs">
                  <li className="flex items-center gap-2">• 25mm left margin for lace folder filing</li>
                  <li className="flex items-center gap-2">• 80 GSM bleed-resistant bond paper</li>
                  <li className="flex items-center gap-2">• Pre-printed experiment log & index table</li>
                  <li className="flex items-center gap-2">• Verified by UIE, UIAHS, and UIAS faculties</li>
                </ul>
              </div>
            </div>

            {/* Right 7 Columns: Product Details & Purchase */}
            <div className="md:col-span-7 flex flex-col justify-between space-y-5 sm:space-y-8">
              
              <div className="space-y-4 sm:space-y-6">
                <div>
                  <div className={`inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-bold mb-1.5 sm:mb-2 ${
                    isOutOfStock ? 'text-rose-400' : 'text-emerald-400'
                  }`}>
                    {isOutOfStock ? (
                      <>
                        <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span>Not Available • Temporarily Out of Stock</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span>In Stock • Ready for Campus Hostel Dispatch</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight">
                    Practical File
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-300 mt-2 sm:mt-3">
                    Official Chandigarh University practical notebook featuring the signature red & white university design, embossed emblem, and experiment evaluation sheets. Fully approved for day-to-day coding, workshops, circuit labs, and final viva evaluations across all departments.
                  </p>
                </div>

                {/* Price & Add to Cart Bar - High Priority on Mobile */}
                <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-950/90 border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 shadow-inner">
                  <div>
                    <div className="flex items-baseline gap-2 sm:gap-3">
                      <span className="text-2xl sm:text-4xl font-black text-white">₹{currentPrice * quantity}</span>
                      <span className="text-xs sm:text-base text-slate-500 line-through">₹{originalPrice * quantity}</span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-emerald-400 font-bold mt-0.5">
                      Save {Math.round(((originalPrice - currentPrice) / originalPrice) * 100)}% with student pricing
                    </p>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    {/* Quantity Stepper */}
                    {!isOutOfStock && (
                      <div className="flex items-center gap-2 sm:gap-3 bg-slate-900 border border-slate-700/80 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="text-slate-400 hover:text-white font-black text-base px-1 cursor-pointer transition-colors"
                          title="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="text-xs sm:text-sm font-black text-white min-w-[20px] text-center">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(quantity + 1)}
                          className="text-slate-400 hover:text-white font-black text-base px-1 cursor-pointer transition-colors"
                          title="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                    )}

                    {/* Add to Cart Button */}
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={handleAddToCart}
                      className={`flex-1 sm:flex-initial px-4 sm:px-8 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm shadow-xl transition-all flex items-center justify-center gap-2 min-h-[44px] ${
                        isOutOfStock
                          ? 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed shadow-none'
                          : isAdded
                            ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30 active:scale-95 cursor-pointer'
                            : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-500/25 active:scale-95 cursor-pointer'
                      }`}
                    >
                      {isOutOfStock ? (
                        <span>Not Available</span>
                      ) : isAdded ? (
                        <>
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>Added to Cart!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Specification Highlights */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-1">
                  <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Department Format</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5">All CU Branches</p>
                  </div>
                  <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Page Thickness</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5">80 GSM Bond Paper</p>
                  </div>
                  <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Ruling Layout</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5">One-Side Ruled / Index</p>
                  </div>
                  <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Filing Standard</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5">Standard 25mm Margin</p>
                  </div>
                </div>

                {/* Free inclusions */}
                <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-xs sm:text-sm text-emerald-300 flex items-center gap-2 sm:gap-2.5">
                  <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Includes free official university index sheet & faculty signature columns.</span>
                </div>

                {/* Department Approval Checklist (Mobile only) */}
                <div className="md:hidden p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                    <ShieldCheck className="w-4 h-4" />
                    <span>CU Department Guaranteed</span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-300 text-[11px]">
                    <li className="flex items-center gap-1.5">• 25mm left margin for lace folder filing</li>
                    <li className="flex items-center gap-1.5">• 80 GSM bleed-resistant bond paper</li>
                    <li className="flex items-center gap-1.5">• Pre-printed experiment log & index table</li>
                    <li className="flex items-center gap-1.5">• Verified by UIE, UIAHS, UIAS faculties</li>
                  </ul>
                </div>
              </div>

            </div>

          </div>
        </div>
      </div>

      {/* Delivery Highlights - Responsive Spacing */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5 text-xs sm:text-sm">
        <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-3 sm:gap-3.5">
          <div className="p-2 sm:p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
            <Clock className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
          <div>
            <p className="font-bold text-white">Delivered in 35 Mins</p>
            <p className="text-slate-400 text-[11px] sm:text-xs">Direct to Zakir & NC rooms</p>
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-3 sm:gap-3.5">
          <div className="p-2 sm:p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
            <Award className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
          <div>
            <p className="font-bold text-white">Lab Viva Ready</p>
            <p className="text-slate-400 text-[11px] sm:text-xs">Free assignment front page inside</p>
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center gap-3 sm:gap-3.5">
          <div className="p-2 sm:p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
            <ShieldCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
          </div>
          <div>
            <p className="font-bold text-white">Instant Online Payment</p>
            <p className="text-slate-400 text-[11px] sm:text-xs">Razorpay UPI, QR & Cards</p>
          </div>
        </div>
      </div>

      {/* Campus Essentials & Exam Pens Section */}
      {essentialPens.length > 0 && (
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-3.5 sm:space-y-4 pt-3 sm:pt-6">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5 sm:pb-3">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <Package className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
              <div>
                <h2 className="text-sm sm:text-xl font-black text-white">Campus Essentials & Exam Pens</h2>
                <p className="text-[10px] sm:text-xs text-slate-400">Exam-approved ball pens delivered straight to your hostel room</p>
              </div>
            </div>
            <Link
              to="/essentials"
              className="text-xs sm:text-sm font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors px-2.5 py-1.5 sm:px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            {essentialPens.map(pen => (
              <ProductCard key={pen.id} product={pen} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
