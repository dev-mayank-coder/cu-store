export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed' });
  }

  try {
    const orderId = (req.query.order_id || '').trim();
    if (!orderId) {
      return res.status(400).json({ success: false, paid: false, error: 'Missing order_id' });
    }

    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || process.env.VITE_RAZORPAY_KEY_SECRET || '').trim();

    if (!keyId || !keySecret) {
      return res.status(500).json({ success: false, paid: false, error: 'Razorpay keys not configured on server' });
    }

    const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`, {
      headers: { Authorization: authHeader },
      signal: AbortSignal.timeout(6000)
    });

    if (!rzpRes.ok) {
      return res.json({ success: true, paid: false });
    }

    const data = await rzpRes.json();
    const payments = Array.isArray(data.items) ? data.items : [];
    const successfulPayment = payments.find(p => p.status === 'captured' || p.status === 'authorized');

    if (successfulPayment) {
      return res.json({
        success: true,
        paid: true,
        paymentId: successfulPayment.id,
        orderId: orderId,
        method: successfulPayment.method || 'UPI',
        status: successfulPayment.status
      });
    }

    return res.json({ success: true, paid: false });
  } catch (err) {
    console.error('[API] check-order-status error:', err.message);
    return res.status(500).json({ success: false, paid: false, error: err.message });
  }
}
