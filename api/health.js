export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const razorpayKeyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '';
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || process.env.VITE_RAZORPAY_KEY_SECRET || '';

  res.status(200).json({
    status: 'ok',
    service: 'cu-store-serverless-api',
    gateway: 'razorpay',
    timestamp: new Date().toISOString(),
    razorpayConfigured: Boolean(razorpayKeyId && razorpayKeySecret),
    razorpayKeyId: razorpayKeyId ? `${razorpayKeyId.slice(0, 8)}...` : null
  });
}
