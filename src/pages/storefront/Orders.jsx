import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  Package, CheckCircle2, Phone, 
  MapPin, Sparkles, Check, 
  RotateCcw, Clock, Zap, Search, ShieldCheck, ShieldAlert
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useProducts } from '../../context/ProductContext';
import { maskPhone } from '../../utils/security';
import PageNavButtons from '../../components/common/PageNavButtons';

const isSuperExpressOrder = (order) => {
  if (!order) return false;
  if (order.isSuperExpress === true) return true;
  const slot = (order.deliverySlot || '').toLowerCase();
  return slot.includes('super') || slot.includes('express');
};

export default function Orders() {
  const { 
    orders, 
    reorder,
    isSupabaseConnected,
    myOrderIds = [],
    registerMyOrderId,
    trackOrder,
    deliveryInfo
  } = useCart();
  const { currentUser } = useAuth();
  const { products = [] } = useProducts();
  const [searchParams] = useSearchParams();
  const successOrderId = searchParams.get('success');

  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'paid' | 'delivered'
  const [notification, setNotification] = useState(null);
  const [trackInput, setTrackInput] = useState('');
  const [trackMessage, setTrackMessage] = useState(null);

  // Automatically register recently placed order into student's personal order history
  useEffect(() => {
    if (successOrderId && registerMyOrderId) {
      registerMyOrderId(successOrderId);
    }
  }, [successOrderId, registerMyOrderId]);

  const showToast = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleReorder = async (orderId) => {
    const result = await reorder(orderId);
    if (result) {
      if (result.addedCount > 0 && result.unavailableCount === 0) {
        const priceMsg = result.priceChanges?.length > 0
          ? ` (${result.priceChanges.length} item(s) updated to current price)`
          : '';
        showToast(`${result.addedCount} product(s) added to cart at current prices${priceMsg}!`);
      } else if (result.addedCount > 0 && result.unavailableCount > 0) {
        showToast(`Added ${result.addedCount} available item(s) to cart. (${result.unavailableCount} item(s) out of stock/unavailable)`);
      } else if (result.unavailableCount > 0) {
        showToast(`Products from this order are currently out of stock or no longer available.`);
      } else {
        showToast(`Order #${orderId} processed.`);
      }
    }
  };

  const handleTrackSubmit = async (e) => {
    e.preventDefault();
    if (!trackInput.trim()) return;
    const cleanInput = trackInput.trim();
    const cleanId = cleanInput.toUpperCase();
    const cleanDigits = cleanInput.replace(/\D/g, '').slice(-10);

    // 1. Try in-memory match
    const foundById = orders.filter(o => (o.id || '').toUpperCase() === cleanId);
    if (foundById.length > 0) {
      foundById.forEach(o => registerMyOrderId && registerMyOrderId(o.id));
      showToast(`Order #${cleanId} linked to your history!`);
      setTrackMessage({ type: 'success', text: `Order #${cleanId} verified and added to your private history.` });
      setTrackInput('');
      return;
    }

    // 2. Query database for order history
    if (trackOrder) {
      const success = await trackOrder(cleanInput);
      if (success) {
        showToast(`Order history linked to your account!`);
        setTrackMessage({ type: 'success', text: `Previous orders found and retrieved from database.` });
        setTrackInput('');
        return;
      }
    }

    setTrackMessage({ type: 'error', text: `No orders found for "${cleanInput}". Please check your Order ID (e.g. CU-NC-00001) or 10-digit WhatsApp number.` });
  };

  const isStaff = currentUser?.role === 'manager' || currentUser?.role === 'admin';
  const [staffViewAll, setStaffViewAll] = useState(false);

  // STRICT PRIVACY ISOLATION: Normal students ONLY see their own orders
  const myOrders = orders.filter(order => {
    // Staff fulfillment mode: only show all orders if explicitly toggled on
    if (isStaff && staffViewAll) return true;

    // 1. Matched by device order history (placed on this phone/browser)
    if (myOrderIds && myOrderIds.includes(order.id)) return true;

    // 2. Matched by recent checkout success param
    if (successOrderId && order.id === successOrderId) return true;

    // 3. Matched by verified student UID (strictly >= 5 chars, never blank)
    const studentUid = (currentUser?.uid || deliveryInfo?.uid || '').trim().toLowerCase();
    const orderUid = (order.customer?.uid || '').trim().toLowerCase();
    if (studentUid && orderUid && studentUid.length >= 5 && studentUid === orderUid) return true;

    // 4. Matched by 10-digit WhatsApp number (strictly last 10 digits, never placeholder)
    const studentPhone = (currentUser?.phone || deliveryInfo?.whatsapp || '').replace(/\D/g, '').slice(-10);
    const orderPhone = (order.customer?.phone || '').replace(/\D/g, '').slice(-10);
    if (studentPhone && orderPhone && studentPhone.length === 10 && orderPhone.length === 10 && studentPhone === orderPhone) return true;

    return false;
  });

  const filteredOrders = myOrders.filter(order => {
    if (filterTab === 'paid') return order.status === 'paid';
    if (filterTab === 'delivered') return order.status === 'delivered';
    return true;
  });

  const paidCount = myOrders.filter(o => o.status === 'paid').length;
  const deliveredCount = myOrders.filter(o => o.status === 'delivered').length;

  return (
    <div className="space-y-6 pb-24">
      {/* 1. Connected Top Nav Buttons */}
      <PageNavButtons />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Floating Toast Notification */}
        {notification && (
          <div className="fixed top-20 right-6 z-50 bg-emerald-500 text-slate-950 px-4 py-2.5 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
            <CheckCircle2 className="w-4 h-4 stroke-[3]" />
            <span>{notification}</span>
          </div>
        )}

        {/* 2. Success Banner for Newly Placed Orders */}
        {successOrderId && (
          <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-slate-900 border border-emerald-500/40 shadow-glow-emerald animate-in fade-in">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-emerald-500 text-slate-950 rounded-2xl shrink-0">
                <CheckCircle2 className="w-6 h-6 stroke-[3]" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Order Placed & Payment Confirmed!</span>
                </div>
                <h2 className="text-xl font-extrabold text-white">
                  Order #{successOrderId} is Paid & Scheduled
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Payment has been received. Your practical files and sheets are dispatched to your hostel room.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Staff Privileged Notice if in staff mode */}
        {isStaff && (
          <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-purple-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" />
              <span>
                <strong>Staff Logistics Mode ({currentUser?.role?.toUpperCase()}):</strong>{' '}
                {staffViewAll ? 'Showing all campus orders for fulfillment.' : 'Showing only your personal device orders.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStaffViewAll(!staffViewAll)}
                className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 font-bold text-[11px] transition-colors cursor-pointer border border-purple-500/40"
              >
                {staffViewAll ? 'Switch to My Orders Only' : 'Show All Campus Orders'}
              </button>
            </div>
          </div>
        )}

        {/* 3. Section Header & Quick Test Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-800 pb-3 sm:pb-4">
          <div>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                My Orders
              </h1>
              {isSupabaseConnected && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Supabase Live DB</span>
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {isStaff 
                ? 'Central campus orders queue for Chandigarh University hostels' 
                : 'Your private order history for Chandigarh University hostels'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/practical-files"
              className="px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-all shadow-md flex items-center gap-1.5 cursor-pointer min-h-[38px]"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Shop More</span>
            </Link>
          </div>
        </div>

        {/* 4. Private Order Tracker Bar */}
        <form onSubmit={handleTrackSubmit} className="p-3 sm:p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Search className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-[11px] font-medium text-slate-300">Sync previous orders:</span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Order ID (CU-NC-...) or Mobile"
              value={trackInput}
              onChange={(e) => setTrackInput(e.target.value)}
              className="px-3 py-2 sm:py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-base sm:text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500 flex-1 sm:w-64"
            />
            <button
              type="submit"
              className="px-3.5 py-2 sm:py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 min-h-[38px]"
            >
              Link Orders
            </button>
          </div>
        </form>

        {trackMessage && (
          <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            trackMessage.type === 'success' 
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' 
              : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
          }`}>
            {trackMessage.type === 'success' ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            <span>{trackMessage.text}</span>
          </div>
        )}

        {/* 5. Filter Tabs: All, Paid, Delivered */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-1 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
          {[
            { id: 'all', label: 'My Orders', count: myOrders.length },
            { id: 'paid', label: 'Paid / In Delivery', count: paidCount },
            { id: 'delivered', label: 'Delivered', count: deliveredCount },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 shrink-0 ${
                filterTab === tab.id
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                filterTab === tab.id ? 'bg-slate-950 text-emerald-400' : 'bg-slate-800 text-slate-400'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* 6. Orders List */}
        <div className="space-y-6">
          {filteredOrders.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/60 rounded-3xl border border-slate-800 space-y-4">
              <Package className="w-12 h-12 text-slate-600 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">No orders found</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {filterTab === 'paid' 
                    ? 'You have no orders currently in delivery.'
                    : filterTab === 'delivered'
                    ? 'No delivered orders recorded yet.'
                    : 'You have not placed any orders on this device yet. Your personal orders will appear here automatically.'}
                </p>
              </div>
              <div className="flex justify-center pt-2">
                <Link
                  to="/practical-files"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer shadow-md transition-all"
                >
                  Order Practical File
                </Link>
              </div>
            </div>
          ) : (
            filteredOrders.map(order => {
              const isDelivered = order.status === 'delivered';
              const isPaid = !isDelivered; // Simplified: either Paid or Delivered
              const isSuper = isSuperExpressOrder(order);

              return (
                <div 
                  key={order.id}
                  className={`bg-slate-900/90 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xl space-y-4 sm:space-y-5 transition-all ${
                    isSuper 
                      ? 'border-2 border-amber-500/50 shadow-amber-500/5' 
                      : 'border border-slate-800 hover:border-slate-700/80'
                  }`}
                >
                  {/* Delivery Mode Banner / Card Text */}
                  <div className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl flex items-center justify-between gap-2 sm:gap-3 text-xs ${
                    isSuper
                      ? 'bg-amber-500/15 border border-amber-500/40 text-amber-200'
                      : 'bg-slate-950/80 border border-slate-800 text-slate-300'
                  }`}>
                    <div className="flex items-center gap-2.5">
                      {isSuper ? (
                        <Zap className="w-4 h-4 text-amber-400 fill-amber-400 animate-pulse shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      <div>
                        <span className="font-bold">
                          {isSuper ? '⚡ Priority Super Express Delivery (30-40 mins)' : '📦 Standard Regular Delivery (35-45 mins)'}
                        </span>
                        <span className={`text-[11px] ml-2 hidden sm:inline ${isSuper ? 'text-amber-300/80' : 'text-slate-400'}`}>
                          {isSuper 
                            ? '• Direct priority room floor drop (+₹10 Priority Paid)' 
                            : '• Standard hostel distribution round (Free Delivery)'}
                        </span>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0 ${
                      isSuper 
                        ? 'bg-amber-500 text-slate-950 shadow-sm' 
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {isSuper ? '⚡ Rush Dispatch' : 'Free Delivery'}
                    </span>
                  </div>

                  {/* Order Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-base font-black text-white font-mono">{order.id}</span>
                        
                        {/* Status Badge: Simple Paid or Delivered */}
                        <span className={`text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 ${
                          isDelivered
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm animate-pulse'
                        }`}>
                          <span className={`w-2 h-2 rounded-full ${isDelivered ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                          <span>{isDelivered ? 'Delivered' : 'Paid • In Delivery'}</span>
                        </span>

                        {isSuper && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase bg-amber-500 text-slate-950 flex items-center gap-1 shadow-sm">
                            <Zap className="w-2.5 h-2.5 fill-slate-950" />
                            <span>Super Express (+₹10)</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>Placed: {order.date}</span>
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-lg font-black text-white">₹{order.totalAmount}</p>
                      <p className="text-xs text-emerald-400 font-semibold">{order.paymentMethod} • Paid</p>
                      {isSuper && (
                        <p className="text-[11px] text-amber-400/90 font-medium">Includes ₹10 Express Fee</p>
                      )}
                    </div>
                  </div>

                  {/* SIMPLIFIED 2-STEP PROGRESS: [1. Paid] -> [2. Delivered] */}
                  <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800/80">
                    <div className="relative flex items-center justify-between max-w-md mx-auto py-2">
                      
                      {/* Connecting Line */}
                      <div className="absolute top-5 left-10 right-10 h-1 bg-slate-800 z-0">
                        <div 
                          className="h-full bg-emerald-500 transition-all duration-500"
                          style={{ width: isDelivered ? '100%' : '50%' }}
                        />
                      </div>

                      {/* Step 1: Paid */}
                      <div className="relative z-10 flex flex-col items-center">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30">
                          <Check className="w-5 h-5 stroke-[3]" />
                        </div>
                        <span className="text-xs font-black text-emerald-400 mt-2">1. Paid</span>
                        <span className="text-[10px] text-slate-400">Order Confirmed</span>
                      </div>

                      {/* Step 2: Delivered */}
                      <div className="relative z-10 flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm transition-all ${
                          isDelivered
                            ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        }`}>
                          {isDelivered ? (
                            <Check className="w-5 h-5 stroke-[3]" />
                          ) : (
                            <span className="text-xs">2</span>
                          )}
                        </div>
                        <span className={`text-xs font-black mt-2 ${isDelivered ? 'text-emerald-400' : 'text-slate-400'}`}>
                          2. Delivered
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {isDelivered ? 'Delivered to Room' : 'Hostel Floor Drop'}
                        </span>
                      </div>

                    </div>
                  </div>

                  {/* Destination & Assigned Runner Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-xs">
                    <div>
                      <span className="text-slate-500 uppercase tracking-wider text-[10px] font-bold block mb-1">
                        Hostel Drop Address
                      </span>
                      <p className="font-bold text-white flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{order.customer.hostel} • Room #{order.customer.room}</span>
                      </p>
                      <p className="text-slate-400 mt-0.5">
                        UID: {order.customer.uid} ({order.customer.name}) • {maskPhone(order.customer.phone)}
                      </p>
                      {order.customer.notes && (
                        <p className="text-[11px] text-amber-400/90 italic mt-1">Note: {order.customer.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-col justify-between">
                      <div className="space-y-2">
                        <div>
                          <span className="text-slate-500 uppercase tracking-wider text-[10px] font-bold block mb-0.5">
                            Campus Delivery Partner
                          </span>
                          <p className="font-bold text-white">
                            {order.assignedRunner || ((order.customer?.hostel || '').toLowerCase().includes('zakir') ? "Himanshu (Zakir Runner)" : "Ankit (NC Runner)")}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 uppercase tracking-wider text-[10px] font-bold block mb-0.5">
                            Delivery Preference
                          </span>
                          <p className={`font-bold flex items-center gap-1.5 ${isSuper ? 'text-amber-300' : 'text-slate-300'}`}>
                            {isSuper ? (
                              <>
                                <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                <span>⚡ Super Express (+₹10 Paid)</span>
                              </>
                            ) : (
                              <span>📦 Regular Delivery (Free)</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2">
                        {(() => {
                          const isZakir = (order.customer?.hostel || '').toLowerCase().includes('zakir');
                          const runnerFirstName = (order.assignedRunner || '').toLowerCase().includes('himanshu') || isZakir ? 'Himanshu' : 'Ankit';
                          return (
                            <a
                              href={`https://wa.me/919123456789?text=Hi%20${runnerFirstName},%20inquiring%20about%20my%20Chandigarh%20University%20order%20${order.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all min-h-[38px] active:scale-95"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>WhatsApp {runnerFirstName}</span>
                            </a>
                          );
                        })()}
                      </div>
                    </div>
                  </div>

                  {/* Items in Order */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                      Items Ordered ({order.items.length})
                    </h4>
                    <div className="space-y-2">
                      {order.items.map((item, idx) => {
                        const currentProduct = products.find(p => p.id === item.id);
                        const isOutOfStock = currentProduct && currentProduct.stock <= 0;
                        const isDiscontinued = !currentProduct && products.length > 0;

                        return (
                          <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-xs">
                            <div className="flex items-center gap-3">
                              {/* Product thumbnail */}
                              <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shrink-0 flex items-center justify-center">
                                {item.image ? (
                                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                ) : (
                                  <Package className="w-4 h-4 text-slate-500" />
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="font-bold text-white">{item.name}</p>
                                  {isOutOfStock && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                      Out of Stock
                                    </span>
                                  )}
                                  {isDiscontinued && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30">
                                      Unavailable
                                    </span>
                                  )}
                                </div>
                                <p className="text-slate-500 text-[11px]">
                                  Qty: {item.quantity} • ₹{item.price} each
                                </p>
                              </div>
                            </div>
                            <span className="font-black text-white text-xs">₹{item.price * item.quantity}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Real Working Actions Bar */}
                  <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
                    
                    {/* Left: Order Actions */}
                    <div className="w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => handleReorder(order.id)}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold border border-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[40px] active:scale-95"
                        title="Add these items to cart again"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Buy Again / Reorder</span>
                      </button>
                    </div>
                  </div>

                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}
