import Razorpay from 'razorpay';

const DEFAULT_CATALOG_PRICES = {
  'cu-file-hardbound-gold': 149,
  'cu-paper-10': 12,
  'cu-paper-50': 45,
  'cu-paper-100': 80,
  'cu-paper-250': 175,
  'cu-paper-500': 329
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { amount, currency = 'INR', receipt, notes = {}, items, deliverySlot } = req.body || {};

    let trustedTotalAmount = 0;

    // 1. Authoritative price calculation if items are provided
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
      trustedTotalAmount = computedSubtotal + deliveryFee;
    } else if (amount && !isNaN(Number(amount)) && Number(amount) >= 5 && Number(amount) <= 50000) {
      trustedTotalAmount = Number(amount);
    } else {
      return res.status(400).json({
        success: false,
        error: 'A valid order amount or items list is required.'
      });
    }

    const razorpayKeyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_1DP5mmOlF5G5ag';
    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || process.env.VITE_RAZORPAY_KEY_SECRET;
    const amountInPaise = Math.round(trustedTotalAmount * 100);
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

    if (razorpayKeyId && razorpayKeySecret) {
      const razorpay = new Razorpay({
        key_id: razorpayKeyId,
        key_secret: razorpayKeySecret
      });

      const order = await razorpay.orders.create({
        amount: amountInPaise,
        currency: currency || 'INR',
        receipt: orderReceipt,
        notes: sanitizedNotes
      });

      return res.status(200).json({
        success: true,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: razorpayKeyId,
        isMock: false
      });
    }

    // Preview fallback
    return res.status(200).json({
      success: true,
      orderId: `order_preview_${Date.now()}`,
      amount: amountInPaise,
      currency: currency || 'INR',
      keyId: razorpayKeyId,
      isMock: true
    });

  } catch (err) {
    console.error('Serverless order create error:', err.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to initiate payment session.'
    });
  }
}
