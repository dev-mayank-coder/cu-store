import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Database Integration for Chandigarh University Admin Console
 */

export const STORAGE_KEYS = {
  URL: 'cu_supabase_url',
  ANON_KEY: 'cu_supabase_anon_key',
  STATUS: 'cu_supabase_status'
};

export const DEFAULT_SUPABASE_URL = '';
export const DEFAULT_SUPABASE_ANON_KEY = '';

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

export const getSupabaseUrl = () => {
  try {
    const envUrl = cleanToken(import.meta.env?.VITE_SUPABASE_URL);
    if (envUrl && envUrl.startsWith('http')) return envUrl.replace(/\/+$/, '');
    const saved = cleanToken(localStorage.getItem(STORAGE_KEYS.URL));
    if (saved && saved.startsWith('http')) return saved.replace(/\/+$/, '');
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
  return Boolean(url && key && url.startsWith('http') && isJwtValid(key));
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

// Service-role clients must never be exposed in browser bundles; backend API routes handle privileged writes.
export const getSupabaseAdmin = () => null;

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
    const { error: ordersError } = await client
      .from('orders')
      .select('id')
      .limit(1);

    if (ordersError) {
      return {
        success: false,
        message: `Database error: ${ordersError.message}`
      };
    }

    return {
      success: true,
      message: "Connection verified! Cloud orders and sync operational."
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
  if (!row || !row.id) return null;
  const idStr = String(row.id).trim();
  if (idStr.startsWith('INSPECT-') || idStr.startsWith('TEST-')) return null;

  let items = [];
  try {
    items = typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []);
  } catch { items = []; }
  if (!Array.isArray(items) || items.length === 0) return null;

  let customer = {};
  try {
    customer = typeof row.customer === 'string' ? JSON.parse(row.customer) : (row.customer || {});
  } catch { customer = {}; }

  const totalAmount = Number(row.total_amount ?? row.total ?? 0);
  const deliveryFee = Number(row.delivery_fee ?? 0);
  const subtotal = Number(row.subtotal ?? (totalAmount - deliveryFee));

  return {
    id: idStr,
    date: row.date || (row.created_at ? new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'),
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    deliveredAt: row.delivered_at || null,
    customer,
    items,
    subtotal: subtotal || totalAmount,
    deliveryFee,
    totalAmount: totalAmount || subtotal,
    deliverySlot: row.delivery_slot || 'Regular Delivery',
    isSuperExpress: Boolean(row.is_super_express),
    status: row.status === 'delivered' ? 'delivered' : (row.status || 'paid'),
    paymentMethod: row.payment_method || 'UPI',
    paymentStatus: row.payment_status || (row.payment_id ? 'Paid' : 'Pending'),
    paymentId: row.payment_id || '',
    assignedRunner: row.assigned_runner || 'Vinay (NC Runner)'
  };
};

/**
 * Fetch all orders from Supabase for staff console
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
 * Fetch product overrides (price and stock) from Supabase
 */
export const fetchProductsFromSupabase = async () => {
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

  try {
    const rawBaseUrl = (import.meta.env?.VITE_API_URL || 'https://cu-store-mu.vercel.app').trim().replace(/\/+$/, '');
    const baseUrl = rawBaseUrl.includes('supabase.co') || rawBaseUrl.includes('localhost:5000') ? 'https://cu-store.onrender.com' : rawBaseUrl;
    const endpoints = [
      `${baseUrl}/api/products`,
      '/api/products'
    ];
    for (const ep of endpoints) {
      try {
        const res = await fetch(ep, { signal: AbortSignal.timeout(4000) });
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

  // 1. Direct Supabase update using Admin client (bypasses RLS) or standard client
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
          : (productId.includes('elkos') ? 'Elkos Blue Ball Pen (Pack of 1)' : productId);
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

      // Also update inventory fallback table to maintain consistency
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
      console.warn("Direct Supabase update notice:", err);
    }
  }

  // 2. Also call backend APIs (Vercel serverless & Render backend)
  try {
    const adminToken = sessionStorage.getItem('cu_auth_token') || localStorage.getItem('cu_auth_token') || '';
    const rawBaseUrl = (import.meta.env?.VITE_API_URL || 'https://cu-store-mu.vercel.app').trim().replace(/\/+$/, '');
    const baseUrl = rawBaseUrl.includes('supabase.co') || rawBaseUrl.includes('localhost:5000') ? 'https://cu-store.onrender.com' : rawBaseUrl;
    const endpoints = [
      'https://cu-store-mu.vercel.app/api/products',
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
