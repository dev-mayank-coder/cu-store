import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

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
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  let supabase = null;
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
    } catch { /* ignore */ }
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
      } catch { /* ignore */ }
    }
    return res.status(200).json({ success: true, products });
  }

  if (req.method === 'PUT') {
    const { id, price, originalPrice, stock } = req.body || {};
    if (!id || price === undefined) {
      return res.status(400).json({ success: false, error: 'Product id and price required' });
    }

    if (supabase) {
      try {
        await supabase.from('products').upsert({
          id,
          price: Number(price),
          original_price: originalPrice != null ? Number(originalPrice) : null,
          stock: Number(stock || 0),
          updated_at: new Date().toISOString()
        });
      } catch { /* ignore */ }
    }

    return res.status(200).json({ success: true, id, price, originalPrice, stock });
  }

  return res.status(405).json({ success: false, error: 'Method Not Allowed' });
}
