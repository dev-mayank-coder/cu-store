import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { 
  ShieldCheck, Truck, ArrowLeft, Loader2, CreditCard, QrCode, Smartphone, AlertCircle, Plus 
} from 'lucide-react';
import { useCart, generateOrderId } from '../../context/CartContext';
import { CU_HOSTELS, WHATSAPP_COMMUNITY_LINK } from '../../utils/constants';
import { openRazorpayCheckout, loadRazorpayScript } from '../../utils/razorpay';
import { verifyRazorpayPaymentApi, checkOrderStatusApi, prewarmBackend } from '../../utils/api';
import confetti from 'canvas-confetti';

const DELIVERY_SLOTS = [
  { 
    id: 'regular', 
    label: 'Regular Delivery', 
    badge: 'Free (₹0)', 
    fee: 0, 
    time: '35-45 mins',
    deliveryText: 'Standard routine hostel distribution (35-45 mins)',
    description: 'Delivered during scheduled hostel rounds. Zero extra delivery charge.' 
  },
  { 
    id: 'super-express', 
    label: '⚡ Super Express Delivery', 
    badge: '+₹10 Priority', 
    fee: 10, 
    time: '30-40 mins',
    deliveryText: '⚡ Dedicated priority runner dispatch (30-40 mins)',
    description: 'Instant priority assignment to hostel runner. Direct delivery to your room door (+₹10 added to total).' 
  }
];

