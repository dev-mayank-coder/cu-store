export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  try {
    const { amount, currency = 'INR', receipt, notes = {}, items, deliverySlot } = req.body || {};

    let amountInPaise = 0;

    let catalogPrices = {
      'cu-file-hardbound-gold': 40,
      'cu-paper-10': 10,
      'cu-paper-50': 45,
      'cu-paper-100': 80,
      'cu-paper-250': 175,
      'cu-paper-500': 329,
      'cu-pen-hauser-xo': 10,
      'cu-pen-elkos-10': 10
    };

    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
    const SERVICE_KEY = 'your_supabase_service_role_key_here';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || SERVICE_KEY;
    try {
      const { createClient } = await import('@supabase/supabase-js');
      const sbClient = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
      const { data: dbProds } = await sbClient.from('products').select('id, price');
      if (Array.isArray(dbProds) && dbProds.length > 0) {
        dbProds.forEach(p => {
          if (p.id && p.price != null) {
            catalogPrices[p.id] = Number(p.price);
          }
        });
      }
    } catch { /* fallback to catalog */ }

    if (Array.isArray(items) && items.length > 0) {
      let computedSubtotal = 0;
      for (const item of items) {
        const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
        const itemPrice = Number(item.price);
        const unitPrice = (catalogPrices[item.id] !== undefined)
          ? catalogPrices[item.id]
          : (!isNaN(itemPrice) && itemPrice > 0 ? itemPrice : 40);
        computedSubtotal += unitPrice * qty;
      }

      const isSuperExpress = (deliverySlot || '').toLowerCase().includes('super') ||
                             (deliverySlot || '').toLowerCase().includes('express');
      const deliveryFee = isSuperExpress ? 10 : 0;
      const trustedTotalAmount = computedSubtotal + deliveryFee;
      amountInPaise = Math.round(trustedTotalAmount * 100);
    } else if (req.body.amountInPaise) {
      amountInPaise = Math.round(Number(req.body.amountInPaise));
    } else if (amount !== undefined && !isNaN(Number(amount))) {
      const parsed = Number(amount);
      amountInPaise = parsed >= 100 ? Math.round(parsed) : Math.round(parsed * 100);
    } else {
      return res.status(400).json({
        success: false,
        error: 'A valid order amount (in paise, >= 100) or items list is required.'
      });
    }

    // Minimum amount validation: must be at least 100 paise
    if (isNaN(amountInPaise) || amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be at least 100 paise (₹1.00).'
      });
    }

    const razorpayKeyId = (process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '').trim();
    const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || process.env.VITE_RAZORPAY_KEY_SECRET || '').trim();
    const orderReceipt = (receipt || `rcpt_${Date.now().toString().slice(-8)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);

    const sanitizedNotes = {
      store: 'Chandigarh University Campus Store'
    };
    if (notes && typeof notes === 'object') {
      Object.entries(notes).forEach(([k, v]) => {
        if (typeof v === 'string') {
          sanitizedNotes[k.slice(0, 30)] = v.replace(/[<>]/g, '').slice(0, 100);
        }
      });
    }

    if (!razorpayKeyId || !razorpayKeySecret) {
      return res.status(500).json({
        success: false,
        error: 'Razorpay API credentials not configured.'
      });
    }

    const authHeader = 'Basic ' + Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: currency || 'INR',
        receipt: orderReceipt,
        notes: sanitizedNotes
      })
    });

    if (rzpRes.status === 401) {
      return res.status(401).json({
        success: false,
        error: 'Razorpay authentication failed: Invalid API credentials.'
      });
    }

    if (!rzpRes.ok) {
      const errJson = await rzpRes.json().catch(() => ({}));
      return res.status(500).json({
        success: false,
        error: errJson?.error?.description || 'Failed to create Razorpay order.'
      });
    }

    const orderData = await rzpRes.json();
    return res.status(200).json({
      success: true,
      order_id: orderData.id,
      orderId: orderData.id,
      id: orderData.id,
      amount: orderData.amount,
      currency: orderData.currency,
      keyId: razorpayKeyId
    });

  } catch (err) {
    console.error('Serverless order create error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to initiate payment session: ' + err.message
    });
  }
}
