import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  isSupabaseConfigured,
  fetchMyOrdersFromSupabase,
  fetchUserOrdersFromSupabase,
  fetchProductsFromSupabase,
  fetchOrderByIdFromSupabase,
  fetchOrdersByPhoneFromSupabase,
  insertOrderToSupabase,
  updateOrderStatusInSupabase,
  deleteOrderFromSupabase,
  clearAllOrdersInSupabase,
  normalizeOrderFromDb,
  getSupabase
} from '../utils/supabase';
import { INITIAL_PRODUCTS } from '../data/mockProducts';
import { useProducts } from './ProductContext';

const CartContext = createContext(null);

export const getSafeApiBaseUrl = () => {
  try {
    const envUrl = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
    if (!envUrl) return '';
    if (envUrl.includes('supabase.co')) return '';
    if (typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && envUrl.includes('localhost')) {
      return '';
    }
    return envUrl;
  } catch {
    return '';
  }
};

// Function to extract the exact university block code:
// - Zakir A -> 'A'  => CU-A-00000
// - Zakir B -> 'B'  => CU-B-00000
// - Zakir C -> 'C'  => CU-C-00000
// - Zakir D -> 'D'  => CU-D-00000
// - NC 1    -> '1'  => CU-1-00000
// - NC 2    -> '2'  => CU-2-00000
// - NC 3    -> '3'  => CU-3-00000
// ...
// - NC 11   -> '11' => CU-11-00000
export const getHostelBlockCode = (hostel = '') => {
  const h = (hostel || '').trim().toLowerCase();

  // Zakir Blocks: Zakir A, Zakir B, Zakir C, Zakir D
  const zakirMatch = h.match(/zakir\s*([a-z])/i);
  if (zakirMatch) {
    return zakirMatch[1].toUpperCase();
  }
  if (h.includes('zakir')) {
    return 'A';
  }

  // NC Blocks: NC 1 through NC 11
  const ncMatch = h.match(/nc\s*([0-9]+)/i);
  if (ncMatch) {
    return ncMatch[1];
  }
  if (h.includes('nc')) {
    return '1';
  }

  // Kalpana Chawla (KC)
  if (h.includes('kalpana') || h.includes('kc')) {
    const kcMatch = h.match(/tower\s*([a-z])/i);
    return kcMatch ? `KC-${kcMatch[1].toUpperCase()}` : 'KC';
  }

  if (h.includes('shivalik')) return 'SH';
  if (h.includes('tagore')) return 'TG';

  return 'A';
};

// Sequentially increasing order ID generator (e.g. CU-A-00001, CU-1-00002, CU-C-00003...)
export const getNextOrderSequence = () => {
  try {
    const savedSeq = localStorage.getItem('cu_order_sequence');
    let currentSeq = savedSeq ? parseInt(savedSeq, 10) : 0;

    if (isNaN(currentSeq) || currentSeq <= 0) {
      // Find highest existing sequence number from orders
      const savedOrders = localStorage.getItem('cu_orders_v5');
      if (savedOrders) {
        try {
          const parsed = JSON.parse(savedOrders);
          if (Array.isArray(parsed)) {
            parsed.forEach(o => {
              if (o && o.id) {
                const match = o.id.match(/^CU-[A-Za-z0-9]+-(\d+)$/i);
                if (match) {
                  const num = parseInt(match[1], 10);
                  if (!isNaN(num) && num < 100000 && num > currentSeq) {
                    currentSeq = num;
                  }
                }
              }
            });
          }
        } catch { /* ignore */ }
      }
      if (currentSeq <= 0) currentSeq = 0;
    }

    const nextSeq = currentSeq + 1;
    localStorage.setItem('cu_order_sequence', String(nextSeq));
    return nextSeq;
  } catch {
    return 1;
  }
};

export const generateOrderId = (hostel = '') => {
  const block = getHostelBlockCode(hostel);
  const nextSeq = getNextOrderSequence();
  const fiveDigits = String(nextSeq).padStart(5, '0');
  return `CU-${block}-${fiveDigits}`;
};

// Detect practical file items
export const isPracticalFile = (item) => {
  if (!item) return false;
  const name = (item.name || '').toLowerCase();
  const id = (item.id || '').toLowerCase();
  const cat = (item.category || '').toLowerCase();
  return cat === 'practical-files' || 
         id.includes('cu-file') || 
         name.includes('practical file') || 
         name.includes('lab file') || 
         name.includes('hardbound') || 
         name.includes('assignment file') ||
         name.includes('lab manual');
};

// Detect A4 paper / ream items
export const isA4Paper = (item) => {
  if (!item) return false;
  const name = (item.name || '').toLowerCase();
  const id = (item.id || '').toLowerCase();
  const cat = (item.category || '').toLowerCase();
  return cat === 'a4-paper' || 
         id.includes('cu-paper') || 
         name.includes('a4') || 
         name.includes('sheet') || 
         name.includes('ream');
};

