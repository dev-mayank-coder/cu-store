import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mydctdkrfiwsmfouqkqj.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'sb_secret_OL0QZBvdMq7HiZ5WKt4lxA_9c-ipkY8';

const DEFAULT_PRODUCTS = {
  'cu-file-hardbound-gold': { price: 40, originalPrice: 60, stock: 150 },
  'cu-paper-10': { price: 10, originalPrice: 15, stock: 200 },
  'cu-paper-50': { price: 45, originalPrice: 60, stock: 120 },
  'cu-paper-100': { price: 80, originalPrice: 100, stock: 100 },
  'cu-paper-250': { price: 175, originalPrice: 200, stock: 80 },
  'cu-paper-500': { price: 329, originalPrice: 399, stock: 60 }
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
          id,
          price: numPrice,
          original_price: numOrig,
          updated_at: new Date().toISOString()
        };
        if (numStock !== null) {
          updatePayload.stock = numStock;
        }

        const { error: upsertErr } = await supabase
          .from('products')
          .upsert(updatePayload, { onConflict: 'id' });

        if (upsertErr) {
          console.error("Supabase upsert error in /api/products:", upsertErr);
          return res.status(500).json({ success: false, error: upsertErr.message });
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
