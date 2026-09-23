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

    const DEFAULT_CATALOG_PRICES = {
      'cu-file-hardbound-gold': 40,
      'cu-paper-10': 10,
      'cu-paper-50': 45,
      'cu-paper-100': 80,
      'cu-paper-250': 175,
      'cu-paper-500': 329
    };

    if (Array.isArray(items) && items.length > 0) {
      let computedSubtotal = 0;
      for (const item of items) {
        const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
        const unitPrice = DEFAULT_CATALOG_PRICES[item.id] !== undefined
          ? DEFAULT_CATALOG_PRICES[item.id]
          : (Number(item.price) || 0);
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
