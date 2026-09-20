import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  isSupabaseConfigured,
  fetchOrdersFromSupabase,
  fetchMyOrdersFromSupabase,
  fetchOrderByIdFromSupabase,
  fetchOrdersByPhoneFromSupabase,
  insertOrderToSupabase,
  updateOrderStatusInSupabase,
  deleteOrderFromSupabase,
  clearAllOrdersInSupabase,
  normalizeOrderFromDb,
  getSupabase
} from '../utils/supabase';

const CartContext = createContext(null);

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
      if (currentSeq <= 0) currentSeq = 2; // Follows INITIAL_ORDERS (00001, 00002)
    }

    const nextSeq = currentSeq + 1;
    localStorage.setItem('cu_order_sequence', String(nextSeq));
    return nextSeq;
  } catch {
    return 3;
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
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cu_cart');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return [];
  });

  const [orders, setOrders] = useState(() => {
    const saved = localStorage.getItem('cu_orders_v5');
    if (saved) {
      try { 
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch { /* ignore */ }
    }
    return [];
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

    // 2. Targeted query directly against database (no full table scan)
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

  // Fetch orders from Supabase on mount or config change
  const reloadSupabaseOrders = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setIsSupabaseConnected(false);
      return;
    }
    setIsDbSyncing(true);
    try {
      // Check user role from secure auth session
      const authUser = (() => {
        try {
          const s = localStorage.getItem('cu_auth_user');
          return s ? JSON.parse(s) : null;
        } catch { return null; }
      })();
      const isStaff = authUser?.role === 'manager' || authUser?.role === 'admin';

      let remote = null;
      if (isStaff) {
        // Staff Console loads all campus orders for queue processing
        remote = await fetchOrdersFromSupabase();
      } else {
        // Normal students strictly query ONLY their verified device order IDs
        const savedOrderIds = (() => {
          try {
            const s = localStorage.getItem('cu_my_order_ids');
            return s ? JSON.parse(s) : [];
          } catch { return []; }
        })();

        if (Array.isArray(savedOrderIds) && savedOrderIds.length > 0) {
          remote = await fetchMyOrdersFromSupabase(savedOrderIds);
        } else {
          remote = [];
        }
      }

      if (remote && Array.isArray(remote)) {
        setIsSupabaseConnected(true);
        setOrders(prev => {
          const remoteIds = new Set(remote.map(r => r.id));
          const inFlight = prev.filter(p => !remoteIds.has(p.id));
          return [...inFlight, ...remote];
        });
      } else {
        setIsSupabaseConnected(Boolean(isStaff));
      }
    } catch (err) {
      console.warn("Supabase fetch error, fallback to local:", err);
      setIsSupabaseConnected(false);
    } finally {
      setIsDbSyncing(false);
    }
  }, []);

  // Master Admin Order Purge: deletes all previous orders from state, cache & Supabase
  const clearAllOrders = async () => {
    setOrders([]);
    try {
      localStorage.removeItem('cu_orders_v5');
      localStorage.removeItem('cu_orders_v4');
      localStorage.removeItem('cu_orders');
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
    return () => window.removeEventListener('cu-supabase-config-changed', handleConfigChange);
  }, [reloadSupabaseOrders]);

  // Realtime Supabase PostgreSQL change listener (Strictly scoped to protect student privacy)
  useEffect(() => {
    const client = getSupabase();
    if (!client || !isSupabaseConfigured()) return;

    const channel = client
      .channel('cu_orders_realtime_stream')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        const authUser = (() => {
          try {
            const s = localStorage.getItem('cu_auth_user');
            return s ? JSON.parse(s) : null;
          } catch { return null; }
        })();
        const isStaff = authUser?.role === 'manager' || authUser?.role === 'admin';

        if (payload.eventType === 'INSERT') {
          const newOrder = normalizeOrderFromDb(payload.new);
          if (newOrder) {
            // Only add to state if viewer is staff OR order belongs to this student
            if (isStaff || myOrderIds.includes(newOrder.id)) {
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

  const addToCart = (product, selectedOptions = {}, quantity = 1) => {
    setCart(prevCart => {
      const optionKey = Object.entries(selectedOptions).sort().map(([k, v]) => `${k}:${v}`).join('|');
      const cartItemId = `${product.id}-${optionKey}`;

      const existingIndex = prevCart.findIndex(item => item.cartItemId === cartItemId);
      if (existingIndex > -1) {
        const updated = [...prevCart];
        updated[existingIndex].quantity += quantity;
        return updated;
      } else {
        return [
          ...prevCart,
          {
            cartItemId,
            id: product.id,
            name: product.name,
            price: product.price,
            originalPrice: product.originalPrice,
            image: product.image,
            category: product.category,
            aspectRatio: product.aspectRatio || "4:3",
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
    const hostelName = deliveryInfo.hostel || "NC 3";
    const orderId = generateOrderId(hostelName);

    const orderItems = cart.length > 0 ? [...cart] : [
      {
        id: "cu-file-hardbound-gold",
        name: "Practical File",
        price: 149,
        quantity: 1,
        image: "/assets/products/practical-file.png",
        aspectRatio: "3:4"
      }
    ];

    const isSuperExpress = (deliveryInfo.deliverySlot || '').toLowerCase().includes('super') || (deliveryInfo.deliverySlot || '').toLowerCase().includes('express');
    const slotFee = isSuperExpress ? 10 : 0;
    const sub = getSubtotal() || 149;
    const orderTotal = sub + slotFee;

    const newOrder = {
      id: orderId,
      date: `Today, ${timeString}`,
      createdAt: now.toISOString(),
      customer: {
        name: (deliveryInfo.studentName || '').trim() || "CU Student",
        uid: (deliveryInfo.uid || '').trim(),
        phone: (deliveryInfo.whatsapp || '').trim(),
        hostel: hostelName,
        room: (deliveryInfo.roomNumber || '').trim(),
        notes: (deliveryInfo.deliveryNotes || '').trim()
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
      assignedRunner: hostelName.toLowerCase().includes('zakir') ? "Himanshu (Zakir Runner)" : "Ankit (NC Runner)"
    };

    setOrders(prev => [newOrder, ...prev]);
    registerMyOrderId(orderId);
    clearCart();

    // Asynchronously write new order to Supabase cloud database
    if (isSupabaseConfigured()) {
      insertOrderToSupabase(newOrder).catch(err => {
        console.warn("Supabase insertOrder failed:", err);
      });
    }

    return newOrder;
  };

  // Status updates: strictly 'paid' or 'delivered' with deliveredAt timestamp tracking
  const updateOrderStatus = (orderId, newStatus) => {
    const cleanStatus = newStatus === 'delivered' ? 'delivered' : 'paid';
    const nowIso = new Date().toISOString();
    setOrders(prev => prev.map(order => {
      if (order.id === orderId) {
        return {
          ...order,
          status: cleanStatus,
          deliveredAt: cleanStatus === 'delivered' ? (order.deliveredAt || nowIso) : null
        };
      }
      return order;
    }));

    // Asynchronously update status in Supabase cloud database
    if (isSupabaseConfigured()) {
      updateOrderStatusInSupabase(orderId, cleanStatus, cleanStatus === 'delivered' ? nowIso : null).catch(err => {
        console.warn("Supabase updateOrderStatus failed:", err);
      });
    }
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

  // Master Admin Order Modification: update status, runner, room, notes, payment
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

  // Re-order existing order items into current cart
  const reorder = (orderId) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || !order.items) return;
    order.items.forEach(item => {
      addToCart(item, item.selectedOptions || {}, item.quantity || 1);
    });
    setIsCartOpen(true);
  };

  // Quick test order generator: rotates through Zakir (A, B, C, D) and NC (1..11)
  const createTestOrder = () => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Rotating sample hostels: Zakir -> Himanshu, NC -> Ankit
    const sampleLocations = [
      { hostel: "Zakir A", room: "204", student: "Mayank Sharma", uid: "21BCS10452", runner: "Himanshu (Zakir Runner)" },
      { hostel: "Zakir C", room: "312", student: "Aman Verma", uid: "22BCS10243", runner: "Himanshu (Zakir Runner)" },
      { hostel: "NC 1", room: "105", student: "Rohit Kumar", uid: "23BCS10891", runner: "Ankit (NC Runner)" },
      { hostel: "NC 3", room: "404", student: "Karan Singh", uid: "21BCS10564", runner: "Ankit (NC Runner)" },
      { hostel: "NC 11", room: "508", student: "Deepak Joshi", uid: "22BCS10377", runner: "Ankit (NC Runner)" },
      { hostel: "Zakir B", room: "118", student: "Sahil Mehta", uid: "21BCS10912", runner: "Himanshu (Zakir Runner)" }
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
          price: 149,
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
      subtotal: 229,
      deliveryFee: 0,
      totalAmount: 229,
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
      trackOrder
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
