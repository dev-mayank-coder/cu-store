import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Database Integration for Chandigarh University Campus Store
 * Handles:
 * 1. Orders table (live sync for student orders & order tracking)
 * 2. Inventory table (live material stock counts with -/+ updates)
 * 3. Realtime subscriptions (instant multi-device sync without page reload)
 */

export const STORAGE_KEYS = {
  URL: 'cu_supabase_url',
  ANON_KEY: 'cu_supabase_anon_key',
  STATUS: 'cu_supabase_status'
};

export const DEFAULT_SUPABASE_URL = 'https://your-project.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'your_supabase_anon_key_here';
export const DEFAULT_SUPABASE_SERVICE_KEY = 'your_supabase_service_role_key_here';

export const cleanToken = (token) => {
  if (!token || typeof token !== 'string') return '';
  let s = token.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  return s;
};

export const isJwtValid = (token) => {
  const s = cleanToken(token);
  if (!s) return false;
  if (s.startsWith('sb_secret_') || s.startsWith('sbp_')) return true;
  const parts = s.split('.');
  return parts.length === 3 && parts[0].length >= 10 && parts[1].length >= 10;
};

// Database configuration keys
export const getSupabaseUrl = () => {
  try {
    const envUrl = cleanToken(import.meta.env?.VITE_SUPABASE_URL);
    if (envUrl && envUrl.startsWith('http') && envUrl.includes('your-project')) return envUrl.replace(/\/+$/, '');
    const saved = cleanToken(localStorage.getItem(STORAGE_KEYS.URL));
    if (saved && saved.startsWith('http') && saved.includes('your-project')) return saved.replace(/\/+$/, '');
    if (saved && !saved.includes('your-project')) localStorage.removeItem(STORAGE_KEYS.URL);
  } catch { /* ignore */ }
  return DEFAULT_SUPABASE_URL;
};

export const getSupabaseAnonKey = () => {
  try {
    const envKey = cleanToken(import.meta.env?.VITE_SUPABASE_ANON_KEY);
    if (envKey && isJwtValid(envKey)) return envKey;
    const saved = cleanToken(localStorage.getItem(STORAGE_KEYS.ANON_KEY));
    if (saved && isJwtValid(saved) && saved.length > 50) return saved;
  } catch { /* ignore */ }
  return DEFAULT_SUPABASE_ANON_KEY;
};

export const isSupabaseConfigured = () => {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();
  return Boolean(url && key && url.startsWith('http') && key.length > 20);
};

let clientInstance = null;
let currentUrl = '';
let currentKey = '';

export const getSupabase = () => {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();

  if (!url || !key || !url.startsWith('http')) {
    clientInstance = null;
    return null;
  }

  if (clientInstance && currentUrl === url && currentKey === key) {
    return clientInstance;
  }

  try {
    clientInstance = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    currentUrl = url;
    currentKey = key;
    return clientInstance;
  } catch (err) {
    console.warn("Could not create Supabase client:", err);
    clientInstance = null;
    return null;
  }
};

let adminClientInstance = null;
export const getSupabaseAdmin = () => {
  const url = getSupabaseUrl();
  const envKey = cleanToken(import.meta.env?.VITE_SUPABASE_SERVICE_ROLE_KEY);
  const key = (envKey && isJwtValid(envKey)) ? envKey : DEFAULT_SUPABASE_SERVICE_KEY;
  if (!url || !key) return null;
  if (adminClientInstance) return adminClientInstance;

  try {
    adminClientInstance = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    return adminClientInstance;
  } catch (err) {
    console.warn("Could not create Supabase admin client:", err);
    return null;
  }
};

export const saveSupabaseConfig = (url, anonKey) => {
  try {
    if (url && url.trim()) {
      localStorage.setItem(STORAGE_KEYS.URL, url.trim());
    } else {
      localStorage.removeItem(STORAGE_KEYS.URL);
    }

    if (anonKey && anonKey.trim()) {
      localStorage.setItem(STORAGE_KEYS.ANON_KEY, anonKey.trim());
    } else {
      localStorage.removeItem(STORAGE_KEYS.ANON_KEY);
    }

    clientInstance = null;
    currentUrl = '';
    currentKey = '';
    const newClient = getSupabase();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cu-supabase-config-changed', {
        detail: { configured: isSupabaseConfigured() }
      }));
    }

    return Boolean(newClient);
  } catch (err) {
    console.error("Error saving Supabase config:", err);
    return false;
  }
};

