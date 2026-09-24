import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mydctdkrfiwsmfouqkqj.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_secret_OL0QZBvdMq7HiZ5WKt4lxA_9c-ipkY8';

function getSupabase() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  try {
    return createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  } catch (err) {
    console.warn("Could not init Supabase in /api/orders:", err.message);
    return null;
  }
}

function normalizeOrderFromDb(row) {
  if (!row) return null;
  const idStr = String(row.id || '').trim();
  if (!idStr || idStr.startsWith('INSPECT-') || idStr.startsWith('TEST-')) return null;

  let items = [];
  try {
    items = typeof row.items === 'string' ? JSON.parse(row.items) : (row.items || []);
  } catch { items = []; }
  if (!Array.isArray(items) || items.length === 0) return null;

  let customer = {};
  try {
    customer = typeof row.customer === 'string' ? JSON.parse(row.customer) : (row.customer || {});
  } catch { customer = {}; }

  const subtotal = Number(row.subtotal != null ? row.subtotal : (row.sub_total != null ? row.sub_total : 0)) || 0;
  const deliveryFee = Number(row.delivery_fee != null ? row.delivery_fee : (row.deliveryFee != null ? row.deliveryFee : 0)) || 0;
  let totalAmount = Number(
    row.total_amount != null ? row.total_amount : 
    (row.totalAmount != null ? row.totalAmount : 
    (row.total != null ? row.total : 0))
  );
  if ((!totalAmount || isNaN(totalAmount) || totalAmount <= 0) && items.length > 0) {
    const computed = items.reduce((sum, it) => sum + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
    totalAmount = computed + deliveryFee;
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
    paymentStatus: row.payment_status || row.paymentStatus || 'Paid',
    paymentId: row.payment_id || row.paymentId || '',
    assignedRunner: row.assigned_runner || row.assignedRunner || 'Vinay (NC Runner)'
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const supabase = getSupabase();
  if (!supabase) {
    return res.status(500).json({ success: false, error: 'Database client could not be initialized' });
  }

  // GET: Fetch orders
  if (req.method === 'GET') {
    const { id } = req.query || {};
    try {
      if (id) {
        const { data, error } = await supabase.from('orders').select('*').eq('id', id).maybeSingle();
        if (error) return res.status(500).json({ success: false, error: error.message });
        if (!data) return res.status(404).json({ success: false, error: 'Order not found' });
        return res.status(200).json({ success: true, order: normalizeOrderFromDb(data) });
      }

      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) {
        return res.status(500).json({ success: false, error: error.message });
      }

      const orders = (data || []).map(normalizeOrderFromDb).filter(Boolean);
      return res.status(200).json({ success: true, orders });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // POST: Create new order
  if (req.method === 'POST') {
    const newOrder = req.body;
    if (!newOrder || !newOrder.id) {
      return res.status(400).json({ success: false, error: 'Valid order data with id required' });
    }

    try {
      const payload = {
        id: newOrder.id,
        date: newOrder.date || `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        created_at: newOrder.createdAt || new Date().toISOString(),
        delivered_at: newOrder.deliveredAt || null,
        customer: newOrder.customer || {},
        items: newOrder.items || [],
        subtotal: Number(newOrder.subtotal) || 0,
        delivery_fee: Number(newOrder.deliveryFee) || 0,
        total_amount: Number(newOrder.totalAmount || newOrder.total) || 0,
        delivery_slot: newOrder.deliverySlot || 'Regular Delivery',
        is_super_express: Boolean(newOrder.isSuperExpress),
        status: newOrder.status || 'paid',
        payment_method: newOrder.paymentMethod || 'UPI',
        payment_status: newOrder.paymentStatus || 'Paid',
        payment_id: newOrder.paymentId || '',
        assigned_runner: newOrder.assignedRunner || 'Vinay (NC Runner)'
      };

      const { data, error } = await supabase.from('orders').upsert(payload, { onConflict: 'id' }).select();
      if (error) {
        return res.status(500).json({ success: false, error: error.message });
      }

      return res.status(200).json({ success: true, order: (data && data[0]) ? normalizeOrderFromDb(data[0]) : newOrder });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // PUT: Update order status or details
  if (req.method === 'PUT') {
    const { id, status, deliveredAt, assignedRunner, customer } = req.body || {};
    const orderId = id || req.query?.id;

    if (!orderId) {
      return res.status(400).json({ success: false, error: 'Order id required' });
    }

    try {
      const updateData = {};
      if (status !== undefined) {
        updateData.status = status;
        if (status === 'delivered') {
          updateData.delivered_at = deliveredAt || new Date().toISOString();
        } else if (status === 'paid' || status === 'pending') {
          updateData.delivered_at = null;
        }
      }
      if (assignedRunner !== undefined) updateData.assigned_runner = assignedRunner;
      if (customer !== undefined) updateData.customer = customer;

      const { data, error } = await supabase
        .from('orders')
        .update(updateData)
        .eq('id', orderId)
        .select();

      if (error) {
        return res.status(500).json({ success: false, error: error.message });
      }

      return res.status(200).json({ success: true, order: (data && data[0]) ? normalizeOrderFromDb(data[0]) : { id: orderId, ...updateData } });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // DELETE: Delete order
  if (req.method === 'DELETE') {
    const orderId = req.body?.id || req.query?.id;
    if (!orderId) {
      return res.status(400).json({ success: false, error: 'Order id required' });
    }

    try {
      const { error } = await supabase.from('orders').delete().eq('id', orderId);
      if (error) return res.status(500).json({ success: false, error: error.message });
      return res.status(200).json({ success: true, id: orderId });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  return res.status(405).json({ success: false, error: 'Method Not Allowed' });
}
