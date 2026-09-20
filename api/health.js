export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const cashfreeAppId = process.env.CASHFREE_APP_ID || process.env.VITE_CASHFREE_APP_ID || '';
  const cashfreeSecretKey = process.env.CASHFREE_SECRET_KEY || process.env.VITE_CASHFREE_SECRET_KEY || '';
  const cashfreeMode = process.env.CASHFREE_MODE || process.env.VITE_CASHFREE_MODE || 'sandbox';

  res.status(200).json({
    status: 'ok',
    service: 'cu-store-serverless-api',
    gateway: 'cashfree',
    timestamp: new Date().toISOString(),
    cashfreeConfigured: Boolean(cashfreeAppId && cashfreeSecretKey),
    cashfreeAppId: cashfreeAppId ? `${cashfreeAppId.slice(0, 8)}...` : null,
    cashfreeMode
  });
}
