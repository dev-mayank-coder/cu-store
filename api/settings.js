import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mydctdkrfiwsmfouqkqj.supabase.co';
const SERVICE_KEY = 'sb_secret_OL0QZBvdMq7HiZ5WKt4lxA_9c-ipkY8';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || SERVICE_KEY;

const DEFAULT_SETTINGS = {
  isOpen: true,
  announcementBanner: "⚡ Same-Day Room Drops Across All CU Hostels (Zakir, NC & South Campus) • Order Before 11 PM",
  standardDeliveryFee: 0,
  superExpressDeliveryFee: 10,
  studentDiscountPercent: 10,
  minOrderFreeDelivery: 149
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
    let settings = { ...DEFAULT_SETTINGS };
    if (supabase) {
      try {
        const { data, error } = await supabase.from('settings').select('*').limit(1).single();
        if (!error && data) {
          settings = { ...settings, ...data };
        }
      } catch { /* ignore */ }
    }
    return res.status(200).json({ success: true, settings });
  }

  if (req.method === 'PUT') {
    const newSettings = req.body || {};
    if (supabase) {
      try {
        await supabase.from('settings').upsert({
          id: 'store_settings',
          ...newSettings,
          updated_at: new Date().toISOString()
        });
      } catch { /* ignore */ }
    }
    return res.status(200).json({ success: true, settings: newSettings });
  }

  return res.status(405).json({ success: false, error: 'Method Not Allowed' });
}
