import React, { useState } from 'react';
import { 
  Sparkles, ShieldCheck, Check, ShoppingBag, 
  Clock, Award, CheckCircle2
} from 'lucide-react';
import PageNavButtons from '../../components/common/PageNavButtons';
import ProductImagePlaceholder from '../../components/cards/ProductImagePlaceholder';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductContext';
import { CLOUDINARY_ASSETS } from '../../utils/cloudinary';

export default function PracticalFilesPage() {
  const { addToCart } = useCart();
  const { products } = useProducts();

  // Find base practical file product (supports live superuser price modification)
  const baseProduct = products.find(p => p.id === 'cu-file-hardbound-gold' || p.category === 'practical-files') || {
    id: "cu-file-practical",
    name: "Practical File",
    price: 149,
    originalPrice: 199
  };

  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);

  const currentPrice = baseProduct.price;
  const originalPrice = baseProduct.originalPrice || Math.round(currentPrice * 1.35);

  const handleAddToCart = () => {
    const item = {
      id: baseProduct.id || 'cu-file-practical',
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
      
      {/* 1. Connected Nav Buttons */}
      <PageNavButtons />

      {/* 2. Top Header - Responsive Spacing */}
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
        <div className="bg-slate-900/90 backdrop-blur-2xl rounded-2xl sm:rounded-3xl border border-slate-800 hover:border-slate-700/80 shadow-2xl overflow-hidden transition-all duration-300">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 p-4 sm:p-10 lg:p-14">
            
            {/* Left 5 Columns: Authentic Photo Preview */}
            <div className="md:col-span-5 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3 text-xs sm:text-sm">
                  <span className="font-black text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                    Official CU Format
                  </span>
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    ★ 4.9 <span className="text-slate-500 text-xs">(1,420 orders)</span>
                  </span>
                </div>

                {/* 3:4 Aspect Ratio Visual Preview with authentic CU Practical File Photo */}
                <div className="rounded-3xl overflow-hidden shadow-2xl border border-slate-800 bg-slate-950">
                  <ProductImagePlaceholder
                    src={baseProduct.image || CLOUDINARY_ASSETS.practicalFile}
                    alt="Chandigarh University Practical File"
                    aspectRatio="3:4"
                    category="practical-files"
                    tag="CU Practical File"
                    badgeColor="emerald"
                    objectFit="cover"
                  />
                </div>
              </div>

              {/* Department Approval Checklist */}
              <div className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800/90 space-y-3 text-xs">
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
            <div className="md:col-span-7 flex flex-col justify-between space-y-8">
              
              <div className="space-y-6">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm text-emerald-400 font-bold mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>In Stock • Ready for Campus Hostel Dispatch</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
                    Practical File
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-300 mt-3">
                    Official Chandigarh University practical notebook featuring the signature red & white university design, embossed emblem, and experiment evaluation sheets. Fully approved for day-to-day coding, workshops, circuit labs, and final viva evaluations across all departments.
                  </p>
                </div>

                {/* Specification Highlights */}
                <div className="grid grid-cols-2 gap-2 sm:gap-3.5 pt-2">
                  <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Department Format</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5 sm:mt-1">All CU Branches</p>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Page Thickness</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5 sm:mt-1">80 GSM Bond Paper</p>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Ruling Layout</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5 sm:mt-1">One-Side Ruled / Index</p>
                  </div>
                  <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-950/80 border border-slate-800/80">
                    <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider font-semibold">Filing Standard</p>
                    <p className="text-xs sm:text-sm font-black text-white mt-0.5 sm:mt-1">Standard 25mm Margin</p>
                  </div>
                </div>

                {/* Free inclusions */}
                <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-xs sm:text-sm text-emerald-300 flex items-center gap-2.5 sm:gap-3">
                  <Sparkles className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-emerald-400 flex-shrink-0" />
                  <span>Includes free official university index sheet & faculty signature columns inside.</span>
                </div>
              </div>

              {/* Price & Add to Cart Bar */}
              <div className="pt-4 sm:pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
                <div>
                  <div className="flex items-baseline gap-2.5 sm:gap-3">
                    <span className="text-2xl sm:text-4xl font-black text-white">₹{currentPrice * quantity}</span>
                    <span className="text-sm sm:text-base text-slate-500 line-through">₹{originalPrice * quantity}</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-emerald-400 font-bold mt-0.5 sm:mt-1">
                    Save {Math.round(((originalPrice - currentPrice) / originalPrice) * 100)}% with student pricing
                  </p>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-4 w-full sm:w-auto">
                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-2 sm:gap-3 bg-slate-950 border border-slate-800 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="text-slate-400 hover:text-white font-black text-base px-1.5 cursor-pointer transition-colors"
                      title="Decrease quantity"
                    >
                      -
                    </button>
                    <span className="text-sm font-black text-white min-w-[20px] text-center">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(quantity + 1)}
                      className="text-slate-400 hover:text-white font-black text-base px-1.5 cursor-pointer transition-colors"
                      title="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  {/* Add to Cart Button */}
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className={`flex-1 sm:flex-initial px-4 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 sm:gap-2.5 cursor-pointer min-h-[46px] ${
                      isAdded
                        ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-500/25'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Added to Cart!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4.5 h-4.5" />
                        <span>Add Practical File to Cart</span>
                      </>
                    )}
                  </button>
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
            <p className="text-slate-400 text-[11px] sm:text-xs">Cashfree UPI, QR & Cards</p>
          </div>
        </div>
      </div>
    </div>
  );
}