export function CartProvider({ children }) {
  const { products } = useProducts();

  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cu_cart');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return [];
  });

  // Always keep cart item prices synchronized with the live product catalog
  useEffect(() => {
    if (!products || products.length === 0) return;

    setCart(prevCart => {
      let changed = false;
      const updated = prevCart.map(item => {
        const matching = products.find(p => p.id === item.id || (item.id === 'cu-file-practical' && p.id === 'cu-file-hardbound-gold'));
        if (matching) {
          const curPrice = Number(matching.price);
          const curOrig = matching.originalPrice !== undefined ? Number(matching.originalPrice) : curPrice;
          if (item.price !== curPrice || item.originalPrice !== curOrig || item.id !== matching.id) {
            changed = true;
            return {
              ...item,
              id: matching.id,
              name: matching.name || item.name,
              price: curPrice,
              originalPrice: curOrig,
              image: matching.image || item.image
            };
          }
        }
        return item;
      });
      if (changed) {
        try { localStorage.setItem('cu_cart', JSON.stringify(updated)); } catch { /* ignore */ }
        return updated;
      }
      return prevCart;
    });
  }, [products]);

  const [orders, setOrders] = useState(() => {
    const saved = localStorage.getItem('cu_orders_v5');
    if (saved) {
      try { 
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map(normalizeOrderFromDb).filter(Boolean);
        }
      } catch { /* ignore */ }
    }
    return [];
  });

  // Storefront Announcements & Live Settings (Synced with Admin & Backend)
  const [storeSettings, setStoreSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('cu_store_settings');
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return {
      isOpen: true,
      announcementBanner: "⚡ Same-Day Room Drops Across All CU Hostels (Zakir, NC & South Campus) • Order Before 11 PM",
      standardDeliveryFee: 0,
      superExpressDeliveryFee: 29,
      studentDiscountPercent: 10,
      minOrderFreeDelivery: 149
    };
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  // Delivery preferences - isolated per device/session
  const [deliveryInfo, setDeliveryInfo] = useState(() => {
    try {
      const saved = localStorage.getItem('cu_delivery_info');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          // If old dummy test data was saved, reset to clean state
          if (parsed.uid === '21BCS10452' && parsed.studentName === 'Mayank Sharma') {
            localStorage.removeItem('cu_delivery_info');
          } else {
            return parsed;
          }
        }
      }
    } catch { /* ignore */ }
    return {
      hostel: "",
      roomNumber: "",
      whatsapp: "",
      studentName: "",
      uid: "",
      deliverySlot: "Regular Delivery",
      deliveryNotes: ""
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem('cu_delivery_info', JSON.stringify(deliveryInfo));
    } catch { /* ignore */ }
  }, [deliveryInfo]);

  useEffect(() => {
    localStorage.setItem('cu_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('cu_orders_v5', JSON.stringify(orders));
  }, [orders]);

  // Student device personal order IDs for strict user privacy & data isolation
  const [myOrderIds, setMyOrderIds] = useState(() => {
    try {
      const saved = localStorage.getItem('cu_my_order_ids');
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('cu_my_order_ids', JSON.stringify(myOrderIds));
    } catch { /* ignore */ }
  }, [myOrderIds]);

  const registerMyOrderId = (orderId) => {
    if (!orderId) return;
    const cleanId = orderId.trim();
    setMyOrderIds(prev => {
      if (prev.includes(cleanId)) return prev;
      const updated = [cleanId, ...prev];
      return updated;
    });
  };

  const trackOrder = async (identifier) => {
    if (!identifier) return false;
    const clean = identifier.trim().toUpperCase();
    const cleanDigits = identifier.replace(/\D/g, '').slice(-10);

    // 1. Check in-memory orders
    const foundById = orders.filter(o => (o.id || '').toUpperCase() === clean);
    if (foundById.length > 0) {
      foundById.forEach(o => registerMyOrderId(o.id));
      return true;
    }

    // 2. Query backend API directly by Order ID
    try {
      const baseUrl = getSafeApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/orders/${clean}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.order) {
          const norm = normalizeOrderFromDb(data.order);
          registerMyOrderId(norm.id);
          setOrders(prev => [norm, ...prev.filter(o => o.id !== norm.id)]);
          return true;
        }
      }
    } catch { /* fallback to database */ }

    // 3. Targeted query directly against database (no full table scan)
    if (isSupabaseConfigured()) {
      try {
        // Targeted query by Order ID
        const remoteOrder = await fetchOrderByIdFromSupabase(clean);
        if (remoteOrder) {
          registerMyOrderId(remoteOrder.id);
          setOrders(prev => [remoteOrder, ...prev.filter(o => o.id !== remoteOrder.id)]);
          return true;
        }

        // Targeted query by 10-digit Phone
        if (cleanDigits.length === 10) {
          const phoneOrders = await fetchOrdersByPhoneFromSupabase(cleanDigits);
          if (phoneOrders && phoneOrders.length > 0) {
            phoneOrders.forEach(o => registerMyOrderId(o.id));
            setOrders(prev => {
              const existingIds = new Set(prev.map(p => p.id));
              const newOnes = phoneOrders.filter(p => !existingIds.has(p.id));
              return [...newOnes, ...prev];
            });
            setDeliveryInfo(prev => ({ ...prev, whatsapp: cleanDigits }));
            return true;
          }
        }
      } catch (err) {
        console.warn("Targeted order track query error:", err);
      }
    }

    return false;
  };

  // Supabase Database Connection & Sync state
  const [isSupabaseConnected, setIsSupabaseConnected] = useState(() => isSupabaseConfigured());
  const [isDbSyncing, setIsDbSyncing] = useState(false);

  // Fetch orders from Supabase on mount, login, or config change
  const reloadSupabaseOrders = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setIsSupabaseConnected(false);
      return;
    }
    setIsDbSyncing(true);
    try {
      // Students: securely query ONLY their orders from database
      const savedOrderIds = (() => {
        try {
          const s = localStorage.getItem('cu_my_order_ids');
          return s ? JSON.parse(s) : [];
        } catch { return []; }
      })();

      const currentUid = (deliveryInfo?.uid || '').trim();
      const currentPhone = (deliveryInfo?.whatsapp || '').replace(/\D/g, '').slice(-10);

      // First attempt: Backend API for server-side verification
      let userOrders = null;
      if (currentUid || currentPhone.length === 10) {
        try {
          const baseUrl = getSafeApiBaseUrl();
          const queryParams = new URLSearchParams();
          if (currentUid) queryParams.append('uid', currentUid);
          if (currentPhone.length === 10) queryParams.append('phone', currentPhone);
          if (savedOrderIds.length > 0) queryParams.append('orderIds', savedOrderIds.join(','));

          const res = await fetch(`${baseUrl}/api/orders/my-orders?${queryParams.toString()}`, {
            signal: AbortSignal.timeout(3500)
          });
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.orders)) {
              userOrders = data.orders.map(normalizeOrderFromDb);
            }
          }
        } catch {
          // Backend offline or unreachable, fall through to direct Supabase query
        }
      }

      // Direct database query fallback
      if (!userOrders) {
        userOrders = await fetchUserOrdersFromSupabase({
          uid: currentUid,
          phone: currentPhone,
          orderIds: savedOrderIds
        });
      }

      const remote = userOrders || [];

      // Synchronize retrieved order IDs to student device state
      if (Array.isArray(remote)) {
        setMyOrderIds(prev => {
          const remoteIds = new Set(remote.map(r => r.id));
          const valid = prev.filter(id => remoteIds.has(id));
          remote.forEach(r => {
            if (r.id && !valid.includes(r.id)) valid.push(r.id);
          });
          return valid;
        });
      }

      if (remote && Array.isArray(remote)) {
        setIsSupabaseConnected(true);
        setOrders(prev => {
          const remoteIds = new Set(remote.map(r => r.id));
          const inFlight = prev.filter(p => {
            if (remoteIds.has(p.id)) return false;
            const createdAtMs = new Date(p.createdAt || p.created_at || 0).getTime();
            return (Date.now() - createdAtMs) < 120000;
          });
          return [...inFlight, ...remote];
        });
      } else {
        setIsSupabaseConnected(false);
      }
    } catch (err) {
      console.warn("Supabase fetch error, fallback to local:", err);
      setIsSupabaseConnected(false);
    } finally {
      setIsDbSyncing(false);
    }
  }, [deliveryInfo?.uid, deliveryInfo?.whatsapp]);

  // Order Purge: deletes all previous orders from state, cache & Supabase
  const clearAllOrders = async () => {
    setOrders([]);
    try {
      localStorage.removeItem('cu_orders_v5');
    } catch { /* ignore */ }
    if (isSupabaseConfigured()) {
      await clearAllOrdersInSupabase();
    }
  };

  useEffect(() => {
    reloadSupabaseOrders();

    const handleConfigChange = () => {
      reloadSupabaseOrders();
    };

    window.addEventListener('cu-supabase-config-changed', handleConfigChange);
    return () => {
      window.removeEventListener('cu-supabase-config-changed', handleConfigChange);
    };
  }, [reloadSupabaseOrders]);

  // Realtime Supabase PostgreSQL change listener (Strictly scoped to protect student privacy)
  useEffect(() => {
    const client = getSupabase();
    if (!client || !isSupabaseConfigured()) return;

    const channel = client
      .channel('cu_orders_realtime_stream')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const newOrder = normalizeOrderFromDb(payload.new);
          if (newOrder) {
            // Only add to state if order belongs to this student
            if (myOrderIds.includes(newOrder.id)) {
              setOrders(prev => {
                if (prev.some(o => o.id === newOrder.id)) return prev;
                return [newOrder, ...prev];
              });
            }
          }
        } else if (payload.eventType === 'UPDATE') {
          const updated = normalizeOrderFromDb(payload.new);
          if (updated) {
            setOrders(prev => prev.map(o => o.id === updated.id ? { ...o, ...updated } : o));
          }
        } else if (payload.eventType === 'DELETE') {
          if (payload.old?.id) {
            setOrders(prev => prev.filter(o => o.id !== payload.old.id));
          }
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setIsSupabaseConnected(true);
        }
      });

    return () => {
      client.removeChannel(channel);
    };
  }, [isSupabaseConnected, myOrderIds]);

  // Realtime multi-tab / multi-window synchronization
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'cu_orders_v5' && e.newValue) {
        try {
          const updated = JSON.parse(e.newValue);
          if (Array.isArray(updated)) {
            setOrders(updated);
          }
        } catch { /* ignore */ }
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Periodic Live Sync with Backend API (Orders & Storefront Announcements)
  useEffect(() => {
    const baseUrl = getSafeApiBaseUrl();

    const syncWithBackend = async () => {
      // 1. Sync Storefront Settings & Announcements
      try {
        const sRes = await fetch(`${baseUrl}/api/settings`);
        if (sRes.ok) {
          const sData = await sRes.json();
          if (sData.success && sData.settings) {
            setStoreSettings(prev => {
              if (JSON.stringify(prev) !== JSON.stringify(sData.settings)) {
                try { localStorage.setItem('cu_store_settings', JSON.stringify(sData.settings)); } catch { /* ignore */ }
                return sData.settings;
              }
              return prev;
            });
          }
        }
      } catch { /* ignore */ }

      // 2. Sync Orders with Backend API
      try {
        const oRes = await fetch(`${baseUrl}/api/orders`);
        if (oRes.ok) {
          const oData = await oRes.json();
          if (oData.success && Array.isArray(oData.orders)) {
            const backendOrders = oData.orders.map(normalizeOrderFromDb).filter(Boolean);
            setOrders(prev => {
              let changed = false;
              const backendMap = new Map(backendOrders.map(o => [o.id, o]));
              
              // A. Sync updated statuses, runners, timestamps on orders currently in memory
              const updated = prev.map(o => {
                const latest = backendMap.get(o.id);
                if (latest) {
                  if (latest.status !== o.status || 
                      latest.deliveredAt !== o.deliveredAt || 
                      latest.assignedRunner !== o.assignedRunner) {
                    changed = true;
                    return { ...o, ...latest };
                  }
                }
                return o;
              });

              // B. Include any orders belonging to student that are on backend
              const currentIds = new Set(updated.map(o => o.id));
              const myIdSet = new Set(myOrderIds || []);
              const currentUid = (deliveryInfo?.uid || '').trim().toUpperCase();
              const currentPhone = (deliveryInfo?.whatsapp || '').replace(/\D/g, '').slice(-10);

              backendOrders.forEach(bo => {
                if (!currentIds.has(bo.id)) {
                  const boPhone = (bo.customer?.phone || '').replace(/\D/g, '').slice(-10);
                  const isPhoneMismatch = currentPhone.length === 10 && boPhone.length >= 8 && currentPhone !== boPhone;
                  if (!isPhoneMismatch) {
                    const isMyId = myIdSet.has(bo.id);
                    const isMyUid = currentUid && (bo.customer?.uid || '').toUpperCase() === currentUid;
                    const isMyPhone = currentPhone.length === 10 && boPhone === currentPhone;
                    if (isMyId || isMyUid || isMyPhone) {
                      changed = true;
                      updated.unshift(bo);
                      currentIds.add(bo.id);
                    }
                  }
                }
              });

              if (changed) {
                try { localStorage.setItem('cu_orders_v5', JSON.stringify(updated)); } catch { /* ignore */ }
                return updated;
              }
              return prev;
            });
          }
        }
      } catch { /* ignore */ }
    };

    syncWithBackend();
    const interval = setInterval(syncWithBackend, 3000);
    return () => clearInterval(interval);
  }, [deliveryInfo, myOrderIds]);

  // Add-on item helper: Pens cannot be sold or checked out individually unless ordering 10 or more pens
  const isPenItem = (item) => {
    if (!item) return false;
    const id = String(item.id || '');
    const cat = String(item.category || '');
    return id.startsWith('cu-pen') || cat === 'essentials';
  };

  const hasMainProduct = (items = cart) => {
    if (!Array.isArray(items) || items.length === 0) return false;
    return items.some(item => !isPenItem(item));
  };

  const getPenCount = (items = cart) => {
    if (!Array.isArray(items)) return 0;
    return items
      .filter(isPenItem)
      .reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  };

  // If cart only has pens, 10 or more pens are fully eligible to checkout!
  // Restricted only when cart has NO main products AND less than 10 pens.
  const isPenOnlyCart = (items = cart) => {
    if (!Array.isArray(items) || items.length === 0) return false;
    if (hasMainProduct(items)) return false;
    const penCount = getPenCount(items);
    return penCount < 10;
  };

  const addToCart = (product, selectedOptions = {}, quantity = 1) => {
    const liveProduct = products?.find(p => p.id === product.id || (product.id === 'cu-file-practical' && p.id === 'cu-file-hardbound-gold')) || product;
    if (liveProduct.stock !== undefined && Number(liveProduct.stock) <= 0) {
      return;
    }
    const currentPrice = Number(liveProduct.price) || Number(product.price) || 40;
    const currentOrigPrice = liveProduct.originalPrice !== undefined ? Number(liveProduct.originalPrice) : (product.originalPrice !== undefined ? Number(product.originalPrice) : currentPrice);

    setCart(prevCart => {
      const optionKey = Object.entries(selectedOptions).sort().map(([k, v]) => `${k}:${v}`).join('|');
      const cartItemId = `${liveProduct.id}-${optionKey}`;

      const existingIndex = prevCart.findIndex(item => item.cartItemId === cartItemId);
      if (existingIndex > -1) {
        const updated = [...prevCart];
        updated[existingIndex].quantity += quantity;
        updated[existingIndex].price = currentPrice;
        updated[existingIndex].originalPrice = currentOrigPrice;
        return updated;
      } else {
        return [
          ...prevCart,
          {
            cartItemId,
            id: liveProduct.id,
            name: liveProduct.name,
            price: currentPrice,
            originalPrice: currentOrigPrice,
            image: liveProduct.image || product.image,
            category: liveProduct.category || product.category,
            aspectRatio: liveProduct.aspectRatio || product.aspectRatio || "4:3",
            selectedOptions,
            quantity
          }
        ];
      }
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (cartItemId) => {
    setCart(prev => prev.filter(item => item.cartItemId !== cartItemId));
  };

  const updateQuantity = (cartItemId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(cartItemId);
    } else {
      setCart(prev => prev.map(item => 
        item.cartItemId === cartItemId ? { ...item, quantity: newQty } : item
      ));
    }
  };

  const clearCart = () => {
    setCart([]);
  };

  const getSubtotal = () => {
    return cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  };

  const getSavings = () => {
    return cart.reduce((acc, item) => {
      const original = item.originalPrice || item.price;
      return acc + ((original - item.price) * item.quantity);
    }, 0);
  };

  const getDeliveryFee = () => {
    const slot = (deliveryInfo.deliverySlot || '').toLowerCase();
    if (slot.includes('super') || slot.includes('express')) {
      return 10;
    }
    return 0;
  };

  const getTotal = () => {
    return getSubtotal() + getDeliveryFee();
  };

  const getItemCount = () => {
    return cart.reduce((acc, item) => acc + item.quantity, 0);
  };

  // Real order creation with CU-A-00000 (Zakir) and CU-1-00000 (NC) formatting
  const placeOrder = (paymentDetails = {}) => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const info = paymentDetails.deliveryInfo || deliveryInfo;
    const hostelName = info.hostel || "NC 3";
    const orderId = paymentDetails.cuOrderId || generateOrderId(hostelName);

    const orderItems = (paymentDetails.items && paymentDetails.items.length > 0)
      ? paymentDetails.items
      : (cart.length > 0 ? [...cart] : [
          {
            id: "cu-file-hardbound-gold",
            name: "Practical File",
            price: 40,
            originalPrice: 60,
            quantity: 1,
            image: "/assets/products/practical-file.png",
            aspectRatio: "3:4"
          }
        ]);

    if (isPenOnlyCart(orderItems)) {
      throw new Error("Pens cannot be ordered alone unless ordering a minimum of 10 pens. Please add a Practical File, A4 Paper, or reach 10 pens.");
    }

    const isSuperExpress = (info.deliverySlot || '').toLowerCase().includes('super') || (info.deliverySlot || '').toLowerCase().includes('express');
    const slotFee = isSuperExpress ? 10 : 0;
    const sub = paymentDetails.subtotal ?? (getSubtotal() || 40);
    const orderTotal = paymentDetails.totalAmount ?? (sub + slotFee);

    const newOrder = {
      id: orderId,
      date: `Today, ${timeString}`,
      createdAt: now.toISOString(),
      customer: {
        name: (info.studentName || '').trim() || "CU Student",
        uid: (info.uid || '').trim(),
        phone: (info.whatsapp || '').trim(),
        hostel: hostelName,
        room: (info.roomNumber || '').trim(),
        notes: (info.deliveryNotes || '').trim()
      },
      items: orderItems,
      subtotal: sub,
      deliveryFee: slotFee,
      totalAmount: orderTotal,
      deliverySlot: isSuperExpress ? "⚡ Super Express Delivery" : "Regular Delivery",
      isSuperExpress: isSuperExpress,
      status: "paid", // Only "paid" or "delivered"
      paymentMethod: paymentDetails.method || "UPI (Instant)",
      paymentStatus: "Paid",
      paymentId: paymentDetails.paymentId || `UPI-TXN-${Date.now().toString().slice(-5)}`,
      assignedRunner: hostelName.toLowerCase().includes('zakir') ? "Vinay (Zakir Runner)" : "Vinay (NC Runner)"
    };

    setOrders(prev => {
      if (prev.some(o => o.id === orderId || (paymentDetails.paymentId && o.paymentId === paymentDetails.paymentId))) {
        return prev;
      }
      return [newOrder, ...prev];
    });
    registerMyOrderId(orderId);
    clearCart();

    // Asynchronously write new order to Supabase cloud database
    if (isSupabaseConfigured()) {
      insertOrderToSupabase(newOrder).catch(err => {
        console.warn("Supabase insertOrder failed:", err);
      });
    }

    // Also push to shared backend API to sync with cu-admin manager portal
    try {
      const apiUrl = (import.meta.env?.VITE_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');
      fetch(`${apiUrl}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder)
      }).catch(() => {});
    } catch { /* ignore */ }

    return newOrder;
  };

  // Status updates: 'pending', 'processing', 'dispatched', 'delivered'
  const updateOrderStatus = (orderId, newStatus) => {
    const isDelivered = newStatus === 'delivered';
    const cleanStatus = isDelivered ? 'delivered' : (newStatus || 'pending');
    const nowIso = new Date().toISOString();
    const nowTime = `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    setOrders(prev => prev.map(order => {
      if (order.id === orderId) {
        return {
          ...order,
          status: cleanStatus,
          deliveredAt: isDelivered ? (order.deliveredAt || nowTime) : null
        };
      }
      return order;
    }));

    // Asynchronously update status in Supabase cloud database
    if (isSupabaseConfigured()) {
      updateOrderStatusInSupabase(orderId, cleanStatus, isDelivered ? nowIso : null).catch(err => {
        console.warn("Supabase updateOrderStatus failed:", err);
      });
    }

    // Also update on shared backend API to sync with cu-admin manager portal
    try {
      const apiUrl = (import.meta.env?.VITE_API_URL || 'http://localhost:5000').trim().replace(/\/+$/, '');
      fetch(`${apiUrl}/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: cleanStatus, deliveredAt: isDelivered ? nowTime : null })
      }).catch(() => {});
    } catch { /* ignore */ }
  };

  // Add manual walk-in / manager-created order
  const addManualOrder = (orderData = {}) => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const hostelName = orderData.hostel || "NC 3";
    const orderId = orderData.id || generateOrderId(hostelName);

    const manualOrder = {
      id: orderId,
      date: `Today, ${timeString}`,
      createdAt: now.toISOString(),
      customer: {
        name: (orderData.studentName || 'CU Student').trim(),
        uid: (orderData.uid || '').trim(),
        phone: (orderData.phone || '').trim(),
        hostel: hostelName,
        room: (orderData.room || '').trim(),
        notes: (orderData.notes || '').trim()
      },
      items: orderData.items || [
        { id: "cu-file-hardbound-gold", name: "Practical File", quantity: 1, price: 40, aspectRatio: "3:4" }
      ],
      subtotal: Number(orderData.subtotal) || 40,
      deliveryFee: Number(orderData.deliveryFee) || 0,
      totalAmount: Number(orderData.totalAmount) || 40,
      total: Number(orderData.totalAmount) || 40,
      deliverySlot: orderData.isSuperExpress ? "⚡ Super Express Delivery" : "Regular Delivery",
      isSuperExpress: Boolean(orderData.isSuperExpress),
      status: orderData.status || "pending",
      paymentMethod: orderData.paymentMethod || "Cash on Delivery",
      paymentStatus: orderData.paymentStatus || "Paid",
      assignedRunner: orderData.assignedRunner || (hostelName.toLowerCase().includes('zakir') ? "Vinay (Zakir Runner)" : "Vinay (NC Runner)")
    };

    setOrders(prev => [manualOrder, ...prev]);
    return manualOrder;
  };

  // Reset orders
  const resetToSampleOrders = () => {
    setOrders([]);
    try {
      localStorage.setItem('cu_orders_v5', JSON.stringify([]));
    } catch { /* ignore */ }
  };

  // Delete / cancel order
  const deleteOrder = (orderId) => {
    setOrders(prev => prev.filter(order => order.id !== orderId));
    if (isSupabaseConfigured()) {
      deleteOrderFromSupabase(orderId).catch(err => {
        console.warn("Supabase deleteOrder failed:", err);
      });
    }
  };

  // Order Modification: update status, runner, room, notes, payment
  const updateOrder = (orderId, updates = {}) => {
    let updatedOrder = null;
    setOrders(prev => prev.map(order => {
      if (order.id === orderId) {
        updatedOrder = {
          ...order,
          ...updates,
          customer: {
            ...order.customer,
            ...(updates.customer || {})
          }
        };
        if (updates.status === 'delivered' && !updatedOrder.deliveredAt) {
          updatedOrder.deliveredAt = new Date().toISOString();
        } else if (updates.status === 'paid') {
          updatedOrder.deliveredAt = null;
        }
        return updatedOrder;
      }
      return order;
    }));

    if (isSupabaseConfigured() && updatedOrder) {
      insertOrderToSupabase(updatedOrder).catch(err => {
        console.warn("Supabase updateOrder failed:", err);
      });
    }
  };

  // Buy Again / Reorder: Safely reorder items from a past order with CURRENT prices & stock validation
  const reorder = async (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || !Array.isArray(order.items) || order.items.length === 0) {
      return { success: false, addedCount: 0, unavailableCount: 0, message: "Order not found or empty" };
    }

    // 1. Fetch live product catalog overrides directly from database
    let dbOverrides = {};
    try {
      dbOverrides = (await fetchProductsFromSupabase()) || {};
    } catch {
      dbOverrides = {};
    }

    const addedItems = [];
    const unavailableItems = [];
    const priceChangedItems = [];

    // 2. Process each product from historical order
    for (const item of order.items) {
      const catalogItem = INITIAL_PRODUCTS.find(p => p.id === item.id);
      const dbOverride = dbOverrides[item.id];

      // Check if product was permanently deleted / discontinued from catalog
      if (!catalogItem && !dbOverride) {
        unavailableItems.push({
          id: item.id,
          name: item.name,
          reason: "Product no longer available in catalog",
          status: "deleted"
        });
        continue;
      }

      // CURRENT price from database (CRITICAL: NEVER reuse old historical price)
      const currentPrice = dbOverride?.price !== undefined
        ? Number(dbOverride.price)
        : (catalogItem?.price !== undefined ? Number(catalogItem.price) : Number(item.price));

      // CURRENT stock from database
      const currentStock = dbOverride?.stock !== undefined
        ? Number(dbOverride.stock)
        : (catalogItem?.stock !== undefined ? Number(catalogItem.stock) : 50);

      // Check stock restrictions (out-of-stock items are NOT added to cart)
      if (currentStock <= 0) {
        unavailableItems.push({
          id: item.id,
          name: catalogItem?.name || item.name,
          reason: "Currently Out of Stock",
          status: "out_of_stock"
        });
        continue;
      }

      // Quantity to add: capped by current stock
      const requestedQty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const qtyToAdd = Math.min(requestedQty, currentStock);

      // Add to cart with CURRENT product metadata and CURRENT price
      const productToAdd = {
        id: item.id,
        name: catalogItem?.name || item.name,
        price: currentPrice, // CRITICAL: Live database price
        originalPrice: dbOverride?.originalPrice || catalogItem?.originalPrice || currentPrice,
        image: catalogItem?.image || item.image,
        category: catalogItem?.category || item.category,
        aspectRatio: catalogItem?.aspectRatio || item.aspectRatio || "4:3",
        selectedOptions: item.selectedOptions || {}
      };

      addToCart(productToAdd, item.selectedOptions || {}, qtyToAdd);

      addedItems.push({
        ...productToAdd,
        quantity: qtyToAdd,
        oldPrice: item.price,
        isPriceChanged: currentPrice !== item.price
      });

      if (currentPrice !== item.price) {
        priceChangedItems.push({
          name: productToAdd.name,
          oldPrice: item.price,
          newPrice: currentPrice
        });
      }
    }

    if (addedItems.length > 0) {
      setIsCartOpen(true);
    }

    return {
      success: addedItems.length > 0,
      addedCount: addedItems.length,
      unavailableCount: unavailableItems.length,
      addedItems,
      unavailableItems,
      priceChanges: priceChangedItems
    };
  };

  // Quick test order generator: rotates through Zakir (A, B, C, D) and NC (1..11)
  const createTestOrder = () => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Rotating sample hostels: Zakir -> Vinay, NC -> Vinay
    const sampleLocations = [
      { hostel: "Zakir A", room: "204", student: "Mayank Sharma", uid: "21BCS10452", runner: "Vinay (Zakir Runner)" },
      { hostel: "Zakir C", room: "312", student: "Aman Verma", uid: "22BCS10243", runner: "Vinay (Zakir Runner)" },
      { hostel: "NC 1", room: "105", student: "Rohit Kumar", uid: "23BCS10891", runner: "Vinay (NC Runner)" },
      { hostel: "NC 3", room: "404", student: "Karan Singh", uid: "21BCS10564", runner: "Vinay (NC Runner)" },
      { hostel: "NC 11", room: "508", student: "Deepak Joshi", uid: "22BCS10377", runner: "Vinay (NC Runner)" },
      { hostel: "Zakir B", room: "118", student: "Sahil Mehta", uid: "21BCS10912", runner: "Vinay (Zakir Runner)" }
    ];
    const picked = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
    const orderId = generateOrderId(picked.hostel);

    const testOrder = {
      id: orderId,
      date: `Today, ${timeString}`,
      createdAt: now.toISOString(),
      customer: {
        name: picked.student,
        uid: picked.uid,
        phone: "+91 91234 56789",
        hostel: picked.hostel,
        room: picked.room,
        notes: `Deliver to ${picked.hostel} room ${picked.room}`
      },
      items: [
        {
          id: "cu-file-hardbound-gold",
          name: "Practical File",
          price: 40,
          quantity: 1,
          image: "/assets/products/practical-file.png",
          aspectRatio: "3:4"
        },
        {
          id: "cu-paper-100",
          name: "Blank A4 Sheets (100 Sheets)",
          price: 80,
          quantity: 1,
          aspectRatio: "4:3"
        }
      ],
      subtotal: 120,
      deliveryFee: 0,
      totalAmount: 120,
      deliverySlot: "⚡ Super Express (30-40 mins)",
      status: "paid",
      paymentMethod: "UPI (Google Pay)",
      paymentStatus: "Paid",
      paymentId: `UPI-TXN-${Date.now().toString().slice(-5)}`,
      assignedRunner: picked.runner
    };
    setOrders(prev => [testOrder, ...prev]);
    return testOrder;
  };

  // Realtime Live Metrics calculation (file sold, avg room delivery, revenue, queue)
  const getLiveMetrics = () => {
    const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    
    let practicalFilesSold = 0;
    let a4ReamsSold = 0;
    let a4SheetsSold = 0;

    orders.forEach(order => {
      (order.items || []).forEach(item => {
        const qty = Number(item.quantity) || 1;
        if (isPracticalFile(item)) {
          practicalFilesSold += qty;
        }
        if (isA4Paper(item)) {
          a4ReamsSold += qty;
          const sheetMatch = (item.name || '').match(/(\d+)\s*sheets?/i);
          const sheets = item.sheetCount || (sheetMatch ? parseInt(sheetMatch[1], 10) : 100);
          a4SheetsSold += sheets * qty;
        }
      });
    });

    const pendingCount = orders.filter(o => o.status === 'paid').length;
    const deliveredOrders = orders.filter(o => o.status === 'delivered');
    const deliveredCount = deliveredOrders.length;

    let avgDeliveryMinutes = 31.4;
    if (deliveredOrders.length > 0) {
      let totalMinutes = 0;
      let countedOrders = 0;

      deliveredOrders.forEach(o => {
        let mins = 0;
        if (o.deliveredAt && o.createdAt) {
          const diff = (new Date(o.deliveredAt).getTime() - new Date(o.createdAt).getTime()) / 60000;
          if (diff >= 3 && diff <= 120) {
            mins = diff;
          }
        }
        if (!mins) {
          const isExpress = (o.deliverySlot || '').toLowerCase().includes('express');
          mins = isExpress ? 28.5 : 34.0;
        }
        totalMinutes += mins;
        countedOrders++;
      });

      if (countedOrders > 0) {
        avgDeliveryMinutes = parseFloat((totalMinutes / countedOrders).toFixed(1));
      }
    }

    return {
      revenue: totalRevenue,
      filesSold: practicalFilesSold,
      reamsSold: a4ReamsSold,
      sheetsSold: a4SheetsSold,
      avgDeliveryMinutes,
      avgDeliveryTime: `${avgDeliveryMinutes} Mins`,
      pendingCount,
      deliveredCount,
      totalOrders: orders.length
    };
  };

  return (
    <CartContext.Provider value={{
      cart,
      orders,
      isCartOpen,
      setIsCartOpen,
      deliveryInfo,
      setDeliveryInfo,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getSubtotal,
      getSavings,
      getDeliveryFee,
      getTotal,
      getItemCount,
      placeOrder,
      updateOrderStatus,
      deleteOrder,
      updateOrder,
      addManualOrder,
      resetToSampleOrders,
      clearAllOrders,
      reorder,
      createTestOrder,
      generateOrderId,
      getHostelBlockCode,
      getLiveMetrics,
      isPracticalFile,
      isA4Paper,
      isSupabaseConnected,
      isDbSyncing,
      reloadSupabaseOrders,
      myOrderIds,
      registerMyOrderId,
      trackOrder,
      isPenItem,
      hasMainProduct,
      getPenCount,
      isPenOnlyCart,
      storeSettings,
      announcementBanner: storeSettings?.announcementBanner || "⚡ Same-Day Room Drops Across All CU Hostels (Zakir, NC & South Campus) • Order Before 11 PM"
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
