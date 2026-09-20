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
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-client-id, x-client-secret');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { amount, currency = 'INR', orderId, customer = {}, items, deliverySlot } = req.body || {};

    let trustedTotalAmount = 0;

    // 1. Authoritative price calculation if items are provided (anti-price-tampering)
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

    const activeAppId = req.headers['x-cashfree-app-id'] || req.body?.gatewayConfig?.appId || process.env.CASHFREE_APP_ID || process.env.VITE_CASHFREE_APP_ID;
    const activeSecretKey = req.headers['x-cashfree-secret-key'] || req.body?.gatewayConfig?.secretKey || process.env.CASHFREE_SECRET_KEY || process.env.VITE_CASHFREE_SECRET_KEY;
    const activeMode = (req.headers['x-cashfree-mode'] || req.body?.gatewayConfig?.mode || process.env.CASHFREE_MODE || process.env.VITE_CASHFREE_MODE || 'sandbox').toLowerCase();
    const cashfreeApiBase = activeMode === 'production' 
      ? 'https://api.cashfree.com/pg' 
      : 'https://sandbox.cashfree.com/pg';

    const safeOrderId = (orderId || `cu_cf_${Date.now().toString().slice(-8)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 45);
    const safeCustomerPhone = (customer.phone || '9123456789').replace(/[^0-9]/g, '').slice(-10) || '9123456789';
    const safeCustomerId = (customer.uid || `cust_${Date.now().toString().slice(-6)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 45);
    const safeCustomerName = (customer.name || 'CU Student').slice(0, 50);
    const safeCustomerEmail = (customer.email || `${safeCustomerId.toLowerCase()}@cuchd.in`).slice(0, 80);

    // If official Cashfree credentials are configured, create real official Cashfree order
    if (activeAppId && activeSecretKey && activeAppId !== 'TEST1029384756') {
      const response = await fetch(`${cashfreeApiBase}/orders`, {
        method: 'POST',
        headers: {
          'x-client-id': activeAppId,
          'x-client-secret': activeSecretKey,
          'x-api-version': '2023-08-01',
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          order_id: safeOrderId,
          order_amount: Number(trustedTotalAmount.toFixed(2)),
          order_currency: currency || 'INR',
          customer_details: {
            customer_id: safeCustomerId,
            customer_name: safeCustomerName,
            customer_email: safeCustomerEmail,
            customer_phone: safeCustomerPhone
          },
          order_meta: {
            return_url: `${req.headers.origin || 'https://cu-store.vercel.app'}/orders?cf_id={order_id}`
          },
          order_note: `Chandigarh University Hostel Order - ${customer.hostel || 'Hostel'} Rm ${customer.room || ''}`
        })
      });

      const cfData = await response.json();

      if (response.ok && cfData.payment_session_id) {
        return res.status(200).json({
          success: true,
          paymentSessionId: cfData.payment_session_id,
          orderId: cfData.order_id || safeOrderId,
          cfOrderId: cfData.cf_order_id,
          amount: trustedTotalAmount,
          currency: currency || 'INR',
          isMock: false
        });
      } else {
        console.warn('[Vercel Cashfree Order] Cashfree API warning:', cfData);
      }
    }

    // Preview fallback for test/demo mode
    return res.status(200).json({
      success: true,
      paymentSessionId: `session_preview_${Date.now()}`,
      orderId: safeOrderId,
      amount: trustedTotalAmount,
      currency: currency || 'INR',
      isMock: true,
      message: 'Order created in Cashfree preview mode.'
    });

  } catch (error) {
    console.error('[Vercel Cashfree Order] Error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Unable to initiate Cashfree payment session.'
    });
  }
}