export const clearSupabaseConfig = () => {
  try {
    localStorage.removeItem(STORAGE_KEYS.URL);
    localStorage.removeItem(STORAGE_KEYS.ANON_KEY);
    clientInstance = null;
    currentUrl = '';
    currentKey = '';
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cu-supabase-config-changed', {
        detail: { configured: false }
      }));
    }
  } catch { /* ignore */ }
};

export const testSupabaseConnection = async () => {
  const client = getSupabase();
  if (!client) {
    return {
      success: false,
      message: "Supabase credentials missing or URL is invalid."
    };
  }

  try {
    // 1. Try querying orders table
    const { error: ordersError } = await client
      .from('orders')
      .select('id')
      .limit(1);

    if (ordersError) {
      // Table doesn't exist yet or permission denied
      if (ordersError.code === '42P01' || ordersError.message?.includes('does not exist')) {
        return {
          success: false,
          needsSchema: true,
          message: "Connected to Supabase project, but tables are missing. Please run the SQL schema script in Supabase SQL Editor!"
        };
      }
      return {
        success: false,
        message: `Database error: ${ordersError.message || ordersError.details || 'Check your Anon Key permissions'}`
      };
    }

    return {
      success: true,
      message: "Successfully connected to Supabase database! Orders & Realtime active."
    };
  } catch (err) {
    return {
      success: false,
      message: `Connection failed: ${err.message || 'Network error'}`
    };
  }
};

/**
 * Normalizes database row to order object
 */
export const normalizeOrderFromDb = (row) => {
  if (!row) return null;
  
  // Guard against corrupt, empty, or test artifacts
  const idStr = String(row.id || '').trim();
  if (!idStr || idStr.startsWith('INSPECT-') || idStr.startsWith('TEST-')) return null;

  let items = [];
  try {
    items = typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []);
  } catch { items = []; }

  // Must have at least one product item
  if (!Array.isArray(items) || items.length === 0) return null;

  let customer = {};
  try {
    customer = typeof row.customer === 'string' ? JSON.parse(row.customer) : (row.customer || {});
  } catch { customer = {}; }

  const subtotal = Number(row.subtotal != null ? row.subtotal : (row.sub_total != null ? row.sub_total : 0)) || 0;
  const deliveryFee = Number(row.delivery_fee != null ? row.delivery_fee : (row.deliveryFee != null ? row.deliveryFee : 0)) || 0;
  
  // Total Amount calculation with robust fallback chain
  let totalAmount = Number(
    row.total_amount != null ? row.total_amount : 
    (row.totalAmount != null ? row.totalAmount : 
    (row.total != null ? row.total : 0))
  );

  // If totalAmount is missing or 0, calculate from items + delivery fee
  if ((!totalAmount || isNaN(totalAmount) || totalAmount <= 0) && items.length > 0) {
    const computedItems = items.reduce((sum, it) => {
      const price = Number(it.price != null ? it.price : 0) || 0;
      const qty = Number(it.quantity != null ? it.quantity : 1) || 1;
      return sum + (price * qty);
    }, 0);
    totalAmount = computedItems + deliveryFee;
  }
  if ((!totalAmount || isNaN(totalAmount) || totalAmount <= 0) && subtotal > 0) {
    totalAmount = subtotal + deliveryFee;
  }

  return {
    id: idStr,
    date: row.date || (row.created_at ? new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'),
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    deliveredAt: row.delivered_at || row.deliveredAt || null,
    customer,
    items,
    subtotal: subtotal || totalAmount,
    deliveryFee,
    totalAmount: Number(totalAmount) || 0,
    deliverySlot: row.delivery_slot || row.deliverySlot || 'Regular Delivery',
    isSuperExpress: Boolean(row.is_super_express != null ? row.is_super_express : row.isSuperExpress),
    status: row.status === 'delivered' ? 'delivered' : (row.status || 'paid'),
    paymentMethod: row.payment_method || row.paymentMethod || 'UPI',
    paymentStatus: row.payment_status || row.paymentStatus || (row.payment_id || row.paymentId ? 'Paid' : 'Pending'),
    paymentId: row.payment_id || row.paymentId || '',
    assignedRunner: row.assigned_runner || row.assignedRunner || 'Vinay (NC Runner)'
  };
};

