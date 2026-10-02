import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const SERVICE_KEY = 'your_supabase_service_role_key_here';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || SERVICE_KEY;

const DEFAULT_PRODUCTS = {
  'cu-file-hardbound-gold': { price: 40, originalPrice: 60, stock: 150, name: 'Practical File' },
  'cu-paper-10': { price: 10, originalPrice: 15, stock: 200, name: '10 A4 Sheets' },
  'cu-paper-50': { price: 45, originalPrice: 60, stock: 120, name: '50 A4 Sheets' },
  'cu-paper-100': { price: 80, originalPrice: 100, stock: 100, name: '100 A4 Sheets' },
  'cu-paper-250': { price: 175, originalPrice: 200, stock: 80, name: '250 A4 Sheets' },
  'cu-paper-500': { price: 329, originalPrice: 399, stock: 60, name: '500 A4 Sheets' },
  'cu-pen-hauser-xo': { price: 10, originalPrice: 10, stock: 250, name: 'Hauser XO Ball Pen' },
  'cu-pen-elkos-10': { price: 10, originalPrice: 10, stock: 300, name: 'Elkos 10 Blue Pen' }
};

const PRODUCT_INVENTORY_MAP = {
  'cu-file-hardbound-gold': 101,
  'cu-paper-10': 102,
  'cu-paper-50': 103,
  'cu-paper-100': 104,
  'cu-paper-250': 105,
  'cu-paper-500': 106,
  'cu-pen-hauser-xo': 107,
  'cu-pen-elkos-10': 108
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  let supabase = null;
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
    } catch (err) {
      console.warn("Could not create Supabase client in /api/products:", err.message);
    }
  }

  if (req.method === 'GET') {
    const products = { ...DEFAULT_PRODUCTS };
    if (supabase) {
      try {
        const { data, error } = await supabase.from('products').select('*');
        if (!error && Array.isArray(data) && data.length > 0) {
          data.forEach(p => {
            products[p.id] = {
              price: Number(p.price),
              originalPrice: p.original_price != null ? Number(p.original_price) : undefined,
              stock: Number(p.stock)
            };
          });
        }
      } catch (err) {
        console.warn("Error querying products in /api/products:", err.message);
      }
    }
    return res.status(200).json({ success: true, products });
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    const id = req.body?.id || req.query?.id;
    const { price, originalPrice, stock } = req.body || {};
    
    if (!id || price === undefined) {
      return res.status(400).json({ success: false, error: 'Product id and price required' });
    }

    const numPrice = Number(price);
    const numOrig = originalPrice != null ? Number(originalPrice) : null;
    const numStock = stock != null ? Number(stock) : null;

    if (supabase) {
      try {
        const updatePayload = {
          price: numPrice,
          original_price: numOrig,
          updated_at: new Date().toISOString()
        };
        if (numStock !== null) {
          updatePayload.stock = numStock;
        }

        const { data: updatedRows, error: updateErr } = await supabase
          .from('products')
          .update(updatePayload)
          .eq('id', id)
          .select();

        if (updateErr) {
          console.error("Supabase update error in /api/products:", updateErr);
          return res.status(500).json({ success: false, error: updateErr.message });
        }

        // If product row didn't exist yet, insert with default name
        if (!updatedRows || updatedRows.length === 0) {
          const name = req.body?.name || DEFAULT_PRODUCTS[id]?.name || id;
          await supabase.from('products').insert({
            id,
            name,
            ...updatePayload,
            category: req.body?.category || 'general',
            department: req.body?.department || 'All Departments'
          });
        }

        // Also update shared inventory table so both layers stay in sync
        const invId = PRODUCT_INVENTORY_MAP[id];
        if (invId) {
          const statusPayload = JSON.stringify({
            price: numPrice,
            originalPrice: numOrig != null ? numOrig : undefined,
            stock: numStock != null ? numStock : undefined,
            updatedAt: new Date().toISOString()
          });
          try {
            await supabase.from('inventory').update({
              current: numStock != null ? numStock : 0,
              min_threshold: numPrice,
              status: statusPayload,
              updated_at: new Date().toISOString()
            }).eq('id', invId);
          } catch (invErr) {
            console.warn("Inventory table sync warning:", invErr);
          }
        }
      } catch (err) {
        console.error("Error in /api/products update:", err);
        return res.status(500).json({ success: false, error: err.message });
      }
    }

    return res.status(200).json({
      success: true,
      product: {
        id,
        price: numPrice,
        originalPrice: numOrig,
        stock: numStock
      }
    });
  }

  return res.status(405).json({ success: false, error: 'Method Not Allowed' });
}
