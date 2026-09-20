import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Database Integration for Chandigarh University Campus Store
 * Handles:
 * 1. Orders table (live sync for student orders & manager fulfillment queue)
 * 2. Inventory table (live material stock counts with -/+ updates)
 * 3. Realtime subscriptions (instant multi-device sync without page reload)
 */

export const STORAGE_KEYS = {
  URL: 'cu_supabase_url',
  ANON_KEY: 'cu_supabase_anon_key',
  STATUS: 'cu_supabase_status'
};

// Database configuration keys
export const getSupabaseUrl = () => {
  try {
    const envUrl = import.meta.env?.VITE_SUPABASE_URL;
    if (envUrl && envUrl.trim()) return envUrl.trim();
    const saved = localStorage.getItem(STORAGE_KEYS.URL);
    if (saved && saved.trim()) return saved.trim();
  } catch { /* ignore */ }
  return '';
};

export const getSupabaseAnonKey = () => {
  try {
    const envKey = import.meta.env?.VITE_SUPABASE_ANON_KEY;
    if (envKey && envKey.trim()) return envKey.trim();
    const saved = localStorage.getItem(STORAGE_KEYS.ANON_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch { /* ignore */ }
  return '';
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
  return {
    id: row.id,
    date: row.date || (row.created_at ? new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'),
    createdAt: row.created_at || new Date().toISOString(),
    deliveredAt: row.delivered_at || null,
    customer: typeof row.customer === 'string' ? JSON.parse(row.customer) : (row.customer || {}),
    items: typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []),
    subtotal: Number(row.subtotal) || 0,
    deliveryFee: Number(row.delivery_fee) || 0,
    totalAmount: Number(row.total_amount) || 0,
    deliverySlot: row.delivery_slot || 'Regular Delivery',
    isSuperExpress: Boolean(row.is_super_express),
    status: row.status === 'delivered' ? 'delivered' : 'paid',
    paymentMethod: row.payment_method || 'UPI',
    paymentStatus: row.payment_status || 'Paid',
    paymentId: row.payment_id || '',
    assignedRunner: row.assigned_runner || 'Ankit (NC Runner)'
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
    assigned_runner: order.assignedRunner || 'Ankit (NC Runner)'
  };
};

/**
 * Fetch all orders from Supabase
 */
export const fetchOrdersFromSupabase = async () => {
  const client = getSupabase();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn("Failed to fetch orders from Supabase:", error);
      return null;
    }

    return (data || []).map(normalizeOrderFromDb);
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
 * Delete ALL orders from Supabase (Master Admin Purge)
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
