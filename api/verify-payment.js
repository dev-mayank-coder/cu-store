import crypto from 'crypto';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  try {
    const { 
      razorpay_order_id, 
      order_id,
      razorpay_payment_id, 
      payment_id,
      razorpay_signature,
      signature
    } = req.body || {};

    const activeOrderId = razorpay_order_id || order_id;
    const activePaymentId = razorpay_payment_id || payment_id;
    const activeSignature = razorpay_signature || signature;

    // Missing fields: return 400
    if (!activeOrderId || !activePaymentId || !activeSignature) {
      return res.status(400).json({ 
        success: false, 
        verified: false,
        error: 'Missing required fields: order_id, payment_id, and signature are required.' 
      });
    }

    const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || process.env.VITE_RAZORPAY_KEY_SECRET || '').trim();

    if (!razorpayKeySecret) {
      return res.status(500).json({
        success: false,
        verified: false,
        error: 'Razorpay secret key not configured on server.'
      });
    }

    // Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
    const body = `${activeOrderId}|${activePaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', razorpayKeySecret)
      .update(body.toString())
      .digest('hex');

    let isAuthentic = false;
    try {
      isAuthentic = crypto.timingSafeEqual(
        Buffer.from(expectedSignature, 'utf-8'),
        Buffer.from(String(activeSignature).trim(), 'utf-8')
      );
    } catch {
      isAuthentic = false;
    }

    if (isAuthentic) {
      return res.status(200).json({
        success: true,
        verified: true,
        paymentId: activePaymentId,
        orderId: activeOrderId,
        mode: 'production'
      });
    } else {
      // Signature mismatch: return 400, do NOT mark as paid
      return res.status(400).json({
        success: false,
        verified: false,
        error: 'Payment verification failed: Signature mismatch.'
      });
    }

  } catch (err) {
    console.error('Serverless verify error:', err.message);
    return res.status(500).json({
      success: false,
      verified: false,
      error: 'Error verifying payment signature: ' + err.message
    });
  }
}
