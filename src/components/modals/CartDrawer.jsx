import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, 
  Truck, Sparkles, MapPin, AlertCircle 
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useProducts } from '../../context/ProductContext';
import { CU_HOSTELS, WHATSAPP_COMMUNITY_LINK } from '../../utils/constants';
import ProductImagePlaceholder from '../cards/ProductImagePlaceholder';
import { prewarmBackend } from '../../utils/api';

export default function CartDrawer() {
  const { 
    cart, 
    isCartOpen, 
    setIsCartOpen, 
    updateQuantity, 
    removeFromCart, 
    getSubtotal, 
    getSavings,
    getDeliveryFee,
    getTotal,
    deliveryInfo,
    setDeliveryInfo,
    getHostelBlockCode,
    storeSettings,
    addToCart,
    isPenOnlyCart,
    isPenItem,
    getPenCount
  } = useCart();
  const { products } = useProducts();

  const navigate = useNavigate();
  const [validationError, setValidationError] = useState('');
  const [selectedAddonColors, setSelectedAddonColors] = useState({});

  if (!isCartOpen) return null;

  const isStoreOpen = storeSettings?.isOpen !== false;
  const penOnly = isPenOnlyCart();
  const currentPenCount = getPenCount ? getPenCount() : 0;
  const pensNeededFor10 = Math.max(1, 10 - currentPenCount);
  const firstPenInCart = cart.find(isPenItem);
  const subtotal = getSubtotal();

  // Priority add-on recommendations:
  // #1 Priority is Hauser XO. If Hauser is not present (out of stock/already in cart), fallback to Elkos.
  const hauserPen = (products || []).find(p => p.id === 'cu-pen-hauser-xo');
  const elkosPen = (products || []).find(p => p.id === 'cu-pen-elkos-10');

  const isHauserAvailable = hauserPen && 
    (hauserPen.stock === undefined || Number(hauserPen.stock) > 0) && 
    !cart.some(item => item.id === hauserPen.id);

  const isElkosAvailable = elkosPen && 
    (elkosPen.stock === undefined || Number(elkosPen.stock) > 0) && 
    !cart.some(item => item.id === elkosPen.id);

  const addonSuggestions = isHauserAvailable 
    ? [hauserPen, isElkosAvailable ? elkosPen : null].filter(Boolean)
    : (isElkosAvailable ? [elkosPen] : []);
  const savings = getSavings();
  const deliveryFee = getDeliveryFee();
  const total = getTotal();

  const handleCheckout = () => {
    if (!isStoreOpen) {
      setValidationError("Store is currently paused by campus administration. Orders will resume shortly.");
      return;
    }
    if (penOnly) {
      setValidationError("Pens cannot be delivered individually unless ordering at least 10 pens. Please add a Practical File, A4 Paper, or reach 10 pens.");
      return;
    }
    if (!deliveryInfo.hostel || !deliveryInfo.hostel.trim()) {
      setValidationError("Please select your hostel block (Required *)");
      return;
    }
    if (!deliveryInfo.roomNumber || !deliveryInfo.roomNumber.trim()) {
      setValidationError("Please enter your hostel room number (Required *)");
      return;
    }
    setValidationError('');
    prewarmBackend();
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        onClick={() => setIsCartOpen(false)}
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity cursor-pointer"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10 w-full justify-end">
        <div className="w-full sm:w-[440px] max-w-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col h-[100dvh]">
          
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Your Campus Cart</h2>
                <p className="text-xs text-slate-400">
                  {deliveryInfo.hostel ? (
                    <span>
                      Drop: <span className="text-emerald-400 font-semibold">{deliveryInfo.hostel}</span>
                      {deliveryInfo.roomNumber ? ` • Room #${deliveryInfo.roomNumber}` : ''}
                    </span>
                  ) : (
                    <span className="text-amber-400 font-medium">Select hostel below (Required *)</span>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Savings Callout */}
          {savings > 0 && (
            <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-4 py-2 flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Saving ₹{savings} with Chandigarh University student rates!</span>
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-slate-800/80 flex items-center justify-center text-slate-500">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white">Your cart is empty</h3>
                <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                  Add practical files or blank A4 paper packs to get them delivered to your hostel room.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="mt-2 px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Browse Store
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div 
                  key={item.cartItemId} 
                  className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex gap-3.5 items-center hover:border-slate-700 transition-colors"
                >
                  {/* Thumbnail */}
                  <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
                    <ProductImagePlaceholder
                      src={item.image}
                      alt={item.name}
                      aspectRatio="1:1"
                      category={item.category}
                      objectFit="cover"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                      {isPenItem(item) && (
                        <span className="text-[9px] font-bold text-amber-400 bg-amber-500/15 px-1.5 py-0.2 rounded border border-amber-500/30">
                          Add-on
                        </span>
                      )}
                    </div>
                    
                    {/* Selected Options tags */}
                    {item.selectedOptions && Object.keys(item.selectedOptions).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {Object.entries(item.selectedOptions).map(([k, v]) => (
                          <span key={k} className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700/60">
                            {v}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="flex items-center gap-1.5 font-bold text-sm text-white">
                        <span>₹{item.price * item.quantity}</span>
                        {item.quantity > 1 && (
                          <span className="text-[10px] text-slate-500 font-normal">
                            (₹{item.price} each)
                          </span>
                        )}
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                          className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-white min-w-[14px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                          className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.cartItemId)}
                    className="text-slate-500 hover:text-rose-400 p-1.5 transition-colors self-start cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}

            {/* Add-on Essentials Suggestions */}
            {cart.length > 0 && !penOnly && addonSuggestions.length > 0 && (
              <div className="pt-2">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Recommended Add-ons</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Exam Stationery
                    </span>
                  </div>

                  <div className="space-y-2">
                    {addonSuggestions.map(addon => {
                      const colorOptions = addon.options?.find(o => o.name === 'Color')?.values;
                      const currentColor = selectedAddonColors[addon.id] || (colorOptions ? colorOptions[0] : null);

                      return (
                        <div 
                          key={addon.id} 
                          className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 transition-all"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img 
                              src={addon.image} 
                              alt={addon.name} 
                              className="w-11 h-11 rounded-xl object-cover bg-slate-950 border border-slate-800 shrink-0" 
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">{addon.name}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs font-black text-emerald-400">₹{addon.price}</span>
                                {colorOptions && colorOptions.length > 1 && (
                                  <div className="flex items-center gap-1">
                                    {colorOptions.map(c => (
                                      <button
                                        type="button"
                                        key={c}
                                        onClick={() => setSelectedAddonColors(prev => ({ ...prev, [addon.id]: c }))}
                                        className={`text-[9px] px-1.5 py-0.2 rounded font-semibold border transition-all cursor-pointer ${
                                          currentColor === c 
                                            ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/40 shadow-sm' 
                                            : 'bg-slate-800 text-slate-400 border-slate-700/70 hover:text-white'
                                        }`}
                                      >
                                        {c}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const opts = currentColor ? { Color: currentColor } : {};
                              addToCart(addon, opts, 1);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0 flex items-center gap-1 shadow-sm"
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span>Add</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Hostel Delivery Menu & Checkout Footer */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950 space-y-3.5">
              
              {/* Hostel Selection (Required *) */}
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Hostel Delivery Address</span>
                    <span className="text-rose-500 font-black text-sm">*</span>
                  </div>
                  <span className="text-[10px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/30">
                    Required *
                  </span>
                </div>

                {validationError && (
                  <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                    <span>{validationError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  {/* Hostel Dropdown Menu */}
                  <div className="sm:col-span-8">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Hostel <span className="text-rose-400 font-black">*</span>
                    </label>
                    <select
                      value={deliveryInfo.hostel}
                      onChange={(e) => {
                        setDeliveryInfo(prev => ({ ...prev, hostel: e.target.value }));
                        setValidationError('');
                      }}
                      className={`w-full bg-slate-950 border ${
                        validationError && !deliveryInfo.hostel ? 'border-rose-500 ring-1 ring-rose-500' : 'border-slate-800'
                      } focus:border-emerald-500 rounded-xl px-3 py-2.5 sm:py-2 text-base sm:text-xs text-white outline-none cursor-pointer`}
                      required
                    >
                      <option value="">-- Choose Hostel * --</option>
                      {CU_HOSTELS.map(group => {
                        const filteredItems = group.items.filter(
                          hostel => !['NC 7', 'NC 8', 'NC 9', 'NC 10'].includes(hostel)
                        );
                        return (
                          <optgroup key={group.category} label={group.category} className="bg-slate-900 text-slate-400 font-bold">
                            {filteredItems.map(hostel => (
                              <option key={hostel} value={hostel} className="bg-slate-950 text-white font-normal">
                                {hostel}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                    </select>
                  </div>

                  {/* Room Number */}
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Room <span className="text-rose-400 font-black">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 404"
                      value={deliveryInfo.roomNumber}
                      onChange={(e) => {
                        setDeliveryInfo(prev => ({ ...prev, roomNumber: e.target.value }));
                        setValidationError('');
                      }}
                      className={`w-full bg-slate-950 border ${
                        validationError && !deliveryInfo.roomNumber ? 'border-rose-500 ring-1 ring-rose-500' : 'border-slate-800'
                      } focus:border-emerald-500 rounded-xl px-3 py-2.5 sm:py-2 text-base sm:text-xs text-white outline-none`}
                      required
                    />
                  </div>
                </div>

              </div>

              {/* Subtotal & Total Amount */}
              <div className="space-y-1.5 text-xs text-slate-400 pt-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-200">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800">
                  <span>Total Amount</span>
                  <span className="text-emerald-400 text-base font-black">₹{total}</span>
                </div>
              </div>

              {/* Pen-Only Add-on Warning */}
              {penOnly && (
                <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs space-y-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-amber-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Order Minimum Requirement</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    Pens cannot be delivered individually unless ordering a minimum of <strong>10 pens</strong> (current: <span className="text-amber-400 font-bold">{currentPenCount}/10</span>). Add a Practical File or reach 10 pens to checkout.
                  </p>
                  <div className="space-y-2 pt-0.5">
                    {/* 1. Highlighted Practical File (Primary CTA, No Price) */}
                    <button
                      type="button"
                      onClick={() => {
                        addToCart({
                          id: 'cu-file-hardbound-gold',
                          name: 'Practical File',
                          price: 40,
                          originalPrice: 60,
                          category: 'practical-files',
                          aspectRatio: '3:4',
                          image: 'https://res.cloudinary.com/k3vvwvyx/image/upload/w_800,q_auto,f_auto/v1790629035/Gemini_Generated_Image_anzn3lanzn3lanzn_1.jpg',
                          department: 'All Departments'
                        }, {}, 1);
                        setValidationError('');
                      }}
                      className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-lg shadow-emerald-500/25 ring-1 ring-emerald-400/40"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>Add Practical File to Checkout</span>
                    </button>

                    {/* 2. In Bottom: Add X more pens to reach 10 */}
                    {firstPenInCart && (
                      <button
                        type="button"
                        onClick={() => {
                          updateQuantity(firstPenInCart.cartItemId, firstPenInCart.quantity + pensNeededFor10);
                          setValidationError('');
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer border border-slate-700/80"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>Or add {pensNeededFor10} more to make 10 pens</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Store Closed Banner */}
              {!isStoreOpen && (
                <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-amber-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Orders Temporarily Paused</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-100">
                    {storeSettings?.announcementBanner || "Store intake is currently paused by campus administration."}
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-2 border-t border-amber-500/20">
                    <a
                      href={WHATSAPP_COMMUNITY_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 underline"
                    >
                      Join WhatsApp Community
                    </a>
                  </div>
                </div>
              )}

              {/* Proceed to Checkout CTA */}
              <button
                type="button"
                onClick={handleCheckout}
                disabled={!isStoreOpen || penOnly}
                className={`w-full py-3.5 sm:py-4 rounded-xl font-black text-xs sm:text-sm shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[46px] ${
                  penOnly
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-not-allowed'
                    : isStoreOpen 
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-emerald-500/25 cursor-pointer' 
                      : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed opacity-90'
                }`}
              >
                <span>
                  {penOnly 
                    ? `Add File or Reach 10 Pens (${currentPenCount}/10)` 
                    : isStoreOpen 
                      ? 'Proceed to Hostel Checkout' 
                      : 'Store Closed (Orders Paused)'}
                </span>
                {isStoreOpen && !penOnly && <ArrowRight className="w-4 h-4 stroke-[2.5]" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