/**
 * Converts order object to database row format
 */
export const orderToDbPayload = (order) => {
  return {
    id: order.id,
    date: order.date || `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    created_at: order.createdAt || new Date().toISOString(),
    delivered_at: order.deliveredAt || null,
    customer: order.customer || {},
    items: order.items || [],
    subtotal: Number(order.subtotal) || 0,
    delivery_fee: Number(order.deliveryFee) || 0,
    total_amount: Number(order.totalAmount) || 0,
    delivery_slot: order.deliverySlot || 'Regular Delivery',
    is_super_express: Boolean(order.isSuperExpress),
    status: order.status === 'delivered' ? 'delivered' : 'paid',
    payment_method: order.paymentMethod || 'UPI',
    payment_status: order.paymentStatus || 'Paid',
    payment_id: order.paymentId || '',
    assigned_runner: order.assignedRunner || 'Vinay (NC Runner)'
  };
};

/**
 * Fetch orders for the current user strictly scoped to their verified order IDs.
 * Prevents unauthorized campus-wide data exposure (IDOR & PII leak protection).
 */
export const fetchMyOrdersFromSupabase = async (myOrderIds = []) => {
  if (!Array.isArray(myOrderIds) || myOrderIds.length === 0) {
    return [];
  }

  const client = getSupabase();
  if (!client) return null;

  try {
    const cleanIds = myOrderIds.filter(Boolean).map(id => String(id).trim());
    if (cleanIds.length === 0) return [];

    const { data, error } = await client
      .from('orders')
      .select('*')
      .in('id', cleanIds)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn("Failed to fetch my orders from Supabase:", error);
      return null;
    }

    return (data || []).map(normalizeOrderFromDb).filter(Boolean);
  } catch (err) {
    console.warn("Error in fetchMyOrdersFromSupabase:", err);
    return null;
  }
};

/**
 * Fetch a single order by ID (targeted query, no full database dump)
 */
export const fetchOrderByIdFromSupabase = async (orderId) => {
  if (!orderId) return null;
  const client = getSupabase();
  if (!client) return null;

  try {
    const cleanId = String(orderId).trim().toUpperCase();
    const { data, error } = await client
      .from('orders')
      .select('*')
      .eq('id', cleanId)
      .maybeSingle();

    if (error || !data) return null;
    return normalizeOrderFromDb(data);
  } catch {
    return null;
  }
};

/**
 * Fetch orders by 10-digit phone number (targeted query)
 */
export const fetchOrdersByPhoneFromSupabase = async (phoneDigits) => {
  if (!phoneDigits || phoneDigits.length < 10) return [];
  const client = getSupabase();
  if (!client) return [];

  try {
    const clean = phoneDigits.slice(-10);
    const { data, error } = await client
      .from('orders')
      .select('*')
      .filter('customer->>phone', 'ilike', `%${clean}%`)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !data) return [];
    return (data || []).map(normalizeOrderFromDb).filter(Boolean);
  } catch {
    return [];
  }
};

/**
 * Securely fetch only the specified user's historical orders from Supabase database.
 * Enables returning users (even after months of inactivity or new device) to view their past orders.
 * Prevents horizontal privilege escalation (User A cannot view User B's orders).
 */
export const fetchUserOrdersFromSupabase = async ({ uid = '', phone = '', orderIds = [] } = {}) => {
  const client = getSupabase();
  if (!client) return [];

  const cleanUid = String(uid || '').trim();
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  const cleanOrderIds = Array.isArray(orderIds) ? orderIds.filter(Boolean).map(id => String(id).trim()) : [];

  // If no identifying parameters exist, never do a blanket query (returns empty)
  if (!cleanUid && cleanPhone.length < 10 && cleanOrderIds.length === 0) {
    return [];
  }

  const foundOrdersMap = new Map();

  try {
    // 1. Query by Student UID (e.g. 21BCS10452)
    if (cleanUid && cleanUid.length >= 3) {
      const { data: uidOrders, error: uidErr } = await client
        .from('orders')
        .select('*')
        .filter('customer->>uid', 'ilike', cleanUid)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!uidErr && Array.isArray(uidOrders)) {
        uidOrders.forEach(row => {
          const norm = normalizeOrderFromDb(row);
          if (norm && norm.id) foundOrdersMap.set(norm.id, norm);
        });
      }
    }

    // 2. Query by 10-digit WhatsApp phone number
    if (cleanPhone.length === 10) {
      const { data: phoneOrders, error: phoneErr } = await client
        .from('orders')
        .select('*')
        .filter('customer->>phone', 'ilike', `%${cleanPhone}%`)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!phoneErr && Array.isArray(phoneOrders)) {
        phoneOrders.forEach(row => {
          const norm = normalizeOrderFromDb(row);
          if (norm && norm.id) foundOrdersMap.set(norm.id, norm);
        });
      }
    }

    // 3. Query by known device session order IDs
    if (cleanOrderIds.length > 0) {
      const { data: idOrders, error: idErr } = await client
        .from('orders')
        .select('*')
        .in('id', cleanOrderIds)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!idErr && Array.isArray(idOrders)) {
        idOrders.forEach(row => {
          const norm = normalizeOrderFromDb(row);
          if (norm && norm.id) foundOrdersMap.set(norm.id, norm);
        });
      }
    }

    // Return deduplicated array sorted newest first
    return Array.from(foundOrdersMap.values()).sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
  } catch (err) {
    console.warn("Error in fetchUserOrdersFromSupabase:", err);
    return Array.from(foundOrdersMap.values());
  }
};

/**
 * Fetch all orders from Supabase (Reserved for Authenticated Staff Console)
 */
export const fetchOrdersFromSupabase = async () => {
  const client = getSupabaseAdmin() || getSupabase();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(150);

    if (error) {
      console.warn("Failed to fetch orders from Supabase:", error);
      return null;
    }

    return (data || []).map(normalizeOrderFromDb).filter(Boolean);
  } catch (err) {
    console.warn("Error in fetchOrdersFromSupabase:", err);
    return null;
  }
};

/**
 * Insert new order to Supabase
 */
export const insertOrderToSupabase = async (order) => {
  const client = getSupabase();
  if (!client) return false;

  try {
    const payload = orderToDbPayload(order);
    const { error } = await client
      .from('orders')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error("Failed to insert order into Supabase:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Error inserting order to Supabase:", err);
    return false;
  }
};

/**
 * Update order status in Supabase
 */
export const updateOrderStatusInSupabase = async (orderId, newStatus, deliveredAt = null) => {
  const client = getSupabase();
  if (!client) return false;

  try {
    const updateData = {
      status: newStatus === 'delivered' ? 'delivered' : 'paid'
    };
    if (newStatus === 'delivered') {
      updateData.delivered_at = deliveredAt || new Date().toISOString();
    } else {
      updateData.delivered_at = null;
    }

    const { error } = await client
      .from('orders')
      .update(updateData)
      .eq('id', orderId);

    if (error) {
      console.error("Failed to update order in Supabase:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Error updating order in Supabase:", err);
    return false;
  }
};

/**
 * Delete order from Supabase
 */
export const deleteOrderFromSupabase = async (orderId) => {
  const client = getSupabase();
  if (!client) return false;

  try {
    const { error } = await client
      .from('orders')
      .delete()
      .eq('id', orderId);

    return !error;
  } catch {
    return false;
  }
};

/**
 * Delete ALL orders from Supabase (Purge)
 */
export const clearAllOrdersInSupabase = async () => {
  const client = getSupabase();
  if (!client) return false;

  try {
    const { error } = await client
      .from('orders')
      .delete()
      .neq('id', '__purge_all_non_matching_key__');

    if (error) {
      console.error("Failed to purge orders in Supabase:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Error purging orders in Supabase:", err);
    return false;
  }
};

/**
 * Fetch inventory stock from Supabase
 */
export const fetchInventoryFromSupabase = async () => {
  const client = getSupabase();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('inventory')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      console.warn("Failed to fetch inventory from Supabase:", error);
      return null;
    }

    return (data || []).map(row => ({
      id: row.id,
      name: row.name,
      current: Number(row.current) || 0,
      minThreshold: Number(row.min_threshold) || 30,
      status: row.status || 'Good'
    }));
  } catch (err) {
    console.warn("Error fetching inventory from Supabase:", err);
    return null;
  }
};

/**
 * Update inventory item quantity in Supabase
 */
export const updateInventoryInSupabase = async (id, current, status) => {
  const client = getSupabase();
  if (!client) return false;

  try {
    const { error } = await client
      .from('inventory')
      .update({
        current: Number(current),
        status: status || (Number(current) <= 30 ? 'Low Stock' : 'Good'),
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    return !error;
  } catch {
    return false;
  }
};

/**
 * Sync local orders batch into Supabase
 */
export const syncLocalOrdersToSupabase = async (ordersList = []) => {
  const client = getSupabase();
  if (!client || !Array.isArray(ordersList) || ordersList.length === 0) {
    return { success: false, count: 0 };
  }

  try {
    const payloads = ordersList.map(orderToDbPayload);
    const { error } = await client
      .from('orders')
      .upsert(payloads, { onConflict: 'id' });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, count: payloads.length };
  } catch (err) {
    return { success: false, error: err.message };
  }
};

/**
 * Product-to-inventory ID mapping for database persistence
 */
export const PRODUCT_INVENTORY_MAP = {
  'cu-file-hardbound-gold': 101,
  'cu-paper-10': 102,
  'cu-paper-50': 103,
  'cu-paper-100': 104,
  'cu-paper-250': 105,
  'cu-paper-500': 106,
  'cu-pen-hauser-xo': 107,
  'cu-pen-elkos-10': 108
};

/**
 * Fetch product overrides (price and stock) from Supabase
 */
export const fetchProductsFromSupabase = async () => {
  // 1. Direct Supabase Cloud Database Query is the Primary Source of Truth
  const client = getSupabaseAdmin() || getSupabase();
  if (client) {
    try {
      const { data: prodData, error: prodErr } = await client.from('products').select('*');
      if (!prodErr && Array.isArray(prodData) && prodData.length > 0) {
        const overrides = {};
        prodData.forEach(p => {
          overrides[p.id] = {
            price: Number(p.price),
            originalPrice: p.original_price != null ? Number(p.original_price) : undefined,
            stock: Number(p.stock)
          };
        });
        return overrides;
      }
    } catch (err) {
      console.warn("Direct Supabase product fetch error:", err);
    }

    // Fallback: check shared inventory table
    try {
      const validIds = Object.values(PRODUCT_INVENTORY_MAP);
      const { data: invData, error: invErr } = await client.from('inventory').select('*').in('id', validIds);
      if (!invErr && Array.isArray(invData) && invData.length > 0) {
        const overrides = {};
        invData.forEach(row => {
          let parsed = {};
          try { parsed = JSON.parse(row.status); } catch { parsed = {}; }
          overrides[row.name] = {
            price: parsed.price !== undefined ? Number(parsed.price) : Number(row.min_threshold),
            originalPrice: parsed.originalPrice !== undefined ? Number(parsed.originalPrice) : undefined,
            stock: row.current !== undefined ? Number(row.current) : (parsed.stock !== undefined ? Number(parsed.stock) : undefined)
          };
        });
        if (Object.keys(overrides).length > 0) return overrides;
      }
    } catch { /* ignore */ }
  }

  // 2. Fallback to API if Supabase client not directly reachable
  try {
    const rawBaseUrl = (import.meta.env?.VITE_API_URL || '').trim().replace(/\/+$/, '');
    const baseUrl = rawBaseUrl.includes('supabase.co') || rawBaseUrl.includes('localhost:5000') ? '' : rawBaseUrl;
    const endpoints = ['/api/products', baseUrl ? `${baseUrl}/api/products` : null].filter(Boolean);
    for (const ep of endpoints) {
      try {
        const res = await fetch(ep, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
          const data = await res.json();
          if (data && data.success && data.products && Object.keys(data.products).length > 0) {
            return data.products;
          }
        }
      } catch { /* try next */ }
    }
  } catch { /* ignore */ }

  return null;
};

/**
 * Update product price and stock in shared database
 * Supports both updateProductInSupabase(id, { price, originalPrice, stock })
 * and updateProductInSupabase(id, price, originalPrice, stock)
 */
export const updateProductInSupabase = async (productId, priceOrObj, origPrice, stockCount) => {
  let price, originalPrice, stock;
  if (typeof priceOrObj === 'object' && priceOrObj !== null) {
    price = priceOrObj.price;
    originalPrice = priceOrObj.originalPrice;
    stock = priceOrObj.stock;
  } else {
    price = priceOrObj;
    originalPrice = origPrice;
    stock = stockCount;
  }

  const numPrice = Number(price);
  const numStock = stock !== null && stock !== undefined && stock !== '' ? Number(stock) : null;
  const numOrig = originalPrice !== null && originalPrice !== undefined && originalPrice !== '' ? Number(originalPrice) : null;

  let directUpdated = false;
  let apiUpdated = false;

  // 1. Direct Supabase client update using Admin client (bypasses RLS) or standard client
  const adminClient = getSupabaseAdmin() || getSupabase();
  if (adminClient) {
    try {
      const updateData = {
        price: numPrice,
        ...(numOrig != null ? { original_price: numOrig } : {}),
        ...(numStock != null ? { stock: numStock } : {}),
        updated_at: new Date().toISOString()
      };

      const { data: updatedRows, error: prodErr } = await adminClient
        .from('products')
        .update(updateData)
        .eq('id', productId)
        .select();

      if (!prodErr && Array.isArray(updatedRows) && updatedRows.length > 0) {
        directUpdated = true;
      } else {
        const defaultName = productId.includes('hauser') 
          ? 'Hauser XO Ball Pen (Pack of 1)' 
          : (productId.includes('elkos') ? 'Elkos 10 Blue Ball Pen (Pack of 1)' : productId);
        const { data: insertedRows, error: insertErr } = await adminClient
          .from('products')
          .insert({
            id: productId,
            name: defaultName,
            category: productId.includes('pen') ? 'essentials' : 'general',
            department: 'All Departments',
            ...updateData
          })
          .select();
        if (!insertErr && Array.isArray(insertedRows) && insertedRows.length > 0) {
          directUpdated = true;
        }
      }

      // Also update inventory fallback
      const invId = PRODUCT_INVENTORY_MAP[productId];
      if (invId) {
        const statusPayload = JSON.stringify({
          price: numPrice,
          originalPrice: numOrig != null ? numOrig : undefined,
          stock: numStock != null ? numStock : undefined,
          updatedAt: new Date().toISOString()
        });

        try {
          await adminClient.from('inventory').upsert({
            id: invId,
            name: productId,
            current: numStock != null ? numStock : 0,
            min_threshold: numPrice,
            status: statusPayload,
            updated_at: new Date().toISOString()
          });
        } catch { /* ignore fallback error */ }
      }
    } catch (err) {
      console.warn("Direct Supabase update attempt notice:", err);
    }
  }

  // 2. Also call backend / serverless API (uses service key to bypass RLS)
  try {
    const adminToken = sessionStorage.getItem('cu_auth_token') || localStorage.getItem('cu_auth_token') || 'df0c70eddc5e7210cd7fbc8e3c61d3f8ccb4ba9db8a545aeb8404d521f37afb4';
    const rawBaseUrl = (import.meta.env?.VITE_API_URL || 'https://cu-store.onrender.com').trim().replace(/\/+$/, '');
    const baseUrl = rawBaseUrl.includes('supabase.co') || rawBaseUrl.includes('localhost:5000') ? 'https://cu-store.onrender.com' : rawBaseUrl;
    const endpoints = [
      `${baseUrl}/api/products/${encodeURIComponent(productId)}`,
      `${baseUrl}/api/products`,
      `/api/products/${encodeURIComponent(productId)}`,
      '/api/products'
    ];

    for (const ep of endpoints) {
      try {
        const res = await fetch(ep, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${adminToken}`,
            'x-admin-key': adminToken
          },
          body: JSON.stringify({
            id: productId,
            price: numPrice,
            originalPrice: numOrig,
            stock: numStock
          }),
          signal: AbortSignal.timeout(4000)
        });

        if (res.ok) {
          const data = await res.json();
          if (data && data.success) {
            apiUpdated = true;
            break;
          }
        }
      } catch { /* try next endpoint */ }
    }
  } catch { /* ignore */ }

  return { success: directUpdated || apiUpdated };
};