export default function Checkout() {
  const { 
    cart, 
    deliveryInfo, 
    setDeliveryInfo, 
    getSubtotal, 
    placeOrder,
    storeSettings,
    addToCart,
    updateQuantity,
    isPenOnlyCart,
    isPenItem,
    getPenCount
  } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isStoreOpen = storeSettings?.isOpen !== false;
  const penOnly = isPenOnlyCart();
  const currentPenCount = getPenCount ? getPenCount() : 0;
  const pensNeededFor10 = Math.max(1, 10 - currentPenCount);
  const firstPenInCart = cart.find(isPenItem);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Pre-warm backend and Razorpay SDK connection on checkout mount
  useEffect(() => {
    loadRazorpayScript();
    prewarmBackend();
  }, []);

  // Recovery: Inspect URL params from Razorpay redirect or pending checkout from mobile tab reload
  useEffect(() => {
    let active = true;

    async function checkPendingPayment() {
      const redirectPaymentId = searchParams.get('razorpay_payment_id');
      const redirectOrderId = searchParams.get('razorpay_order_id');
      const redirectSignature = searchParams.get('razorpay_signature');

      // 1. Direct redirect with Razorpay parameters
      if (redirectPaymentId && redirectOrderId) {
        try {
          const verifyRes = await verifyRazorpayPaymentApi({
            razorpay_order_id: redirectOrderId,
            razorpay_payment_id: redirectPaymentId,
            razorpay_signature: redirectSignature
          });

          if (verifyRes.verified && active) {
            let pending = null;
            try {
              const saved = localStorage.getItem('cu_pending_checkout');
              if (saved) pending = JSON.parse(saved);
            } catch { /* ignore */ }

            const newOrder = placeOrder({
              paymentId: redirectPaymentId,
              orderId: redirectOrderId,
              method: 'Razorpay (Mobile Redirect)',
              paymentStatus: 'Paid',
              items: pending?.cart,
              deliveryInfo: pending?.deliveryInfo,
              cuOrderId: pending?.cuOrderId,
              subtotal: pending?.subtotal,
              totalAmount: pending?.total
            });

            localStorage.removeItem('cu_pending_checkout');
            try { confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } }); } catch { /* ignore */ }
            navigate(`/orders?success=${newOrder.id}`, { replace: true });
            return;
          } else if (active) {
            setPaymentError(verifyRes.error || 'Payment signature verification failed.');
          }
        } catch (err) {
          if (active) setPaymentError('Could not verify redirect payment: ' + err.message);
        }
      }

      // 2. Android LMK reload check (tab was evicted during external UPI app session)
      try {
        const saved = localStorage.getItem('cu_pending_checkout');
        if (saved) {
          const pending = JSON.parse(saved);
          const age = Date.now() - (pending.timestamp || 0);
          if (age < 10 * 60 * 1000 && pending.razorpayOrderId) {
            const statusRes = await checkOrderStatusApi(pending.razorpayOrderId);
            if (statusRes.paid && active) {
              const newOrder = placeOrder({
                paymentId: statusRes.paymentId,
                orderId: pending.razorpayOrderId,
                method: statusRes.method ? `Razorpay (${statusRes.method.toUpperCase()})` : 'UPI (Auto-Recovered)',
                paymentStatus: 'Paid',
                items: pending.cart,
                deliveryInfo: pending.deliveryInfo,
                cuOrderId: pending.cuOrderId,
                subtotal: pending.subtotal,
                totalAmount: pending.total
              });

              localStorage.removeItem('cu_pending_checkout');
              try { confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } }); } catch { /* ignore */ }
              navigate(`/orders?success=${newOrder.id}`, { replace: true });
              return;
            } else {
              localStorage.removeItem('cu_pending_checkout');
            }
          } else {
            localStorage.removeItem('cu_pending_checkout');
          }
        }
      } catch (err) {
        console.warn('Pending order recovery failed:', err);
      }
    }

    checkPendingPayment();
    return () => {
      active = false;
    };
  }, [searchParams, placeOrder, navigate]);

  // 3. Background app-switch auto check (when student returns from FamPay / GPay / PhonePe without tab reload)
  useEffect(() => {
    let checking = false;
    const handleReturnToApp = async () => {
      if (document.visibilityState === 'visible' && !checking) {
        const saved = localStorage.getItem('cu_pending_checkout');
        if (!saved) return;
        try {
          const pending = JSON.parse(saved);
          if (pending?.razorpayOrderId && Date.now() - (pending.timestamp || 0) < 15 * 60 * 1000) {
            checking = true;
            // Short delay to allow payment network sync
            await new Promise(r => setTimeout(r, 600));
            const status = await checkOrderStatusApi(pending.razorpayOrderId);
            if (status.paid) {
              localStorage.removeItem('cu_pending_checkout');
              const newOrder = placeOrder({
                paymentId: status.paymentId,
                orderId: pending.razorpayOrderId,
                method: status.method ? `Razorpay (${status.method.toUpperCase()})` : 'UPI (App Verified)',
                paymentStatus: 'Paid',
                items: pending.cart,
                deliveryInfo: pending.deliveryInfo,
                cuOrderId: pending.cuOrderId,
                subtotal: pending.subtotal,
                totalAmount: pending.total
              });
              try { confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } }); } catch { /* ignore */ }
              navigate(`/orders?success=${newOrder.id}`, { replace: true });
            }
          }
        } catch (err) {
          console.warn('Visibility return check error:', err);
        } finally {
          checking = false;
        }
      }
    };

    document.addEventListener('visibilitychange', handleReturnToApp);
    window.addEventListener('focus', handleReturnToApp);
    return () => {
      document.removeEventListener('visibilitychange', handleReturnToApp);
      window.removeEventListener('focus', handleReturnToApp);
    };
  }, [placeOrder, navigate]);

  // Ensure default slot is regular delivery if not selected or legacy slot
  const currentSlotId = (deliveryInfo.deliverySlot || '').toLowerCase().includes('super') || (deliveryInfo.deliverySlot || '').toLowerCase().includes('express') 
    ? 'super-express' 
    : 'regular';
  const deliveryFee = currentSlotId === 'super-express' ? 10 : 0;
  const subtotal = getSubtotal();
  const total = subtotal + deliveryFee;

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
          <Truck className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white">Your cart is currently empty</h2>
        <p className="text-slate-400 text-xs sm:text-sm">
          Select practical files or blank A4 papers from the store before checkout.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Store</span>
        </Link>
      </div>
    );
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!deliveryInfo.hostel || !deliveryInfo.roomNumber || !deliveryInfo.whatsapp) {
      alert("Please complete all hostel delivery fields (Hostel, Room, and WhatsApp number).");
      return;
    }

    if (penOnly) {
      setPaymentError("Pens cannot be ordered alone unless ordering a minimum of 10 pens. Please add a Practical File, A4 Paper, or reach 10 pens.");
      return;
    }

    setPaymentError('');
    setIsSubmitting(true);

    const pendingCuOrderId = generateOrderId(deliveryInfo.hostel);
    const snapshot = {
      cuOrderId: pendingCuOrderId,
      cart: [...cart],
      deliveryInfo: { ...deliveryInfo },
      subtotal,
      deliveryFee,
      total,
      timestamp: Date.now()
    };
    try {
      localStorage.setItem('cu_pending_checkout', JSON.stringify(snapshot));
    } catch { /* ignore */ }

    await openRazorpayCheckout({
      amount: total,
      items: cart.map(item => ({ id: item.id, quantity: item.quantity, price: item.price })),
      deliverySlot: deliveryInfo.deliverySlot,
      customerName: deliveryInfo.studentName,
      customerPhone: deliveryInfo.whatsapp,
      hostel: deliveryInfo.hostel,
      room: deliveryInfo.roomNumber,
      uid: deliveryInfo.uid,
      onOrderCreated: (orderId) => {
        try {
          snapshot.razorpayOrderId = orderId;
          localStorage.setItem('cu_pending_checkout', JSON.stringify(snapshot));
        } catch { /* ignore */ }
      },
      onSuccess: (paymentDetails) => {
        setPaymentError('');
        setIsSubmitting(false);
        localStorage.removeItem('cu_pending_checkout');
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 }
          });
        } catch { /* ignore */ }

        const newOrder = placeOrder({
          ...paymentDetails,
          cuOrderId: pendingCuOrderId,
          items: snapshot.cart,
          deliveryInfo: snapshot.deliveryInfo,
          subtotal: snapshot.subtotal,
          totalAmount: snapshot.total
        });
        navigate(`/orders?success=${newOrder.id}`);
      },
      onFailure: (error) => {
        setIsSubmitting(false);
        try { localStorage.removeItem('cu_pending_checkout'); } catch { /* ignore */ }
        setPaymentError(error?.message || 'Payment failed or declined. Please try again.');
        console.error("Razorpay Payment Error:", error);
      },
      onDismiss: () => {
        setIsSubmitting(false);
        try { localStorage.removeItem('cu_pending_checkout'); } catch { /* ignore */ }
      }
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-8">
      {/* Top back navigation */}
      <div className="mb-4 sm:mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Store</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1 sm:mt-2">
          Hostel Checkout & Delivery
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Fast campus delivery straight to your hostel floor at Chandigarh University
        </p>
      </div>

      {penOnly && (
        <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs sm:text-sm space-y-3 animate-in fade-in">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Order Minimum Notice: Minimum 10 Pens or 1 File/Paper</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Hostel room drops cannot be dispatched for individual pens unless ordering a pack of <strong>10 or more pens</strong> (current: <span className="text-amber-400 font-bold">{currentPenCount}/10</span>). Please add a Practical File, A4 Paper, or increase your pen order to 10 pens.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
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
                setPaymentError('');
              }}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-lg shadow-emerald-500/25 ring-1 ring-emerald-400/40"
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
                  setPaymentError('');
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer border border-slate-700/80"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Or add {pensNeededFor10} more to make 10 pens</span>
              </button>
            )}

            <Link
              to="/"
              className="px-4 py-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-slate-400 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-slate-700/50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Browse Store</span>
            </Link>
          </div>
        </div>
      )}

      {paymentError && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{paymentError}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setPaymentError('')} 
            className="text-rose-400 hover:text-white font-bold text-xs cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <form id="checkout-form" onSubmit={handleFormSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 pb-28 lg:pb-12">
        
        {/* Left 7 Columns: Form Fields */}
        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          
          {/* 1. Student & Contact Info */}
          <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 sm:space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                1
              </span>
              <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                Student & Contact Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
              <div>
                <label className="block text-slate-400 font-medium mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  autoCapitalize="words"
                  value={deliveryInfo.studentName}
                  onChange={(e) => setDeliveryInfo(p => ({ ...p, studentName: e.target.value }))}
                  placeholder="e.g. Mayank Sharma"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1.5">WhatsApp Mobile Number</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    maxLength={10}
                    required
                    autoComplete="tel"
                    value={deliveryInfo.whatsapp}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setDeliveryInfo(p => ({ ...p, whatsapp: val }));
                    }}
                    placeholder="10-digit number"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl pl-12 pr-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <p className="text-[11px] text-slate-500">Our hostel runner will message you when stepping into your block.</p>
              </div>
            </div>
          </div>

          {/* 2. Hostel & Room Location */}
          <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 sm:space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                2
              </span>
              <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                Hostel Drop Location
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1.5">
                  Hostel Block <span className="text-rose-500 font-black">*</span>
                </label>
                <select
                  required
                  value={deliveryInfo.hostel}
                  onChange={(e) => setDeliveryInfo(p => ({ ...p, hostel: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-white outline-none cursor-pointer"
                >
                  <option value="">-- Choose Hostel * --</option>
                  {CU_HOSTELS.map((group) => {
                    const filteredItems = group.items.filter(
                      hostel => !['NC 7', 'NC 8', 'NC 9', 'NC 10'].includes(hostel)
                    );
                    return (
                      <optgroup key={group.category} label={group.category} className="bg-slate-900 text-slate-300 font-bold">
                        {filteredItems.map(hostel => (
                          <option key={hostel} value={hostel}>{hostel}</option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1.5">
                  Room Number / Gate <span className="text-rose-500 font-black">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={deliveryInfo.roomNumber}
                  onChange={(e) => setDeliveryInfo(p => ({ ...p, roomNumber: e.target.value }))}
                  placeholder="Ex: 312 or Gate 1 Desk"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-white outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-400 font-medium mb-1.5">Delivery Instructions (Optional)</label>
                <input
                  type="text"
                  value={deliveryInfo.deliveryNotes}
                  onChange={(e) => setDeliveryInfo(p => ({ ...p, deliveryNotes: e.target.value }))}
                  placeholder="e.g. Leave with guard if late / Call upon arrival"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 sm:py-2 text-base sm:text-xs text-white outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Delivery Time Slot */}
          <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 sm:space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                3
              </span>
              <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                Select Delivery Slot
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              {DELIVERY_SLOTS.map(slot => {
                const isSelected = currentSlotId === slot.id;
                return (
                  <div
                    key={slot.id}
                    onClick={() => setDeliveryInfo(p => ({ ...p, deliverySlot: slot.id }))}
                    className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border cursor-pointer transition-all active:scale-[0.99] ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/60 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/30'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          isSelected ? 'border-emerald-400 bg-emerald-400' : 'border-slate-600'
                        }`}>
                          {isSelected && <div className="w-1.5 h-1.5 bg-slate-950 rounded-full" />}
                        </div>
                        <span className="font-bold text-white text-xs">{slot.label}</span>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold ${
                        slot.fee > 0 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {slot.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-400 font-semibold pl-6 mb-0.5">
                      {slot.deliveryText}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-slate-400 pl-6 leading-relaxed">
                      {slot.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Payment Method */}
          <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-slate-900/90 border border-slate-800 space-y-3 sm:space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                4
              </span>
              <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                Payment Option
              </h2>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-500/10 border border-emerald-500/40 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-xs sm:text-sm font-black text-white">Instant Online Payment (Razorpay)</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">Official</span>
                </div>
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 shrink-0" />
              </div>

              <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                Pay securely using any UPI app (Google Pay, PhonePe, Paytm), dynamic QR Code, Cards, or Net Banking.
              </p>

              <div className="pt-1.5 border-t border-emerald-500/20 flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-medium">
                  <Smartphone className="w-3 h-3 text-emerald-400" />
                  <span>UPI / GPay / PhonePe</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-medium">
                  <QrCode className="w-3 h-3 text-teal-400" />
                  <span>Scan QR</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-medium">
                  <CreditCard className="w-3 h-3 text-sky-400" />
                  <span>Cards & NetBanking</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Sticky Order Review */}
        <div className="lg:col-span-5 space-y-4 sm:space-y-6">
          <div className="sticky top-24 p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4 sm:space-y-5">
            <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider border-b border-slate-800 pb-2.5 sm:pb-3 flex items-center justify-between">
              <span>Order Summary</span>
              <span className="text-slate-400 text-xs font-normal">({cart.length} item{cart.length > 1 ? 's' : ''})</span>
            </h3>

            {/* Compact Cart Items List */}
            <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1 text-xs">
              {cart.map(item => (
                <div key={item.cartItemId} className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="truncate min-w-0">
                    <p className="font-bold text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-400">Qty: {item.quantity} × ₹{item.price}</p>
                  </div>
                  <span className="font-bold text-white shrink-0">₹{item.price * item.quantity}</span>
                </div>
              ))}
            </div>

            {/* Calculations with clear Delivery Fee */}
            <div className="space-y-2 pt-3 border-t border-slate-800 text-xs text-slate-400">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="text-slate-200 font-semibold">₹{subtotal}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Delivery Slot</span>
                <span className={deliveryFee > 0 ? "text-amber-400 font-bold" : "text-emerald-400 font-semibold"}>
                  {deliveryFee > 0 ? "+₹10 (⚡ Super Express)" : "Free (Regular)"}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-slate-800">
                <span>Total Amount</span>
                <span className="text-emerald-400 text-lg font-black">₹{total}</span>
              </div>
            </div>

            {/* Store Paused Banner if Disabled by Admin */}
            {!isStoreOpen && (
              <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs space-y-2.5">
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Store Currently Paused</span>
                </div>
                <p className="text-xs leading-relaxed text-amber-100">
                  {storeSettings?.announcementBanner || "Store order intake is currently paused by campus administration. Please try again shortly."}
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/20">
                  <a
                    href={WHATSAPP_COMMUNITY_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition-all"
                  >
                    <span>Join WhatsApp Community</span>
                  </a>
                </div>
              </div>
            )}

            {/* Place Order CTA Button (Desktop / in-card view) */}
            <button
              type="submit"
              form="checkout-form"
              disabled={isSubmitting || !isStoreOpen || penOnly}
              className={`relative overflow-hidden group w-full py-3.5 sm:py-4 rounded-2xl font-black text-sm shadow-xl active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 min-h-[50px] ${
                penOnly
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-not-allowed'
                  : isStoreOpen 
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-emerald-500/25 hover:shadow-[0_0_35px_rgba(16,185,129,0.35)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
                    : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed opacity-80'
              }`}
            >
              {/* Shimmer light sweep */}
              {isStoreOpen && !penOnly && !isSubmitting && (
                <span className="absolute inset-0 w-1/2 h-full bg-white/20 skew-x-[-25deg] pointer-events-none -translate-x-full group-hover:translate-x-[300%] transition-transform duration-1000 ease-out" />
              )}

              {penOnly ? (
                <span>Add File or Reach 10 Pens ({currentPenCount}/10)</span>
              ) : !isStoreOpen ? (
                <span>Store Currently Paused (Orders Closed)</span>
              ) : isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-slate-950" />
                  <span className="tracking-wide">Launching Razorpay...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5 text-slate-950" />
                  <span>Proceed to Pay ₹{total} via Razorpay</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Hostel delivery guaranteed by CU Student Network</span>
            </div>
          </div>
        </div>
      </form>

      {/* Floating Mobile Sticky Checkout Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-slate-950/95 backdrop-blur-xl border-t border-slate-800/90 shadow-[0_-10px_25px_rgba(0,0,0,0.8)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div className="shrink-0">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Total Amount</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-black text-emerald-400">₹{total}</span>
              <span className="text-[10px] text-slate-400 font-medium">
                {deliveryFee > 0 ? '(+₹10 slot)' : '(Free slot)'}
              </span>
            </div>
          </div>

          <button
            type="submit"
            form="checkout-form"
            disabled={isSubmitting || !isStoreOpen || penOnly}
            className={`flex-1 py-3 px-4 rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 min-h-[46px] cursor-pointer ${
              penOnly
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-not-allowed'
                : isStoreOpen
                  ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 text-slate-950 shadow-emerald-500/25 active:shadow-none'
                  : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
            }`}
          >
            {penOnly ? (
              <span>Add File or Reach 10 Pens</span>
            ) : !isStoreOpen ? (
              <span>Store Paused</span>
            ) : isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                <span>Launching...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-slate-950" />
                <span>Proceed to Pay ₹{total}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
