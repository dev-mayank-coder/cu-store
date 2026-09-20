import React, { useState } from 'react';
import { 
  ShieldCheck, TrendingUp, Package, DollarSign, 
  Plus, Trash2, MapPin, Layers, Clock, Search, 
  Check, Save, LogOut, Tag, RefreshCcw, Database,
  Truck, Phone, Edit3, X, Zap 
} from 'lucide-react';
import { useProducts } from '../../context/ProductContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { CU_HOSTELS, CU_DEPARTMENTS } from '../../utils/constants';
import { 
  getCashfreeAppId, 
  setCashfreeAppId, 
  getCashfreeSecretKey, 
  setCashfreeSecretKey, 
  getCashfreeMode, 
  setCashfreeMode, 
  isCashfreeLiveConfigured 
} from '../../utils/cashfree';
import { testCashfreeConnectionApi } from '../../utils/api';
import ProductImagePlaceholder from '../../components/cards/ProductImagePlaceholder';

export default function SuperAdminDashboard() {
  const { products, updateProductPrice, addProduct, deleteProduct, resetProducts } = useProducts();
  const { user, logout } = useAuth();
  const { 
    orders, 
    getLiveMetrics, 
    isPracticalFile, 
    isSupabaseConnected, 
    updateOrder,
    deleteOrder,
    updateOrderStatus,
    updateOrderPayment,
    updateOrderRunner,
    addOrderInternalNote,
    clearAllOrders,
    syncFromSupabase
  } = useCart();
  const liveMetrics = getLiveMetrics();
  
  const [activeTab, setActiveTab] = useState('orders');
  const [cashfreeAppIdInput, setCashfreeAppIdInput] = useState(() => getCashfreeAppId());
  const [cashfreeSecretKeyInput, setCashfreeSecretKeyInput] = useState(() => getCashfreeSecretKey());
  const [cashfreeModeInput, setCashfreeModeInput] = useState(() => getCashfreeMode());
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [isTestingGateway, setIsTestingGateway] = useState(false);
  const [gatewayTestResult, setGatewayTestResult] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderFilterStatus, setOrderFilterStatus] = useState('all'); // 'all' | 'paid' | 'delivered'
  const [orderFilterDelivery, setOrderFilterDelivery] = useState('all'); // 'all' | 'super-express' | 'regular'
  const [editingOrder, setEditingOrder] = useState(null);
  const [orderEditForm, setOrderEditForm] = useState({
    room: '',
    hostel: '',
    phone: '',
    notes: '',
    assignedRunner: '',
    status: 'paid',
    paymentStatus: 'Paid'
  });

  // Editing state for live price changing
  const [editingProductId, setEditingProductId] = useState(null);
  const [editPrice, setEditPrice] = useState(0);
  const [editOriginalPrice, setEditOriginalPrice] = useState(0);
  const [editStock, setEditStock] = useState(0);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(null);

  // Add Product Form State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "practical-files",
    department: "Computer Science & IT (CSE/AIT)",
    price: 120,
    originalPrice: 160,
    stock: 50,
    aspectRatio: "4:3",
    description: "",
    tag: "New Arrival"
  });

  const handleStartEdit = (prod) => {
    setEditingProductId(prod.id);
    setEditPrice(prod.price);
    setEditOriginalPrice(prod.originalPrice || prod.price);
    setEditStock(prod.stock);
  };

  const handleSavePrice = async (productId) => {
    const res = await updateProductPrice(productId, editPrice, editOriginalPrice, editStock);
    setEditingProductId(null);
    if (res && res.error) {
      setSaveSuccessMsg(`Notice: ${res.error}`);
    } else {
      setSaveSuccessMsg(`Price updated to ₹${editPrice} and stock to ${editStock}! Saved to database.`);
    }
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    addProduct(newProduct);
    setIsAddModalOpen(false);
    setNewProduct({
      name: "",
      category: "practical-files",
      department: "Computer Science & IT (CSE/AIT)",
      price: 120,
      originalPrice: 160,
      stock: 50,
      aspectRatio: "4:3",
      description: "",
      tag: "New Arrival"
    });
    setSaveSuccessMsg("New product added to catalog!");
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleSaveCashfreeConfig = () => {
    setCashfreeAppId(cashfreeAppIdInput);
    setCashfreeSecretKey(cashfreeSecretKeyInput);
    setCashfreeMode(cashfreeModeInput);
    setSaveSuccessMsg("Cashfree Gateway configuration saved successfully!");
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  const handleTestGateway = async () => {
    setIsTestingGateway(true);
    setGatewayTestResult(null);
    try {
      const result = await testCashfreeConnectionApi({
        appId: cashfreeAppIdInput,
        secretKey: cashfreeSecretKeyInput,
        mode: cashfreeModeInput
      });
      setGatewayTestResult(result);
    } catch (err) {
      setGatewayTestResult({ success: false, error: err.message });
    } finally {
      setIsTestingGateway(false);
    }
  };

  const handlePurgeOrders = async () => {
    if (window.confirm("⚠️ DANGER: Are you sure you want to permanently delete ALL orders from Supabase database and local storage? This action cannot be undone.")) {
      await clearAllOrders();
      setSaveSuccessMsg("All previous orders permanently purged from Supabase and local storage!");
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    }
  };

  // Strictly only Practical File and Blank A4 Sheets in store catalog
  const allowedProducts = products.filter(p => 
    p.id === 'cu-file-hardbound-gold' || 
    p.category === 'a4-paper' ||
    (p.category === 'practical-files' && p.name.toLowerCase().includes('practical file'))
  );

  const filteredProducts = allowedProducts.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredOrders = orders.filter(order => {
    const matchesStatus = orderFilterStatus === 'all' || order.status === orderFilterStatus;
    const isSuper = (order.isSuperExpress === true) || (order.deliverySlot || '').toLowerCase().includes('express');
    const matchesDelivery = orderFilterDelivery === 'all' || 
      (orderFilterDelivery === 'super-express' && isSuper) ||
      (orderFilterDelivery === 'regular' && !isSuper);
    const query = orderSearchQuery.toLowerCase();
    const matchesSearch = 
      (order.id || '').toLowerCase().includes(query) ||
      (order.customer?.name || '').toLowerCase().includes(query) ||
      (order.customer?.uid || '').toLowerCase().includes(query) ||
      (order.customer?.room || '').toLowerCase().includes(query) ||
      (order.customer?.hostel || '').toLowerCase().includes(query) ||
      (order.assignedRunner || '').toLowerCase().includes(query) ||
      (order.paymentId || '').toLowerCase().includes(query);

    return matchesStatus && matchesDelivery && matchesSearch;
  }).sort((a, b) => {
    const aSuper = (a.isSuperExpress === true) || (a.deliverySlot || '').toLowerCase().includes('express');
    const bSuper = (b.isSuperExpress === true) || (b.deliverySlot || '').toLowerCase().includes('express');
    if (aSuper && !bSuper) return -1;
    if (!aSuper && bSuper) return 1;
    if (a.status !== b.status) {
      if (a.status === 'paid') return -1;
      if (b.status === 'paid') return 1;
    }
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });

  const getDepartmentStats = () => {
    const deptTotals = {
      "Computer Science & IT (CSE/AIT)": 0,
      "Mechanical & Mechatronics": 0,
      "Applied Health Sciences (Pharmacy)": 0,
      "Electrical & Electronics (ECE)": 0,
      "Law & Management": 0
    };

    let totalDeptFiles = 0;

    orders.forEach(order => {
      (order.items || []).forEach(item => {
        if (isPracticalFile(item)) {
          const qty = Number(item.quantity) || 1;
          const name = (item.name || '').toLowerCase();
          const id = (item.id || '').toLowerCase();
          const dept = (item.department || '').toLowerCase();

          if (dept.includes('mech') || id.includes('mech') || name.includes('mech')) {
            deptTotals["Mechanical & Mechatronics"] += qty;
          } else if (dept.includes('pharm') || id.includes('pharm') || name.includes('pharm') || dept.includes('health')) {
            deptTotals["Applied Health Sciences (Pharmacy)"] += qty;
          } else if (dept.includes('ece') || dept.includes('elect') || id.includes('ece') || name.includes('ece')) {
            deptTotals["Electrical & Electronics (ECE)"] += qty;
          } else if (dept.includes('law') || dept.includes('manage') || id.includes('law') || name.includes('law')) {
            deptTotals["Law & Management"] += qty;
          } else {
            deptTotals["Computer Science & IT (CSE/AIT)"] += qty;
          }
          totalDeptFiles += qty;
        }
      });
    });

    return Object.entries(deptTotals).map(([dept, count]) => {
      const sharePct = totalDeptFiles > 0 ? Math.round((count / totalDeptFiles) * 100) : 0;
      return {
        dept,
        count: `${count} File${count === 1 ? '' : 's'} Ordered`,
        share: `${sharePct}%`,
        rawShare: sharePct
      };
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Toast Notification */}
      {saveSuccessMsg && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-2xl shadow-emerald-500/30 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {/* Header with Superuser Badges & Logout */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 text-xs font-bold shadow-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
              <span>Super Administrator Access • Live Price Editor Active</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            CU Central Operations & Pricing Control
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Logged in as <span className="text-white font-semibold">{user?.name || "Dr. Sandeep Oberoi"}</span> ({user?.uid || "ADMIN-001"})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>

          <button
            type="button"
            onClick={resetProducts}
            title="Reset catalog to standard CU items"
            className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <RefreshCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-400 border border-slate-700 hover:border-red-500/30 font-semibold text-xs transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock & Sign Out</span>
          </button>
        </div>
      </div>

      {/* High-Level KPI Summary (Realtime Live Data) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Total Campus Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white">₹{liveMetrics.revenue.toLocaleString('en-IN')}</p>
          <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
            <TrendingUp className="w-3 h-3" />
            <span>⚡ Realtime ({liveMetrics.totalOrders} total orders)</span>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Practical Files Sold</span>
            <Package className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white">{liveMetrics.filesSold.toLocaleString('en-IN')} Files</p>
          <p className="text-[11px] text-indigo-400 font-medium">⚡ Realtime practical file tally</p>
        </div>

        <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>JK A4 Reams Sold</span>
            <Layers className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-black text-white">{liveMetrics.reamsSold} Packs / Reams</p>
          <p className="text-[11px] text-sky-400 font-medium">⚡ {liveMetrics.sheetsSold.toLocaleString('en-IN')} Sheets Dispatched</p>
        </div>

        <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>Avg Room Delivery</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400">{liveMetrics.avgDeliveryTime}</p>
          <p className="text-[11px] text-slate-400">⚡ Live avg across {liveMetrics.deliveredCount} delivered</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 text-xs font-bold overflow-x-auto">
        {[
          { id: 'orders', label: 'All Orders & Master Controls' },
          { id: 'products', label: 'Product Catalog & Live Price Editor' },
          { id: 'hostels', label: 'Hostel Delivery Zones' },
          { id: 'analytics', label: 'Departmental Demand' },
          { id: 'gateway', label: 'Cashfree Gateway' }
        ].map(tab => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 0: All Orders & Master Admin Controls */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {/* Header & Quick Filter Cards */}
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-black text-white">
                    Master Orders Dispatch & Modification Center
                  </h3>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 font-bold">
                    {orders.length} Total Orders
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Full administrative power to view all campus orders, modify status, reassign runners, edit room drops, and cancel orders.
                </p>
              </div>

              {/* Status Indicator & Purge Action */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${
                  isSupabaseConnected 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${isSupabaseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                  <span>{isSupabaseConnected ? 'Live Supabase Sync' : 'Local Storage Mode'}</span>
                </span>

                <button
                  type="button"
                  onClick={handlePurgeOrders}
                  className="px-3 py-1 rounded-xl bg-red-500/15 hover:bg-red-500 text-red-300 hover:text-white text-xs font-bold border border-red-500/30 transition-all cursor-pointer flex items-center gap-1.5"
                  title="Permanently delete all previous orders from Supabase and local storage"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Purge All Orders</span>
                </button>
              </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  placeholder="Search by Order ID (CU-...), Student name, UID, Hostel, Room, Runner, or UPI Txn..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-purple-500 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Status Tabs */}
                {[
                  { id: 'all', label: 'All', count: orders.length },
                  { id: 'paid', label: 'Paid / Queue', count: orders.filter(o => o.status === 'paid').length },
                  { id: 'delivered', label: 'Delivered', count: orders.filter(o => o.status === 'delivered').length }
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOrderFilterStatus(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      orderFilterStatus === f.id
                        ? 'bg-purple-500 text-slate-950 font-black shadow-md'
                        : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className="text-[10px] opacity-75 font-mono">({f.count})</span>
                  </button>
                ))}

                {/* Priority Filter */}
                <select
                  value={orderFilterDelivery}
                  onChange={(e) => setOrderFilterDelivery(e.target.value)}
                  className="bg-slate-950 border border-slate-800 focus:border-purple-500 text-slate-300 text-xs font-semibold rounded-xl px-3 py-1.5 outline-none cursor-pointer"
                >
                  <option value="all">All Delivery Slots</option>
                  <option value="super-express">⚡ Super Express Only</option>
                  <option value="regular">📦 Regular Delivery Only</option>
                </select>
              </div>
            </div>
          </div>

          {/* Orders List / Master Cards */}
          <div className="space-y-4">
            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs">
                No orders match the current search or filters.
              </div>
            ) : (
              filteredOrders.map(order => {
                const isSuper = (order.isSuperExpress === true) || (order.deliverySlot || '').toLowerCase().includes('express');
                const isDelivered = order.status === 'delivered';

                return (
                  <div
                    key={order.id}
                    className={`p-6 rounded-3xl bg-slate-900/90 border transition-all space-y-4 ${
                      isSuper 
                        ? 'border-amber-500/50 shadow-lg shadow-amber-500/5' 
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {/* Top Row: ID, Time, Delivery Banner, Total */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-mono font-black text-white text-sm">{order.id}</span>
                        <span className="text-xs text-slate-400">({order.date})</span>

                        {/* Status Badge */}
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                          isDelivered
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {isDelivered ? '✓ Delivered to Room' : '● Paid • In Dispatch Queue'}
                        </span>

                        {/* Delivery Type Badge */}
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                          isSuper
                            ? 'bg-amber-500 text-slate-950 font-black'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}>
                          {isSuper ? <Zap className="w-3 h-3 fill-slate-950" /> : <Clock className="w-3 h-3 text-slate-400" />}
                          <span>{isSuper ? '⚡ Super Express (+₹10)' : '📦 Regular Delivery'}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="text-base font-black text-white">₹{order.totalAmount}</span>
                          <span className="text-[11px] text-slate-400 block font-mono">{order.paymentMethod}</span>
                        </div>
                      </div>
                    </div>

                    {/* Middle Row: Student, Location, Runner, Payment Info */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      {/* 1. Student Info */}
                      <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-slate-500 block">Student Recipient</span>
                        <p className="font-bold text-white text-sm">{order.customer?.name || 'Student'}</p>
                        <p className="text-slate-400">UID: <span className="text-slate-200 font-mono">{order.customer?.uid || 'N/A'}</span></p>
                        <p className="text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{order.customer?.hostel || 'Hostel'} • Room #{order.customer?.room || 'N/A'}</span>
                        </p>
                        {order.customer?.notes && (
                          <p className="text-[11px] text-amber-400/90 italic pt-1 border-t border-slate-900 mt-1">
                            "{order.customer.notes}"
                          </p>
                        )}
                      </div>

                      {/* 2. Runner & Delivery Assignment */}
                      <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-2 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Assigned Delivery Runner</span>
                          <p className="font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5">
                            <Truck className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>{order.assignedRunner || 'Unassigned'}</span>
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            Slot: <span className="text-slate-200 font-medium">{order.deliverySlot || 'Regular'}</span>
                          </p>
                        </div>

                        {/* Quick Runner Reassign Buttons */}
                        <div className="pt-2 border-t border-slate-900 flex flex-wrap gap-1.5">
                          <span className="text-[10px] text-slate-500 block w-full font-semibold">Quick Reassign:</span>
                          <button
                            type="button"
                            onClick={() => {
                              updateOrder(order.id, { assignedRunner: 'Ankit (NC Runner)' });
                              setSaveSuccessMsg(`Reassigned ${order.id} to Ankit (NC Runner)!`);
                              setTimeout(() => setSaveSuccessMsg(null), 2500);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                              order.assignedRunner?.includes('Ankit')
                                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            Ankit (NC)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateOrder(order.id, { assignedRunner: 'Himanshu (Zakir Runner)' });
                              setSaveSuccessMsg(`Reassigned ${order.id} to Himanshu (Zakir Runner)!`);
                              setTimeout(() => setSaveSuccessMsg(null), 2500);
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                              order.assignedRunner?.includes('Himanshu')
                                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                            }`}
                          >
                            Himanshu (Zakir)
                          </button>
                        </div>
                      </div>

                      {/* 3. Items & Payment Audit */}
                      <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-1.5 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Items Bag & Payment ID</span>
                          <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between items-center text-[11px] text-slate-300">
                                <span className="font-medium">• {item.quantity}x {item.name}</span>
                                <span className="font-mono text-slate-400">₹{item.price * item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-900 text-[11px] flex items-center justify-between text-slate-400">
                          <span>Txn: <span className="font-mono text-slate-300">{order.paymentId || 'N/A'}</span></span>
                          <span className="font-bold text-emerald-400">{order.paymentStatus || 'Paid'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Master Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800 text-xs">
                      {/* Left: Quick Status Modifiers */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-slate-400 font-semibold text-[11px]">Admin Actions:</span>

                        {order.status !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateOrderStatus(order.id, 'paid');
                              setSaveSuccessMsg(`Order ${order.id} status changed to Paid (Queue)!`);
                              setTimeout(() => setSaveSuccessMsg(null), 2500);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 hover:bg-amber-500 hover:text-slate-950 border border-amber-500/30 font-bold transition-all cursor-pointer"
                          >
                            Mark as Paid (In Queue)
                          </button>
                        )}

                        {order.status !== 'delivered' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateOrderStatus(order.id, 'delivered');
                              setSaveSuccessMsg(`Order ${order.id} marked as Delivered!`);
                              setTimeout(() => setSaveSuccessMsg(null), 2500);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-500/30 font-bold transition-all cursor-pointer"
                          >
                            Mark Delivered to Room
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setEditingOrder(order);
                            setOrderEditForm({
                              room: order.customer?.room || '',
                              hostel: order.customer?.hostel || '',
                              phone: order.customer?.phone || '',
                              notes: order.customer?.notes || '',
                              assignedRunner: order.assignedRunner || 'Ankit (NC Runner)',
                              status: order.status || 'paid',
                              paymentStatus: order.paymentStatus || 'Paid'
                            });
                          }}
                          className="px-3 py-1.5 rounded-xl bg-blue-500/15 text-blue-300 hover:bg-blue-500 hover:text-slate-950 border border-blue-500/30 font-bold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit Order Details</span>
                        </button>
                      </div>

                      {/* Right: Communications & Deletion */}
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://wa.me/91${(order.customer?.phone || '9123456789').replace(/[^0-9]/g, '')}?text=Hi%20${encodeURIComponent(order.customer?.name || 'Student')},%20CU%20Central%20Admin%20regarding%20order%20${order.id}.`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold hover:bg-emerald-500/20 transition-colors"
                        >
                          <Phone className="w-3 h-3" />
                          <span>WhatsApp Student</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to permanently delete order ${order.id}?`)) {
                              deleteOrder(order.id);
                              setSaveSuccessMsg(`Order ${order.id} permanently deleted.`);
                              setTimeout(() => setSaveSuccessMsg(null), 2500);
                            }
                          }}
                          className="p-1.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20 transition-colors cursor-pointer"
                          title="Delete Order Permanently"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 1: Product Catalog & Live Price Editor */}
      {activeTab === 'products' && (
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  Live Price & Catalog Control ({products.length} Items)
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Click <span className="text-emerald-400 font-semibold">"Edit Price"</span> on any product to update prices and stock in real time. Changes take effect across the student store immediately.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search items by name or branch..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          {/* Products Table with Inline Price Editor */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
                <tr>
                  <th className="p-3.5">Product & Image Ratio</th>
                  <th className="p-3.5">Section</th>
                  <th className="p-3.5">Selling Price (₹)</th>
                  <th className="p-3.5">Original Price (₹)</th>
                  <th className="p-3.5">Stock</th>
                  <th className="p-3.5 text-right">Superuser Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredProducts.map(prod => {
                  const isEditing = editingProductId === prod.id;
                  return (
                    <tr key={prod.id} className={`transition-colors ${isEditing ? 'bg-purple-950/20' : 'hover:bg-slate-800/30'}`}>
                      {/* Name & Ratio */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0">
                            <ProductImagePlaceholder
                              src={prod.image}
                              alt={prod.name}
                              aspectRatio={prod.aspectRatio || "4:3"}
                              category={prod.category}
                            />
                          </div>
                          <div>
                            <p className="font-bold text-white max-w-xs">{prod.name}</p>
                            <span className="text-[10px] text-slate-500 font-mono">{prod.aspectRatio || "4:3"}</span>
                          </div>
                        </div>
                      </td>

                      {/* Category / Dept */}
                      <td className="p-3.5">
                        <span className="bg-slate-950 px-2 py-1 rounded border border-slate-800 text-[11px] font-medium text-slate-300">
                          {prod.category === 'cu-templates' ? 'CU Template Sheet' : prod.category.replace(/-/g, ' ')}
                        </span>
                      </td>

                      {/* Selling Price */}
                      <td className="p-3.5">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <span className="text-slate-400 font-bold">₹</span>
                            <input
                              type="number"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-20 bg-slate-950 border border-emerald-500/80 rounded-lg px-2 py-1 text-sm font-bold text-emerald-400 outline-none"
                            />
                          </div>
                        ) : (
                          <span className="text-base font-extrabold text-white">₹{prod.price}</span>
                        )}
                      </td>

                      {/* Original Price */}
                      <td className="p-3.5">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <span className="text-slate-400 font-bold">₹</span>
                            <input
                              type="number"
                              value={editOriginalPrice}
                              onChange={(e) => setEditOriginalPrice(e.target.value)}
                              className="w-20 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-300 outline-none"
                            />
                          </div>
                        ) : (
                          <span className="text-slate-500 line-through text-xs font-medium">
                            ₹{prod.originalPrice || prod.price}
                          </span>
                        )}
                      </td>

                      {/* Stock */}
                      <td className="p-3.5">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 outline-none"
                          />
                        ) : (
                          <span className={`font-semibold ${prod.stock < 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                            {prod.stock} in stock
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="p-3.5 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleSavePrice(prod.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProductId(null)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(prod)}
                              className="px-3 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500 text-purple-300 hover:text-white border border-purple-500/30 text-xs font-semibold transition-colors"
                            >
                              Edit Price
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(prod.id)}
                              className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                              title="Delete Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Hostel Delivery Zones */}
      {activeTab === 'hostels' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CU_HOSTELS.map((group, idx) => (
            <div key={idx} className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-bold text-white text-sm">{group.category}</h3>
                </div>
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                  Hostel Delivery Active
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {group.items.map(hostel => (
                  <div key={hostel} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-medium">
                    {hostel}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Department Analytics */}
      {activeTab === 'analytics' && (
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Top Demand by Chandigarh University Department</h3>
            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
              ⚡ Realtime Tally ({liveMetrics.filesSold} Total Files Sold)
            </span>
          </div>
          <div className="space-y-4">
            {getDepartmentStats().map(item => (
              <div key={item.dept} className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold text-white">{item.dept}</span>
                  <span className="text-slate-400">{item.count} ({item.share})</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500" 
                    style={{ width: item.share }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Cashfree Live Gateway Configuration */}
      {activeTab === 'gateway' && (
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>Cashfree Payments Gateway Integration</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Official Cashfree Payments SDK for Chandigarh University student hostel checkouts
              </p>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full border self-start sm:self-auto ${
              cashfreeAppIdInput && cashfreeSecretKeyInput && cashfreeAppIdInput !== 'TEST1029384756'
                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
            }`}>
              {cashfreeAppIdInput && cashfreeSecretKeyInput && cashfreeAppIdInput !== 'TEST1029384756'
                ? '● Official Cashfree Gateway Ready'
                : '○ Sandbox Simulator Active'}
            </span>
          </div>

          {/* Mode Explanation Notice */}
          {(!cashfreeAppIdInput || !cashfreeSecretKeyInput || cashfreeAppIdInput === 'TEST1029384756') ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1.5 leading-relaxed">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <Zap className="w-4 h-4" />
                <span>Currently Running in Preview Sandbox Simulator</span>
              </div>
              <p>
                Real Cashfree API keys are not yet configured. When you test checkout, the website opens the built-in 
                <strong> Cashfree Sandbox Simulator</strong> so orders never fail.
              </p>
              <p className="text-[11px] text-amber-300/80">
                To activate the <strong>official Cashfree native popup modal</strong> with live UPI, QR & Cards, paste your 
                <strong> Cashfree App ID</strong> and <strong>Secret Key</strong> below and click <em>Save Cashfree Config</em>.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2.5">
              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-emerald-300 block">Official Cashfree Gateway Enabled</span>
                <span className="text-[11px] text-emerald-200/90">
                  Customer checkouts will communicate with Cashfree PG to open the official modal checkout popup.
                </span>
              </div>
            </div>
          )}

          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Cashfree App ID (Client ID) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={cashfreeAppIdInput}
                  onChange={(e) => setCashfreeAppIdInput(e.target.value)}
                  placeholder="e.g. TEST10... or 21..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Gateway Environment
                </label>
                <select
                  value={cashfreeModeInput}
                  onChange={(e) => setCashfreeModeInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none cursor-pointer font-bold"
                >
                  <option value="sandbox">Sandbox (Testing / Demo Mode)</option>
                  <option value="production">Production (Real Live Money)</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Cashfree Secret Key <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowSecretKey(!showSecretKey)}
                  className="text-[11px] text-emerald-400 hover:text-emerald-300 cursor-pointer font-medium"
                >
                  {showSecretKey ? 'Hide Secret' : 'Show Secret'}
                </button>
              </div>
              <input
                type={showSecretKey ? 'text' : 'password'}
                value={cashfreeSecretKeyInput}
                onChange={(e) => setCashfreeSecretKeyInput(e.target.value)}
                placeholder="cfsk_ma_... or your secret key"
                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none font-mono"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                Required by Cashfree server to create payment sessions for the official checkout popup.
              </p>
            </div>

            {/* Test Connection Live Result Banner */}
            {gatewayTestResult && (
              <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                gatewayTestResult.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                {gatewayTestResult.success ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="font-bold">
                    {gatewayTestResult.success ? 'Gateway Connection Successful!' : 'Gateway Connection Failed'}
                  </p>
                  <p className="text-[11px] opacity-90">
                    {gatewayTestResult.message || gatewayTestResult.error}
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveCashfreeConfig}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>Save Cashfree Config</span>
              </button>

              <button
                type="button"
                disabled={isTestingGateway || !cashfreeAppIdInput || !cashfreeSecretKeyInput}
                onClick={handleTestGateway}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {isTestingGateway ? (
                  <>
                    <RefreshCcw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                    <span>Pinging Cashfree...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Test Gateway Connection</span>
                  </>
                )}
              </button>
            </div>

            {/* Step by Step Guide */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 space-y-2.5 text-xs">
              <span className="text-white font-bold block flex items-center gap-1.5">
                <span>Where do I find my Cashfree API credentials?</span>
              </span>
              <ol className="space-y-1.5 text-slate-400 text-[11px] list-decimal list-inside leading-relaxed">
                <li>Log in to <a href="https://merchant.cashfree.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline font-semibold">merchant.cashfree.com</a> (or <a href="https://sandbox.cashfree.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline font-semibold">sandbox.cashfree.com</a> for test keys).</li>
                <li>Go to <strong>Payment Gateway → Developers → API Keys</strong>.</li>
                <li>Copy your <strong>App ID</strong> and generate your <strong>Secret Key</strong>, then paste both into the fields above and click <strong>Save Cashfree Config</strong>.</li>
              </ol>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <span className="text-white font-bold block">Supported Cashfree Channels:</span>
              <ul className="grid grid-cols-2 gap-2 text-slate-400 text-[11px]">
                <li>• UPI (Google Pay, PhonePe, Paytm, BHIM)</li>
                <li>• Instant Dynamic Cashfree QR Code</li>
                <li>• Indian & International Debit/Credit Cards</li>
                <li>• Net Banking (50+ Indian Banks)</li>
              </ul>
            </div>

            {/* Supabase Cloud DB Status */}
            <div className="pt-6 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <span>Supabase PostgreSQL Cloud Database</span>
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Realtime sync active for orders and inventory
                  </p>
                </div>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                  isSupabaseConnected 
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' 
                    : 'text-slate-400 bg-slate-800 border-slate-700'
                }`}>
                  {isSupabaseConnected ? '● Cloud DB Connected' : '○ Offline Mode'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white">Add New Practical File or Item</h3>
            
            <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={newProduct.name}
                  onChange={(e) => setNewProduct(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. CU Physics Lab File (Hardbound)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Section / Category</label>
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct(p => ({ ...p, category: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                  >
                    <option value="practical-files">Practical File</option>
                    <option value="a4-paper">Blank A4 Sheets</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Target Department</label>
                  <select
                    value={newProduct.department}
                    onChange={(e) => setNewProduct(p => ({ ...p, department: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                  >
                    {CU_DEPARTMENTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={newProduct.price}
                    onChange={(e) => setNewProduct(p => ({ ...p, price: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Original Price (₹)</label>
                  <input
                    type="number"
                    value={newProduct.originalPrice}
                    onChange={(e) => setNewProduct(p => ({ ...p, originalPrice: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Stock</label>
                  <input
                    type="number"
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct(p => ({ ...p, stock: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={newProduct.description}
                  onChange={(e) => setNewProduct(p => ({ ...p, description: e.target.value }))}
                  placeholder="Key features for student practical files..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold"
                >
                  Create Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Order Details Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-purple-400 tracking-wider">SuperAdmin Master Edit</span>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <span>Modify Order {editingOrder.id}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateOrder(editingOrder.id, {
                  customer: {
                    ...editingOrder.customer,
                    room: orderEditForm.room,
                    hostel: orderEditForm.hostel,
                    phone: orderEditForm.phone,
                    notes: orderEditForm.notes
                  },
                  assignedRunner: orderEditForm.assignedRunner,
                  status: orderEditForm.status,
                  paymentStatus: orderEditForm.paymentStatus
                });
                setEditingOrder(null);
                setSaveSuccessMsg(`Order ${editingOrder.id} updated successfully!`);
                setTimeout(() => setSaveSuccessMsg(null), 3000);
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Hostel Block</label>
                  <select
                    value={orderEditForm.hostel}
                    onChange={(e) => setOrderEditForm(f => ({ ...f, hostel: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white outline-none focus:border-purple-500"
                  >
                    {CU_HOSTELS.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Room Number</label>
                  <input
                    type="text"
                    required
                    value={orderEditForm.room}
                    onChange={(e) => setOrderEditForm(f => ({ ...f, room: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white outline-none focus:border-purple-500 font-mono"
                    placeholder="e.g. 402 or B-204"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Student Phone</label>
                  <input
                    type="text"
                    required
                    value={orderEditForm.phone}
                    onChange={(e) => setOrderEditForm(f => ({ ...f, phone: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white outline-none focus:border-purple-500 font-mono"
                    placeholder="10-digit mobile"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Assigned Runner</label>
                  <select
                    value={orderEditForm.assignedRunner}
                    onChange={(e) => setOrderEditForm(f => ({ ...f, assignedRunner: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white outline-none focus:border-purple-500"
                  >
                    <option value="Ankit (NC Runner)">Ankit (NC Runner)</option>
                    <option value="Himanshu (Zakir Runner)">Himanshu (Zakir Runner)</option>
                    <option value="Rohit (Staff Lead)">Rohit (Staff Lead)</option>
                    <option value="Unassigned">Unassigned</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Order Status</label>
                  <select
                    value={orderEditForm.status}
                    onChange={(e) => setOrderEditForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white outline-none focus:border-purple-500 font-bold"
                  >
                    <option value="paid">paid (In Hub Packing Queue)</option>
                    <option value="delivered">delivered (Delivered to Room)</option>
                    <option value="pending">pending (Awaiting Payment Confirmation)</option>
                    <option value="cancelled">cancelled (Order Cancelled)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Payment Status</label>
                  <select
                    value={orderEditForm.paymentStatus}
                    onChange={(e) => setOrderEditForm(f => ({ ...f, paymentStatus: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white outline-none focus:border-purple-500 font-bold"
                  >
                    <option value="Paid">Paid (Verified)</option>
                    <option value="Pending">Pending</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Delivery Notes / Specific Gate Instructions</label>
                <textarea
                  rows={2}
                  value={orderEditForm.notes}
                  onChange={(e) => setOrderEditForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="e.g., Leave with roommate if not in room..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-slate-950 font-black shadow-lg shadow-purple-500/20 active:scale-95 transition-all"
                >
                  Save Modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
