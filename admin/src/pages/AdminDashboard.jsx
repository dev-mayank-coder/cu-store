import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, TrendingUp, Package, DollarSign, 
  Plus, Trash2, MapPin, Layers, Clock, Search, 
  Check, Save, LogOut, Tag, RefreshCcw, Database,
  Truck, Phone, Edit3, X, Zap, Megaphone, Settings,
  CreditCard, CheckCircle2, AlertCircle, ArrowUpRight,
  Download, Eye, EyeOff, ShieldAlert, Store,
  Volume2, VolumeX, MessageSquare, Printer, ExternalLink
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useAdminStore } from '../context/AdminStoreContext';
import { CU_HOSTELS, CU_DEPARTMENTS } from '../utils/constants';
import { testRazorpayConnectionApi } from '../utils/api';
import ProductImagePlaceholder from '../components/ProductImagePlaceholder';

// Sound Chime via Web Audio API
const playSoundChime = (type = 'success') => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    } else {
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.2);
    }
  } catch { /* ignore */ }
};

export default function AdminDashboard() {
  const { logout, currentUser } = useAdminAuth();
  const { 
    products, 
    isProductsLoading, 
    updateProductPrice, 
    addProduct, 
    deleteProduct, 
    loadProducts,

    orders, 
    isOrdersLoading, 
    updateOrderStatus, 
    updateOrderPayment, 
    updateOrderDetails, 
    deleteOrder, 
    clearAllOrders, 
    addManualOrder,
    loadOrders,

    storeSettings, 
    updateStoreSettings,

    razorpayKeyId, 
    razorpayKeySecret, 
    updateRazorpayCredentials, 
    isRazorpayLiveConfigured,

    isSupabaseConnected, 
    getLiveMetrics 
  } = useAdminStore();

  const metrics = getLiveMetrics();

  // Navigation Tabs: 'orders' | 'products' | 'storefront' | 'gateway' | 'database'
  const [activeTab, setActiveTab] = useState('orders');

  // Audio Notifications Toggle
  const [audioEnabled, setAudioEnabled] = useState(true);

  // Toast Notification
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    if (audioEnabled) playSoundChime(type);
    setTimeout(() => setToast(null), 3500);
  };

  // Orders Management State
  const [statusTab, setStatusTab] = useState('all'); // 'pending' | 'delivered' | 'all'
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [hostelFilter, setHostelFilter] = useState('all');
  const [speedFilter, setSpeedFilter] = useState('all');

  // Modals State
  const [activeSlipOrder, setActiveSlipOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [isAddOrderOpen, setIsAddOrderOpen] = useState(false);
  const [deliveryConfirmOrder, setDeliveryConfirmOrder] = useState(null);

  // Manual Walk-in Order Form
  const [newOrderForm, setNewOrderForm] = useState({
    studentName: '',
    uid: '',
    phone: '',
    hostel: 'NC 3',
    room: '',
    itemType: 'cu-file-hardbound-gold',
    itemQuantity: 1,
    isSuperExpress: false,
    notes: '',
    paymentMethod: 'Cash on Delivery',
    assignedRunner: 'Vinay (NC Runner)'
  });

  // Product Editing State
  const [editingProductId, setEditingProductId] = useState(null);
  const [editPrice, setEditPrice] = useState(0);
  const [editOriginalPrice, setEditOriginalPrice] = useState(0);
  const [editStock, setEditStock] = useState(0);
  const [productSearchQuery, setProductSearchQuery] = useState('');

  // Add Product Modal State
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProductForm, setNewProductForm] = useState({
    name: '',
    category: 'practical-files',
    department: 'Computer Science & IT (CSE/AIT)',
    price: 120,
    originalPrice: 160,
    stock: 50,
    description: '',
    tag: 'Popular'
  });

  // Gateway Settings State
  const [gwKeyId, setGwKeyId] = useState(razorpayKeyId || '');
  const [gwSecretKey, setGwSecretKey] = useState(razorpayKeySecret || '');
  const [showSecret, setShowSecret] = useState(false);
  const [isTestingGateway, setIsTestingGateway] = useState(false);
  const [gatewayTestResult, setGatewayTestResult] = useState(null);

  // Storefront Controls State
  const [storeForm, setStoreForm] = useState({ ...storeSettings });

  // Calculate Order Metrics
  const totalOrdersCount = orders.length;
  const pendingOrders = orders.filter(o => o.status !== 'delivered');
  const deliveredOrders = orders.filter(o => o.status === 'delivered');
  const pendingCount = pendingOrders.length;
  const deliveredCount = deliveredOrders.length;
  const superExpressCount = orders.filter(o => 
    o.isSuperExpress || 
    o.deliveryOption === 'super-express' || 
    (o.deliverySlot || '').toLowerCase().includes('super') || 
    (o.deliverySlot || '').toLowerCase().includes('express')
  ).length;
  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.totalAmount || o.total || o.subtotal) || 0), 0);

  // Filter Orders for Dashboard
  const filteredOrders = orders.filter(order => {
    // 1. Status Filter
    if (statusTab === 'pending' && order.status === 'delivered') return false;
    if (statusTab === 'delivered' && order.status !== 'delivered') return false;

    // 2. Hostel Filter
    if (hostelFilter !== 'all') {
      const h = (order.customer?.hostel || '').toLowerCase();
      if (hostelFilter === 'zakir' && !h.includes('zakir')) return false;
      if (hostelFilter === 'nc' && !h.includes('nc')) return false;
      if (hostelFilter === 'kc' && !h.includes('kalpana') && !h.includes('kc')) return false;
      if (hostelFilter === 'other' && (h.includes('zakir') || h.includes('nc') || h.includes('kalpana') || h.includes('kc'))) return false;
    }

    // 3. Delivery Speed Filter
    const isExpress = order.isSuperExpress || 
      order.deliveryOption === 'super-express' || 
      (order.deliverySlot || '').toLowerCase().includes('super') || 
      (order.deliverySlot || '').toLowerCase().includes('express');
    if (speedFilter === 'express' && !isExpress) return false;
    if (speedFilter === 'regular' && isExpress) return false;

    // 4. Search Query
    if (orderSearchQuery.trim()) {
      const q = orderSearchQuery.toLowerCase().trim();
      const idMatch = (order.id || '').toLowerCase().includes(q);
      const nameMatch = (order.customer?.name || '').toLowerCase().includes(q);
      const uidMatch = (order.customer?.uid || '').toLowerCase().includes(q);
      const phoneMatch = (order.customer?.phone || '').includes(q);
      const roomMatch = (order.customer?.room || '').toLowerCase().includes(q);
      const hostelMatch = (order.customer?.hostel || '').toLowerCase().includes(q);
      const runnerMatch = (order.assignedRunner || '').toLowerCase().includes(q);
      return idMatch || nameMatch || uidMatch || phoneMatch || roomMatch || hostelMatch || runnerMatch;
    }

    return true;
  });

  // Filter Products for Catalog Tab
  const filteredProducts = products.filter(p => {
    const q = productSearchQuery.toLowerCase().trim();
    return !q || 
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.department && p.department.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q));
  });

  // Action: Mark as Delivered (triggers confirmation modal)
  const handleMarkAsDelivered = (order) => {
    setDeliveryConfirmOrder(order);
  };

  // Action: Confirm and apply Delivered status
  const handleConfirmDelivered = () => {
    if (!deliveryConfirmOrder) return;
    updateOrderStatus(deliveryConfirmOrder.id, 'delivered');
    showToast(`Order #${deliveryConfirmOrder.id} marked as DELIVERED to Room ${deliveryConfirmOrder.customer?.room || ''}!`);
    setDeliveryConfirmOrder(null);
  };

  // Action: Revert to Pending
  const handleRevertToPending = (order) => {
    updateOrderStatus(order.id, 'pending');
    showToast(`Order #${order.id} reverted to PENDING dispatch.`, 'info');
  };

  // Action: Add Manual Walk-in Order
  const handleCreateManualOrder = async (e) => {
    e.preventDefault();
    const isGoldFile = newOrderForm.itemType === 'cu-file-hardbound-gold';
    const unitPrice = isGoldFile ? 40 : 80;
    const qty = Math.max(1, parseInt(newOrderForm.itemQuantity, 10) || 1);
    const sub = unitPrice * qty;
    const slotFee = newOrderForm.isSuperExpress ? 10 : 0;
    const total = sub + slotFee;

    const created = await addManualOrder({
      studentName: newOrderForm.studentName || 'Walk-in Student',
      uid: newOrderForm.uid,
      phone: newOrderForm.phone,
      hostel: newOrderForm.hostel,
      room: newOrderForm.room,
      notes: newOrderForm.notes,
      items: [
        {
          id: newOrderForm.itemType,
          name: isGoldFile ? 'Practical File' : 'Blank A4 Sheets (100 Sheets)',
          quantity: qty,
          price: unitPrice
        }
      ],
      subtotal: sub,
      deliveryFee: slotFee,
      totalAmount: total,
      isSuperExpress: newOrderForm.isSuperExpress,
      status: 'pending',
      paymentMethod: newOrderForm.paymentMethod,
      paymentStatus: 'Paid',
      assignedRunner: newOrderForm.assignedRunner
    });

    setIsAddOrderOpen(false);
    setNewOrderForm({
      studentName: '',
      uid: '',
      phone: '',
      hostel: 'NC 3',
      room: '',
      itemType: 'cu-file-hardbound-gold',
      itemQuantity: 1,
      isSuperExpress: false,
      notes: '',
      paymentMethod: 'Cash on Delivery',
      assignedRunner: 'Vinay (NC Runner)'
    });
    showToast(`New Order #${created?.id || 'Created'} logged as PENDING!`);
  };

  // Action: Save Order Edits
  const handleSaveEditOrder = async (e) => {
    e.preventDefault();
    if (!editingOrder) return;
    await updateOrderDetails(editingOrder.id, {
      customer: {
        name: editingOrder.customer?.name,
        uid: editingOrder.customer?.uid,
        phone: editingOrder.customer?.phone,
        hostel: editingOrder.customer?.hostel,
        room: editingOrder.customer?.room,
        notes: editingOrder.customer?.notes
      },
      room: editingOrder.customer?.room,
      phone: editingOrder.customer?.phone,
      hostel: editingOrder.customer?.hostel,
      notes: editingOrder.customer?.notes,
      assignedRunner: editingOrder.assignedRunner,
      status: editingOrder.status
    });
    setEditingOrder(null);
    showToast(`Order #${editingOrder.id} updated!`);
  };

  // Action: Save Product Price Override
  const handleSavePrice = async (prodId) => {
    await updateProductPrice(prodId, editPrice, editOriginalPrice, editStock);
    setEditingProductId(null);
    showToast(`Updated price to ₹${editPrice} and stock to ${editStock}!`);
  };

  // Action: 1-Click Stock Toggle (ON / OFF)
  const handleToggleStock = async (prodId, nextInStock) => {
    const prod = products.find(p => p.id === prodId);
    if (!prod) return;
    const newStock = nextInStock ? (prod.previousStock && prod.previousStock > 0 ? prod.previousStock : (prod.stock > 0 ? prod.stock : 100)) : 0;
    await updateProductPrice(prodId, prod.price, prod.originalPrice, newStock);
    showToast(`${prod.name}: ${nextInStock ? 'IN STOCK (ON)' : 'NOT AVAILABLE (OFF)'}`);
  };

  // Action: Create Catalog Product
  const handleCreateProduct = async (e) => {
    e.preventDefault();
    await addProduct(newProductForm);
    setIsAddProductOpen(false);
    setNewProductForm({
      name: '',
      category: 'practical-files',
      department: 'Computer Science & IT (CSE/AIT)',
      price: 120,
      originalPrice: 160,
      stock: 50,
      description: '',
      tag: 'Popular'
    });
    showToast('New product added to catalog and synced to cloud!');
  };

  // Action: Test Gateway
  const handleTestGateway = async () => {
    setIsTestingGateway(true);
    setGatewayTestResult(null);
    try {
      const res = await testRazorpayConnectionApi({
        keyId: gwKeyId,
        keySecret: gwSecretKey
      });
      setGatewayTestResult(res);
      if (res.success) {
        showToast('Razorpay Gateway connection verified successfully!');
      }
    } catch (err) {
      setGatewayTestResult({ success: false, error: err.message || 'Connection failed.' });
    } finally {
      setIsTestingGateway(false);
    }
  };

  // Action: Save Gateway Credentials
  const handleSaveGateway = async () => {
    if (!gwKeyId.trim() || !gwSecretKey.trim()) {
      showToast('Please enter both Razorpay Key ID and Key Secret.', 'error');
      return;
    }
    showToast('Verifying & activating credentials on server...');
    const result = await updateRazorpayCredentials(gwKeyId, gwSecretKey);
    if (result && result.success) {
      showToast(result.message || 'Razorpay credentials verified & live on server!');
      setGatewayTestResult({ success: true, message: result.message || 'Live connection verified & active!' });
    } else {
      showToast(result?.error || 'Failed to save credentials on server.', 'error');
      setGatewayTestResult({ success: false, error: result?.error || 'Failed to activate credentials.' });
    }
  };

  // Action: Save Storefront Settings
  const handleSaveStorefront = () => {
    updateStoreSettings(storeForm);
    showToast('Storefront configurations saved & active!');
  };

  // Action: Export CSV
  const handleExportCsv = () => {
    if (orders.length === 0) {
      showToast('No orders to export.', 'info');
      return;
    }
    const headers = ['Order ID', 'Status', 'Date', 'Delivered At', 'Student Name', 'UID', 'Phone', 'Hostel', 'Room', 'Delivery Type', 'Total (INR)', 'Runner'];
    const rows = orders.map(o => [
      o.id,
      o.status === 'delivered' ? 'Delivered' : 'Pending',
      `"${o.date || ''}"`,
      `"${o.deliveredAt || ''}"`,
      `"${o.customer?.name || ''}"`,
      `"${o.customer?.uid || ''}"`,
      `"${o.customer?.phone || ''}"`,
      `"${o.customer?.hostel || ''}"`,
      `"${o.customer?.room || ''}"`,
      `"${o.deliverySlot || 'Regular'}"`,
      o.totalAmount || o.total || o.subtotal || 0,
      `"${o.assignedRunner || ''}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `cu_store_orders_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Orders report exported to CSV!');
  };

  return (
    <div className="min-h-screen bg-[#070B13] text-slate-100 flex flex-col font-sans pb-24 sm:pb-16">
      
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 border ${
          toast.type === 'info' 
            ? 'bg-blue-600 text-white border-blue-400/40 shadow-blue-500/20' 
            : 'bg-emerald-500 text-slate-950 border-emerald-400/50 shadow-emerald-500/25'
        }`}>
          <CheckCircle2 className="w-4 h-4 stroke-[3]" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Top Manager Command Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-2xl border-b border-slate-800 shadow-2xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-18 landscape:h-13 flex items-center justify-between">
          
          {/* Brand & Portal Info */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-blue-500 p-0.5 shadow-lg shadow-emerald-500/20 shrink-0">
              <div className="w-full h-full bg-slate-950 rounded-[10px] sm:rounded-[14px] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-black text-sm sm:text-xl text-white tracking-tight truncate">
                  admin Admin
                </span>
                <span className="hidden xs:inline-flex text-[9px] sm:text-[10px] font-black uppercase px-1.5 sm:px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap shrink-0">
                  Operations Hub
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium truncate hidden sm:block">
                Chandigarh University • Central Dispatch Desk
              </p>
            </div>
          </div>

          {/* Right Action Tools */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            
            {/* Audio Toggle */}
            <button
              type="button"
              onClick={() => {
                setAudioEnabled(!audioEnabled);
                showToast(`Sound chime ${!audioEnabled ? 'enabled' : 'muted'}`, 'info');
              }}
              className={`p-2 sm:p-2.5 rounded-xl border text-xs transition-colors cursor-pointer min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center ${
                audioEnabled 
                  ? 'bg-slate-900 border-slate-800 text-emerald-400 hover:border-emerald-500/40' 
                  : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
              title={audioEnabled ? "Sound enabled" : "Sound muted"}
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Link to Student Website */}
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-all min-h-[40px]"
              title="Open Student Hub (cu-store on port 5173)"
            >
              <Store className="w-3.5 h-3.5 text-emerald-400" />
              <span>Student Store</span>
              <ExternalLink className="w-3 h-3 text-slate-500" />
            </a>

            {/* Cloud Sync Refresh */}
            <button
              type="button"
              onClick={() => { loadProducts(); loadOrders(); showToast('Syncing orders with cloud...'); }}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center"
              title="Refresh Orders & Cloud Data"
            >
              <RefreshCcw className="w-4 h-4" />
            </button>

            {/* Manager Avatar Badge */}
            <div className="hidden lg:flex items-center gap-2.5 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
              <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-[10px] border border-emerald-500/40">
                {currentUser?.name?.slice(0, 2).toUpperCase() || '10'}
              </div>
              <div className="text-left leading-tight">
                <p className="font-bold text-white text-[11px]">{currentUser?.name || 'admin'}</p>
                <p className="text-[9px] text-slate-400">{currentUser?.role || 'Operations Desk'}</p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition-all cursor-pointer min-h-[36px] sm:min-h-[40px]"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Multi-Tab Admin Navigation (Scrollable container for all orientations) */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center gap-1.5 overflow-x-auto py-2 border-t border-slate-900 text-xs font-bold no-scrollbar scroll-smooth">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'orders'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Orders & Dispatch</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              activeTab === 'orders' ? 'bg-slate-950 text-emerald-400 font-black' : 'bg-slate-800 text-slate-300'
            }`}>
              {orders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'products'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Products & Catalog</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              activeTab === 'products' ? 'bg-slate-950 text-emerald-400 font-black' : 'bg-slate-800 text-slate-300'
            }`}>
              {products.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('storefront')}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'storefront'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Storefront Announcements</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gateway')}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'gateway'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Razorpay Gateway</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('database')}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'database'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Cloud Database Sync</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 flex-grow space-y-6">
        
        {/* Top KPI Scoreboard: Responsive 2-col in portrait, 4-col in landscape & desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 landscape:grid-cols-4 gap-2.5 sm:gap-4">
          
          {/* Card 1: PENDING ORDERS */}
          <div 
            onClick={() => {
              setActiveTab('orders');
              setStatusTab('pending');
            }}
            className={`p-3.5 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
              statusTab === 'pending' && activeTab === 'orders'
                ? 'bg-amber-500/10 border-amber-500/50 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/30'
                : 'bg-slate-900/90 border-slate-800 hover:border-amber-500/30'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-[10px] sm:text-xs text-amber-400 font-bold uppercase tracking-wider">Pending</span>
                  {pendingCount > 0 && (
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                    </span>
                  )}
                </div>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl landscape:text-2xl font-black text-white mt-1 tracking-tight">
                  {pendingCount}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 font-medium line-clamp-1">
                  Awaiting room drop
                </p>
              </div>
              <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30 group-hover:scale-105 transition-transform shrink-0">
                <Clock className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>

          {/* Card 2: DELIVERED ORDERS */}
          <div 
            onClick={() => {
              setActiveTab('orders');
              setStatusTab('delivered');
            }}
            className={`p-3.5 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
              statusTab === 'delivered' && activeTab === 'orders'
                ? 'bg-emerald-500/10 border-emerald-500/50 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/30'
                : 'bg-slate-900/90 border-slate-800 hover:border-emerald-500/30'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] sm:text-xs text-emerald-400 font-bold uppercase tracking-wider">Delivered</span>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl landscape:text-2xl font-black text-emerald-400 mt-1 tracking-tight">
                  {deliveredCount}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 font-medium line-clamp-1">
                  Completed to rooms
                </p>
              </div>
              <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 group-hover:scale-105 transition-transform shrink-0">
                <CheckCircle2 className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>

          {/* Card 3: TOTAL ORDERS */}
          <div 
            onClick={() => {
              setActiveTab('orders');
              setStatusTab('all');
            }}
            className={`p-3.5 sm:p-5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
              statusTab === 'all' && activeTab === 'orders'
                ? 'bg-blue-500/10 border-blue-500/50 shadow-lg shadow-blue-500/10 ring-1 ring-blue-500/30'
                : 'bg-slate-900/90 border-slate-800 hover:border-blue-500/30'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] sm:text-xs text-blue-400 font-bold uppercase tracking-wider">Total</span>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl landscape:text-2xl font-black text-white mt-1 tracking-tight">
                  {totalOrdersCount}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 font-medium line-clamp-1">
                  Express: <strong className="text-amber-400">{superExpressCount}</strong>
                </p>
              </div>
              <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-blue-500/15 text-blue-400 border border-blue-500/30 group-hover:scale-105 transition-transform shrink-0">
                <Package className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>

          {/* Card 4: TOTAL REVENUE */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 relative overflow-hidden group">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] sm:text-xs text-slate-400 font-bold uppercase tracking-wider">Volume</span>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl landscape:text-2xl font-black text-white mt-1 tracking-tight">
                  ₹{totalRevenue.toLocaleString('en-IN')}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 font-medium line-clamp-1">
                  {orders.length > 0 ? `${Math.round((deliveredCount / orders.length) * 100)}% done` : '0% done'}
                </p>
              </div>
              <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-purple-500/15 text-purple-400 border border-purple-500/30 group-hover:scale-105 transition-transform shrink-0">
                <Truck className="w-4 h-4 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>

        </div>

        {/* TAB 1: ORDERS & DISPATCH CONSOLE */}
        {activeTab === 'orders' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* PRIMARY STATUS TABS (Pending & Delivered Filters + Actions) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 bg-slate-900/80 p-2 sm:p-2.5 rounded-2xl border border-slate-800">
              
              {/* Status Tabs */}
              <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setStatusTab('pending')}
                  className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    statusTab === 'pending'
                      ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Pending</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    statusTab === 'pending' ? 'bg-slate-950 text-amber-400' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {pendingCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusTab('delivered')}
                  className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    statusTab === 'delivered'
                      ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Delivered</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    statusTab === 'delivered' ? 'bg-slate-950 text-emerald-400' : 'bg-emerald-500/20 text-emerald-300'
                  }`}>
                    {deliveredCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStatusTab('all')}
                  className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    statusTab === 'all'
                      ? 'bg-slate-100 text-slate-950 shadow-lg'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  <span>All ({totalOrdersCount})</span>
                </button>
              </div>

              {/* Quick Action Buttons */}
              <div className="flex items-center gap-2 justify-end">

                {/* Export CSV */}
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-all cursor-pointer"
                  title="Download CSV report"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>

                {/* Refresh Live Orders */}
                <button
                  type="button"
                  onClick={() => {
                    loadOrders();
                    showToast("Orders refreshed from live database");
                  }}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-xs font-bold transition-all cursor-pointer"
                  title="Refresh Orders"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* SEARCH & FILTERS BAR */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 bg-slate-900/60 p-2.5 sm:p-3.5 rounded-2xl border border-slate-800/80">
              
              {/* Search Input */}
              <div className="relative flex-grow max-w-lg">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search order ID, student, UID, room..."
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl pl-10 pr-8 py-2.5 text-xs text-white placeholder:text-slate-600 outline-none transition-all"
                />
                {orderSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setOrderSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Dropdowns & View Mode */}
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                {/* Hostel Filter */}
                <select
                  value={hostelFilter}
                  onChange={(e) => setHostelFilter(e.target.value)}
                  className="w-full sm:w-auto bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-300 font-semibold outline-none focus:border-emerald-500"
                >
                  <option value="all">All Hostels</option>
                  <option value="zakir">Zakir Blocks</option>
                  <option value="nc">NC Blocks</option>
                  <option value="kc">KC Towers</option>
                  <option value="other">Other Hostels</option>
                </select>

                {/* Speed Filter */}
                <select
                  value={speedFilter}
                  onChange={(e) => setSpeedFilter(e.target.value)}
                  className="w-full sm:w-auto bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-300 font-semibold outline-none focus:border-emerald-500"
                >
                  <option value="all">All Speeds</option>
                  <option value="express">⚡ Express Only</option>
                  <option value="regular">Regular Only</option>
                </select>

                {/* Cards vs Table View Toggle */}
                <div className="col-span-2 sm:col-span-1 flex items-center justify-center bg-slate-950 p-0.5 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      viewMode === 'cards' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Card Grid View"
                  >
                    Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      viewMode === 'table' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                    title="Table View"
                  >
                    Table
                  </button>
                </div>
              </div>
            </div>

            {/* ORDER LISTING: CARDS OR TABLE */}
            {filteredOrders.length === 0 ? (
              <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-800/80 flex items-center justify-center mx-auto text-slate-500">
                  <Package className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-white">No {statusTab} orders found</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    {orderSearchQuery || hostelFilter !== 'all' 
                      ? 'Try adjusting your search query or hostel filters.'
                      : `Currently there are no ${statusTab} orders in the CU Store queue.`}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSearchQuery('');
                      setHostelFilter('all');
                      setSpeedFilter('all');
                      setStatusTab('all');
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            ) : viewMode === 'cards' ? (
              /* CARD GRID VIEW (Manager Portal Signature Layout) */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 landscape:grid-cols-2 gap-3.5 sm:gap-5">
                {filteredOrders.map(order => {
                  const isDelivered = order.status === 'delivered';
                  const isExpress = order.isSuperExpress || 
                    order.deliveryOption === 'super-express' || 
                    (order.deliverySlot || '').toLowerCase().includes('super') || 
                    (order.deliverySlot || '').toLowerCase().includes('express');
                  const rawPhone = order.customer?.phone || '';
                  const studentPhone = rawPhone.replace(/\D/g, '').slice(-10);
                  const waLink = studentPhone.length === 10 ? `https://wa.me/91${studentPhone}?text=${encodeURIComponent(`Hello ${order.customer?.name || 'Student'}, this is from CU Campus Store regarding your order #${order.id} for Room ${order.customer?.room || ''}, ${order.customer?.hostel || ''}.`)}` : null;

                  return (
                    <div 
                      key={order.id}
                      className={`bg-slate-900/90 border rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col justify-between transition-all relative overflow-hidden ${
                        isDelivered 
                          ? 'border-emerald-500/30 hover:border-emerald-500/60' 
                          : 'border-amber-500/40 hover:border-amber-500/70 shadow-amber-500/5'
                      }`}
                    >
                      {/* Top Status & ID Bar */}
                      <div>
                        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800/80">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-sm sm:text-base text-white">
                                {order.id}
                              </span>
                              {isExpress && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-black border border-amber-500/30 flex items-center gap-1">
                                  ⚡ 30m Express
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-500" />
                              <span>{order.date || 'Today'}</span>
                            </p>
                          </div>

                          {/* Primary Status Badge */}
                          <span className={`px-2.5 py-1 rounded-xl text-[10px] sm:text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 border shrink-0 ${
                            isDelivered
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-400 border-amber-500/40 animate-pulse'
                          }`}>
                            {isDelivered ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                                <span>Delivered</span>
                              </>
                            ) : (
                              <>
                                <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                                <span>Pending</span>
                              </>
                            )}
                          </span>
                        </div>

                        {/* Delivery Location Highlight with Direct Call & WhatsApp buttons */}
                        <div className="my-3 p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                              <MapPin className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-black text-white truncate">
                                {order.customer?.hostel || 'CU Hostel'}
                              </p>
                              <p className="text-xs font-black text-emerald-400 truncate">
                                Room {order.customer?.room || 'Desk Drop'}
                              </p>
                            </div>
                          </div>

                          {/* Call & WhatsApp Direct Actions for Runner */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {studentPhone.length >= 10 && (
                              <a
                                href={`tel:${studentPhone}`}
                                className="flex items-center justify-center w-8 h-8 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 border border-blue-500/30 transition-colors"
                                title="Direct Phone Call"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {waLink && (
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold transition-colors"
                                title="Chat with student on WhatsApp"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span className="hidden xs:inline">WhatsApp</span>
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Student Details */}
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Student:</span>
                            <span className="font-bold text-white truncate max-w-[180px]">
                              {order.customer?.name || 'CU Student'} {order.customer?.uid ? `(${order.customer.uid})` : ''}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">Phone:</span>
                            <span className="font-mono text-slate-300 font-semibold">{order.customer?.phone || 'N/A'}</span>
                          </div>
                          {order.customer?.notes && (
                            <div className="pt-1 text-[11px] text-amber-300/90 italic bg-amber-500/5 p-2 rounded-lg border border-amber-500/10">
                              "{order.customer.notes}"
                            </div>
                          )}
                        </div>

                        {/* Ordered Items List */}
                        <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-1.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Items Ordered ({order.items?.length || 1})
                          </p>
                          <div className="space-y-1">
                            {order.items?.map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between text-xs">
                                <span className="text-slate-200 truncate max-w-[200px]">
                                  {item.quantity || 1}x {item.name}
                                </span>
                                <span className="font-semibold text-slate-400">
                                  ₹{(Number(item.price) || 0) * (item.quantity || 1)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Total & Payment */}
                        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Total Bill</span>
                            <p className="text-lg font-black text-emerald-400">
                              ₹{order.totalAmount || order.total || order.subtotal || 40}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Runner</span>
                            <p className="text-xs font-bold text-slate-300 truncate max-w-[140px]">
                              {order.assignedRunner || 'Unassigned'}
                            </p>
                          </div>
                        </div>

                        {/* Delivery Timestamp if delivered */}
                        {isDelivered && order.deliveredAt && (
                          <div className="mt-2 text-[10px] text-emerald-400/90 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 text-center font-semibold">
                            Delivered at: {order.deliveredAt}
                          </div>
                        )}
                      </div>

                      {/* BOTTOM ACTIONS: Mark as Delivered / Revert */}
                      <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
                        {!isDelivered ? (
                          <button
                            type="button"
                            onClick={() => handleMarkAsDelivered(order)}
                            className="w-full py-3 rounded-xl font-black text-xs flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer min-h-[44px]"
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                            <span>✓ Mark as Delivered</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRevertToPending(order)}
                            className="w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/20 active:scale-95 transition-all cursor-pointer min-h-[40px]"
                          >
                            <RefreshCcw className="w-3.5 h-3.5" />
                            <span>↩ Revert to Pending</span>
                          </button>
                        )}

                        {/* Auxiliary Actions: Packing Slip, Edit, Delete */}
                        <div className="flex items-center justify-between text-xs pt-1">
                          <button
                            type="button"
                            onClick={() => setActiveSlipOrder(order)}
                            className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer py-1.5 px-2 rounded-lg hover:bg-slate-800"
                          >
                            <Printer className="w-3.5 h-3.5 text-slate-500" />
                            <span>Packing Slip</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingOrder(JSON.parse(JSON.stringify(order)))}
                              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                              title="Edit Order"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete order #${order.id}?`)) {
                                  deleteOrder(order.id);
                                  showToast(`Order #${order.id} deleted.`, 'info');
                                }
                              }}
                              className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                              title="Delete Order"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              /* TABLE VIEW */
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
                      <tr>
                        <th className="py-3.5 px-4">Order ID & Time</th>
                        <th className="py-3.5 px-4">Student</th>
                        <th className="py-3.5 px-4">Hostel / Room</th>
                        <th className="py-3.5 px-4">Items</th>
                        <th className="py-3.5 px-4">Total</th>
                        <th className="py-3.5 px-4">Runner</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Fulfillment Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {filteredOrders.map(order => {
                        const isDelivered = order.status === 'delivered';
                        const isExpress = order.isSuperExpress || 
                          order.deliveryOption === 'super-express' || 
                          (order.deliverySlot || '').toLowerCase().includes('super') || 
                          (order.deliverySlot || '').toLowerCase().includes('express');
                        return (
                          <tr key={order.id} className="hover:bg-slate-800/40 transition-colors">
                            {/* ID */}
                            <td className="py-3.5 px-4">
                              <span className="font-mono font-bold text-white">{order.id}</span>
                              <p className="text-[10px] text-slate-500 mt-0.5">{order.date || 'Today'}</p>
                              {isExpress && (
                                <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                                  ⚡ Express
                                </span>
                              )}
                            </td>

                            {/* Student */}
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-white">{order.customer?.name || 'Student'}</p>
                              <p className="text-[10px] text-slate-400">{order.customer?.phone || 'N/A'}</p>
                            </td>

                            {/* Hostel / Room */}
                            <td className="py-3.5 px-4">
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                                {order.customer?.hostel || 'Hostel'}
                              </span>
                              <p className="text-emerald-400 font-bold mt-1">Room {order.customer?.room || 'Desk'}</p>
                            </td>

                            {/* Items */}
                            <td className="py-3.5 px-4">
                              <span className="font-semibold text-slate-200">
                                {order.items?.length || 1} item(s)
                              </span>
                              <p className="text-[10px] text-slate-500 truncate max-w-[160px]">
                                {order.items?.map(i => `${i.quantity || 1}x ${i.name}`).join(', ')}
                              </p>
                            </td>

                            {/* Total */}
                            <td className="py-3.5 px-4">
                              <span className="font-black text-emerald-400 text-sm">
                                ₹{order.totalAmount || order.total || order.subtotal || 40}
                              </span>
                            </td>

                            {/* Runner */}
                            <td className="py-3.5 px-4">
                              <span className="text-[11px] text-slate-300 font-semibold">
                                {order.assignedRunner || 'Unassigned'}
                              </span>
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-4">
                              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 border ${
                                isDelivered 
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' 
                                  : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                              }`}>
                                {isDelivered ? 'Delivered' : 'Pending'}
                              </span>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {!isDelivered ? (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkAsDelivered(order)}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all cursor-pointer shadow-md shadow-emerald-500/20"
                                  >
                                    ✓ Mark Delivered
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleRevertToPending(order)}
                                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold transition-all cursor-pointer"
                                  >
                                    Revert
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setActiveSlipOrder(order)}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                                  title="Print Slip"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}

        {/* TAB 2: PRODUCTS & CATALOG OVERRIDES */}
        {activeTab === 'products' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
              <div className="relative flex-grow max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search catalog by name, category, department..."
                  value={productSearchQuery}
                  onChange={(e) => setProductSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Product</span>
                </button>
              </div>
            </div>

            {/* Products Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredProducts.map(product => {
                const isEditing = editingProductId === product.id;

                return (
                  <div key={product.id} className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 hover:border-slate-700 transition-colors">
                    <div className="flex items-start gap-4">
                      <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                        <ProductImagePlaceholder
                          src={product.image}
                          alt={product.name}
                          category={product.category}
                        />
                      </div>
                      <div className="flex-grow space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                            {product.category}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">{product.id}</span>
                        </div>
                        <h4 className="font-bold text-white text-sm line-clamp-1">{product.name}</h4>
                        <p className="text-[11px] text-slate-400 line-clamp-1">{product.department || 'All Departments'}</p>
                      </div>
                    </div>

                    {/* Pricing & Stock Editing */}
                    {isEditing ? (
                      <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-3 animate-in fade-in text-xs">
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] text-slate-400 font-semibold mb-1">Live Price (₹)</label>
                            <input
                              type="number"
                              value={editPrice}
                              onChange={(e) => setEditPrice(Number(e.target.value))}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 font-semibold mb-1">M.R.P (₹)</label>
                            <input
                              type="number"
                              value={editOriginalPrice}
                              onChange={(e) => setEditOriginalPrice(Number(e.target.value))}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-400 font-semibold mb-1">Stock Status</label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditStock(editStock > 0 ? 0 : 50)}
                                className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                                  editStock > 0
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                }`}
                              >
                                {editStock > 0 ? 'ON (In Stock)' : 'OFF (Not Available)'}
                              </button>
                              <input
                                type="number"
                                value={editStock}
                                onChange={(e) => setEditStock(Number(e.target.value))}
                                className="w-16 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-bold"
                                placeholder="Units"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingProductId(null)}
                            className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 font-bold hover:text-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSavePrice(product.id)}
                            className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black hover:bg-emerald-400"
                          >
                            Save Overrides
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-black text-emerald-400">₹{product.price}</span>
                            {product.originalPrice && (
                              <span className="text-xs text-slate-500 line-through">₹{product.originalPrice}</span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                handleToggleStock(product.id, !(product.stock > 0));
                              }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                                product.stock > 0
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                              }`}
                              title={product.stock > 0 ? "Click to set OFF (Not Available)" : "Click to set ON (In Stock)"}
                            >
                              <span className={`w-2 h-2 rounded-full ${product.stock > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
                              <span>{product.stock > 0 ? 'In Stock (ON)' : 'Not Available (OFF)'}</span>
                            </button>
                            <span className="text-[10px] text-slate-400 font-mono">({product.stock || 0} units)</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProductId(product.id);
                              setEditPrice(product.price);
                              setEditOriginalPrice(product.originalPrice || product.price);
                              setEditStock(product.stock || 50);
                            }}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Modify</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete product "${product.name}"?`)) {
                                deleteProduct(product.id);
                                showToast(`Deleted product ${product.id}`);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: STOREFRONT SETTINGS & ANNOUNCEMENTS */}
        {activeTab === 'storefront' && (
          <div className="max-w-3xl space-y-6 animate-in fade-in duration-200">
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-black text-white">Storefront Live Settings</h3>
                  <p className="text-xs text-slate-400">Control student visibility, order intake, and broadcast messages</p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveStorefront}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Configuration</span>
                </button>
              </div>

              {/* Store Acceptance Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <h4 className="font-bold text-white text-sm">Store Acceptance Status</h4>
                  <p className="text-xs text-slate-400">Toggle whether students can place new delivery orders</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStoreForm(prev => ({ ...prev, isOpen: !prev.isOpen }))}
                  className={`px-4 py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                    storeForm.isOpen 
                      ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20' 
                      : 'bg-rose-500 text-white shadow-lg shadow-rose-500/20'
                  }`}
                >
                  {storeForm.isOpen ? 'STORE OPEN (Accepting Orders)' : 'STORE CLOSED (Orders Paused)'}
                </button>
              </div>

              {/* Broadcast Banner */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  Broadcast Marquee Announcement Banner
                </label>
                <textarea
                  rows={2}
                  value={storeForm.announcementBanner}
                  onChange={(e) => setStoreForm(prev => ({ ...prev, announcementBanner: e.target.value }))}
                  placeholder="Enter message shown on top of the student store..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl p-3 text-xs text-white outline-none"
                />
                <p className="text-[11px] text-slate-500">This announcement scrolls at the very top of all student pages.</p>
              </div>

              {/* Delivery Fees */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Standard Delivery Fee (₹)</label>
                  <input
                    type="number"
                    value={storeForm.standardDeliveryFee}
                    onChange={(e) => setStoreForm(prev => ({ ...prev, standardDeliveryFee: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none font-bold"
                  />
                  <span className="text-[10px] text-slate-500">Set 0 for Free Delivery</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Super Express Delivery Fee (₹)</label>
                  <input
                    type="number"
                    value={storeForm.superExpressDeliveryFee}
                    onChange={(e) => setStoreForm(prev => ({ ...prev, superExpressDeliveryFee: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none font-bold"
                  />
                  <span className="text-[10px] text-slate-500">Priority 30-min drop</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Student Discount (%)</label>
                  <input
                    type="number"
                    value={storeForm.studentDiscountPercent}
                    onChange={(e) => setStoreForm(prev => ({ ...prev, studentDiscountPercent: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none font-bold"
                  />
                  <span className="text-[10px] text-slate-500">Applied automatically at checkout</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: RAZORPAY PAYMENT GATEWAY */}
        {activeTab === 'gateway' && (
          <div className="max-w-2xl space-y-6 animate-in fade-in duration-200">
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-black text-white">Razorpay Payment Gateway Integration</h3>
                  <p className="text-xs text-slate-400">Instant UPI, QR Code, Debit/Credit Cards & NetBanking payments</p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  gwKeyId?.startsWith('rzp_live_')
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : gwKeyId?.startsWith('rzp_test_')
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}>
                  {gwKeyId?.startsWith('rzp_live_') 
                    ? '● Live Production Mode' 
                    : gwKeyId?.startsWith('rzp_test_') 
                    ? '● Live Test Mode (Verified)' 
                    : '○ Credentials Required'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-200 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  Razorpay Production & Live Gateway Setup
                </p>
                <p className="text-emerald-300/80 text-[11px]">
                  Get your Key ID and Key Secret from <a href="https://dashboard.razorpay.com/app/keys" target="_blank" rel="noopener noreferrer" className="underline font-mono text-white">dashboard.razorpay.com &rarr; Settings &rarr; API Keys</a>.
                  When deployed on the internet, paste your live credentials (<span className="font-mono text-white">rzp_live_...</span>) here and click Save. The backend validates and activates them immediately without downtime or redeploying.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">Razorpay Key ID</label>
                <input
                  type="text"
                  value={gwKeyId}
                  onChange={(e) => setGwKeyId(e.target.value)}
                  placeholder="e.g. rzp_test_xxxxxxxx or rzp_live_xxxxxxxx"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white outline-none font-mono focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-300">Razorpay Key Secret</label>
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {showSecret ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showSecret ? 'Hide' : 'Reveal'}</span>
                  </button>
                </div>
                <input
                  type={showSecret ? "text" : "password"}
                  value={gwSecretKey}
                  onChange={(e) => setGwSecretKey(e.target.value)}
                  placeholder="Enter Razorpay Key Secret..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white outline-none font-mono focus:border-emerald-500"
                />
              </div>

              {gatewayTestResult && (
                <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
                  gatewayTestResult.success 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                }`}>
                  {gatewayTestResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{gatewayTestResult.message || gatewayTestResult.error}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleTestGateway}
                  disabled={isTestingGateway}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer"
                >
                  {isTestingGateway ? 'Verifying...' : '⚡ Test Connection'}
                </button>

                <button
                  type="button"
                  onClick={handleSaveGateway}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  Save Credentials
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: DATABASE & CLOUD SYNC */}
        {activeTab === 'database' && (
          <div className="max-w-2xl space-y-6 animate-in fade-in duration-200">
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5">
              <div className="border-b border-slate-800 pb-4">
                <h3 className="text-lg font-black text-white">Supabase Cloud PostgreSQL Database</h3>
                <p className="text-xs text-slate-400">Stores live orders, customer phone numbers, delivery room details, and real-time prices</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Connection Status:</span>
                  <span className={`font-bold ${isSupabaseConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {isSupabaseConnected ? '● Online & Synchronized' : '○ Standalone Preview / Bridge'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Backend API Bridge:</span>
                  <span className="text-emerald-400 font-mono">http://localhost:5000</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Realtime Channel:</span>
                  <span className="text-slate-300 font-mono">public.orders & public.products</span>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    loadProducts();
                    loadOrders();
                    showToast('Data freshly synchronized from cloud database!');
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  <RefreshCcw className="w-4 h-4" />
                  <span>Force Re-sync with Cloud</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* MODAL: CONFIRM MARK AS DELIVERED */}
      {deliveryConfirmOrder && (
        <div 
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setDeliveryConfirmOrder(null)}
        >
          <div 
            className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl shadow-emerald-950/30 space-y-5 animate-in zoom-in-95 duration-150"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="font-black text-white text-base sm:text-lg tracking-tight">
                    Confirm Order Delivery
                  </h3>
                  <p className="text-xs text-slate-400">
                    Mark dispatch as completed
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeliveryConfirmOrder(null)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Order Details Card */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400 font-medium">Order ID</span>
                <span className="font-mono font-bold text-white bg-slate-800/80 px-2 py-0.5 rounded text-[11px]">
                  #{deliveryConfirmOrder.id}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Student</span>
                <span className="font-bold text-white">
                  {deliveryConfirmOrder.customer?.name || 'Student'} ({deliveryConfirmOrder.customer?.uid || 'N/A'})
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Destination</span>
                <span className="font-bold text-emerald-400">
                  {deliveryConfirmOrder.customer?.hostel || 'Hostel'} • Room {deliveryConfirmOrder.customer?.room || 'N/A'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Assigned Runner</span>
                <span className="font-semibold text-slate-300">
                  {deliveryConfirmOrder.assignedRunner || 'Vinay (NC Runner)'}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-slate-400 font-medium">Items & Total</span>
                <span className="font-extrabold text-white text-sm">
                  {deliveryConfirmOrder.items?.length || 1} item(s) • <span className="text-emerald-400">₹{deliveryConfirmOrder.totalAmount || 0}</span>
                </span>
              </div>
            </div>

            {/* Prompt */}
            <p className="text-xs text-slate-300 leading-relaxed bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center">
              Are you sure this order has reached the student? The student will immediately see their tracking status update to <strong className="text-emerald-400">Delivered</strong>.
            </p>

            {/* Actions: Options */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeliveryConfirmOrder(null)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs transition-colors cursor-pointer text-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelivered}
                className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Yes, Confirm Delivered</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD WALK-IN MANUAL ORDER */}
      {isAddOrderOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 p-4 sm:p-5 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">Record Walk-in / Manual Order</h3>
                  <p className="text-[11px] text-slate-400">Instantly queues order as Pending</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOrderOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateManualOrder} className="flex flex-col flex-1 overflow-hidden min-h-0 text-xs">
              <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Student Name</label>
                    <input
                      type="text"
                      required
                      value={newOrderForm.studentName}
                      onChange={e => setNewOrderForm({ ...newOrderForm, studentName: e.target.value })}
                      placeholder="e.g. Aryan Singh"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Student UID</label>
                    <input
                      type="text"
                      value={newOrderForm.uid}
                      onChange={e => setNewOrderForm({ ...newOrderForm, uid: e.target.value })}
                      placeholder="e.g. 22BCS10550"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500 uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Hostel</label>
                    <select
                      value={newOrderForm.hostel}
                      onChange={e => setNewOrderForm({ ...newOrderForm, hostel: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                    >
                      {CU_HOSTELS.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Room Number</label>
                    <input
                      type="text"
                      required
                      value={newOrderForm.room}
                      onChange={e => setNewOrderForm({ ...newOrderForm, room: e.target.value })}
                      placeholder="e.g. 305"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    value={newOrderForm.phone}
                    onChange={e => setNewOrderForm({ ...newOrderForm, phone: e.target.value })}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Stationery Item</label>
                    <select
                      value={newOrderForm.itemType}
                      onChange={e => setNewOrderForm({ ...newOrderForm, itemType: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                    >
                      <option value="cu-file-hardbound-gold">CU Practical File (₹40)</option>
                      <option value="cu-paper-100">Blank A4 Sheets 100s (₹80)</option>
                      <option value="cu-paper-500">Blank A4 Full Ream 500s (₹329)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={newOrderForm.itemQuantity}
                      onChange={e => setNewOrderForm({ ...newOrderForm, itemQuantity: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="isExpressCheck"
                    checked={newOrderForm.isSuperExpress}
                    onChange={e => setNewOrderForm({ ...newOrderForm, isSuperExpress: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500"
                  />
                  <label htmlFor="isExpressCheck" className="text-slate-300 font-semibold cursor-pointer">
                    ⚡ 30-Minute Super Express Priority (+₹10)
                  </label>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 border-t border-slate-800 bg-slate-900/95 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddOrderOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black transition-all cursor-pointer"
                >
                  Create & Queue Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: PACKING SLIP / DISPATCH DOCKET */}
      {activeSlipOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="bg-white text-slate-900 rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 p-4 sm:p-5 shrink-0">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-700 tracking-wider">
                  Chandigarh University Campus Store
                </span>
                <h3 className="font-black text-xl text-slate-900 tracking-tight">
                  Hostel Dispatch Slip
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
              {/* Slip Meta */}
              <div className="bg-slate-100 p-3.5 rounded-2xl space-y-1.5 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Docket / Order:</span>
                  <strong className="text-slate-950">{activeSlipOrder.id}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <strong className={activeSlipOrder.status === 'delivered' ? "text-emerald-700 uppercase" : "text-amber-700 uppercase"}>
                    {activeSlipOrder.status === 'delivered' ? 'Delivered' : 'Pending Fulfillment'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Time Placed:</span>
                  <span>{activeSlipOrder.date || 'Today'}</span>
                </div>
              </div>

              {/* Student Drop Location */}
              <div className="border border-slate-200 p-3.5 rounded-2xl space-y-1 text-xs">
                <p className="text-[10px] uppercase font-bold text-slate-400">Deliver To</p>
                <p className="text-sm font-black text-slate-950">
                  {activeSlipOrder.customer?.name} ({activeSlipOrder.customer?.uid || 'Student'})
                </p>
                <p className="font-bold text-emerald-700">
                  {activeSlipOrder.customer?.hostel} • Room {activeSlipOrder.customer?.room}
                </p>
                <p className="text-slate-600 font-mono">
                  Phone: {activeSlipOrder.customer?.phone}
                </p>
                {activeSlipOrder.customer?.notes && (
                  <p className="text-[11px] text-amber-700 pt-1 italic">
                    Note: "{activeSlipOrder.customer.notes}"
                  </p>
                )}
              </div>

              {/* Items Checklist */}
              <div className="space-y-1.5 text-xs">
                <p className="text-[10px] uppercase font-bold text-slate-400">Items Checklist</p>
                <div className="divide-y divide-slate-100">
                  {activeSlipOrder.items?.map((item, idx) => (
                    <div key={idx} className="py-1.5 flex justify-between items-center">
                      <span className="font-semibold text-slate-800">
                        [ ] {item.quantity || 1}x {item.name}
                      </span>
                      <span className="font-mono text-slate-600">
                        ₹{(Number(item.price) || 0) * (item.quantity || 1)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-black text-sm">
                  <span>Total Amount</span>
                  <span className="text-emerald-700">
                    ₹{activeSlipOrder.totalAmount || activeSlipOrder.total || activeSlipOrder.subtotal}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-3.5 sm:p-4 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-grow py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Runner Docket</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT ORDER DETAILS */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 p-4 sm:p-5 shrink-0">
              <div>
                <h3 className="font-bold text-white text-base">Edit Order #{editingOrder.id}</h3>
                <p className="text-[11px] text-slate-400">Modify room, phone or runner assignment</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1 rounded-lg text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditOrder} className="flex flex-col flex-1 overflow-hidden min-h-0 text-xs">
              <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Hostel</label>
                  <select
                    value={editingOrder.customer?.hostel || ''}
                    onChange={e => setEditingOrder({
                      ...editingOrder,
                      customer: { ...editingOrder.customer, hostel: e.target.value }
                    })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  >
                    {CU_HOSTELS.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Hostel Room</label>
                  <input
                    type="text"
                    value={editingOrder.customer?.room || ''}
                    onChange={e => setEditingOrder({
                      ...editingOrder,
                      customer: { ...editingOrder.customer, room: e.target.value }
                    })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editingOrder.customer?.phone || ''}
                    onChange={e => setEditingOrder({
                      ...editingOrder,
                      customer: { ...editingOrder.customer, phone: e.target.value }
                    })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Assigned Runner</label>
                  <select
                    value={editingOrder.assignedRunner || ''}
                    onChange={e => setEditingOrder({ ...editingOrder, assignedRunner: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  >
                    <option value="Vinay (Zakir Runner)">Vinay (Zakir Runner)</option>
                    <option value="Vinay (NC Runner)">Vinay (NC Runner)</option>
                    <option value="Gurpreet (KC Runner)">Gurpreet (KC Runner)</option>
                    <option value="Unassigned">Unassigned</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Delivery Status</label>
                  <select
                    value={editingOrder.status || 'pending'}
                    onChange={e => setEditingOrder({ ...editingOrder, status: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none focus:border-emerald-500"
                  >
                    <option value="pending">Pending</option>
                    <option value="delivered">Delivered</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 sm:p-4 border-t border-slate-800 bg-slate-900/95 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: ADD PRODUCT MODAL */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
          <form onSubmit={handleCreateProduct} className="max-w-lg w-full max-h-[92vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 p-4 sm:p-5 shrink-0">
              <div>
                <h3 className="text-base font-black text-white">Add New Catalog Product</h3>
                <p className="text-slate-400">Broadcasts to all student shopping devices immediately</p>
              </div>
              <button 
                type="button" 
                onClick={() => setIsAddProductOpen(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={newProductForm.name}
                  onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })}
                  placeholder="e.g. Physics Practical File (Semester 1 & 2)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Category</label>
                  <select
                    value={newProductForm.category}
                    onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none font-bold"
                  >
                    <option value="practical-files">Practical Files</option>
                    <option value="blank-sheets">Blank A4 Sheets</option>
                    <option value="stationery">General Stationery</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Department</label>
                  <select
                    value={newProductForm.department}
                    onChange={(e) => setNewProductForm({ ...newProductForm, department: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none font-bold"
                  >
                    {CU_DEPARTMENTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={newProductForm.price}
                    onChange={(e) => setNewProductForm({ ...newProductForm, price: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Original Price / M.R.P (₹)</label>
                  <input
                    type="number"
                    required
                    value={newProductForm.originalPrice}
                    onChange={(e) => setNewProductForm({ ...newProductForm, originalPrice: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Initial Stock Units</label>
                  <input
                    type="number"
                    required
                    value={newProductForm.stock}
                    onChange={(e) => setNewProductForm({ ...newProductForm, stock: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">Highlight Badge Tag</label>
                  <input
                    type="text"
                    value={newProductForm.tag}
                    onChange={(e) => setNewProductForm({ ...newProductForm, tag: e.target.value })}
                    placeholder="e.g. Best Seller / New"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newProductForm.description}
                  onChange={(e) => setNewProductForm({ ...newProductForm, description: e.target.value })}
                  placeholder="Product specifications, page count, binding type..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white outline-none"
                />
              </div>
            </div>

            <div className="p-3.5 sm:p-4 border-t border-slate-800 bg-slate-900/95 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black shadow-lg shadow-emerald-500/20"
              >
                Publish Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MOBILE STICKY BOTTOM NAVIGATION BAR */}
      <nav 
        aria-label="Mobile Bottom Navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-2xl border-t border-slate-800/90 px-1 py-1 safe-area-bottom flex items-center justify-around shadow-[0_-8px_30px_rgba(0,0,0,0.7)]"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 6px)' }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative ${
            activeTab === 'orders'
              ? 'text-emerald-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <Package className="w-5 h-5" />
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-2 px-1.5 py-0.2 rounded-full text-[9px] font-black bg-amber-500 text-slate-950 ring-2 ring-slate-950">
                {pendingCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-1">Orders</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all ${
            activeTab === 'products'
              ? 'text-emerald-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Tag className="w-5 h-5" />
          <span className="text-[10px] mt-1">Catalog</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('storefront')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all ${
            activeTab === 'storefront'
              ? 'text-emerald-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Megaphone className="w-5 h-5" />
          <span className="text-[10px] mt-1">Notice</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('gateway')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all ${
            activeTab === 'gateway'
              ? 'text-emerald-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CreditCard className="w-5 h-5" />
          <span className="text-[10px] mt-1">Gateway</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('database')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all ${
            activeTab === 'database'
              ? 'text-emerald-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Database className="w-5 h-5" />
          <span className="text-[10px] mt-1">Cloud</span>
        </button>
      </nav>

    </div>
  );
}
