import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { createClient } from '@supabase/supabase-js';

// Load environment variables (.env in server/ or root)
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend deployment (Vercel, Netlify, localhost)
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-razorpay-signature']
}));

// 1. Strict Request Screening: Prevent any traversal or access to .env, .sql, .git, .config
app.use((req, res, next) => {
  const urlPath = req.url.toLowerCase();
  if (
    urlPath.includes('.env') ||
    urlPath.includes('.sql') ||
    urlPath.includes('.git') ||
    urlPath.includes('.config') ||
    urlPath.includes('node_modules') ||
    urlPath.includes('package.json')
  ) {
    return res.status(404).send('Not Found');
  }
  next();
});

// 2. Strict Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// 3. Body parser with strict payload size limit (mitigates memory exhaustion attacks)
app.use(express.json({ limit: '20kb' }));

// Initialize Razorpay Client
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_1DP5mmOlF5G5ag';
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || process.env.VITE_RAZORPAY_KEY_SECRET || '';

let razorpayInstance = null;
if (razorpayKeyId) {
  try {
    razorpayInstance = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret || 'dummy_secret_for_preview'
    });
  } catch (err) {
    console.warn('[Backend] Razorpay initialization notice:', err.message);
  }
}

// Initialize Supabase Client (Optional backend connection)
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

let supabaseClient = null;
if (supabaseUrl && supabaseKey) {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseKey);
  } catch (err) {
    console.warn('[Backend] Supabase client initialization notice:', err.message);
  }
}

// Root Info Route
app.get('/', (req, res) => {
  res.json({
    name: 'Chandigarh University Campus Store API',
    version: '1.0.0',
    description: 'Standalone Backend for Free Hosting on Render, Railway, or Vercel',
    status: 'online',
    endpoints: {
      health: '/api/health',
      createOrder: '/api/create-razorpay-order',
      verifyPayment: '/api/verify-payment',
      webhook: '/api/webhook'
    }
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'cu-store-backend',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    razorpayConfigured: Boolean(razorpayKeyId && razorpayKeySecret),
    razorpayKeyId: razorpayKeyId ? `${razorpayKeyId.slice(0, 8)}...` : null,
    supabaseConfigured: Boolean(supabaseClient)
  });
});

/**
 * 1. Create Razorpay Order
 * Called by Frontend before opening Razorpay checkout popup
 */
app.post('/api/create-razorpay-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt, notes = {} } = req.body;

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'A valid order amount is required.'
      });
    }

    const amountInPaise = Math.round(Number(amount) * 100);
    const orderReceipt = receipt || `rcpt_${Date.now().toString().slice(-8)}`;

    // If key secret is configured, create real official Razorpay order
    if (razorpayInstance && razorpayKeySecret && razorpayKeySecret !== 'dummy_secret_for_preview') {
      const order = await razorpayInstance.orders.create({
        amount: amountInPaise,
        currency: currency || 'INR',
        receipt: orderReceipt,
        notes: {
          store: 'Chandigarh University Campus Store',
          ...notes
        }
      });

      return res.json({
        success: true,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: razorpayKeyId,
        isMock: false
      });
    }

    // Free hosting / Preview fallback: Return valid preview order structure
    const previewOrderId = `order_preview_${Date.now()}`;
    return res.json({
      success: true,
      orderId: previewOrderId,
      amount: amountInPaise,
      currency: currency || 'INR',
      keyId: razorpayKeyId,
      isMock: true,
      message: 'Order created in preview/test mode. Set RAZORPAY_KEY_SECRET in server/.env for production signature capture.'
    });

  } catch (error) {
    console.error('[Backend] Error creating Razorpay order:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error while creating Razorpay order.'
    });
  }
});

/**
 * 2. Verify Razorpay Payment Signature
 * Called by Frontend after Razorpay modal payment completes
 */
app.post('/api/verify-payment', async (req, res) => {
  try {
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature 
    } = req.body;

    if (!razorpay_payment_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing razorpay_payment_id'
      });
    }

    // In preview mode or when secret is not configured
    if (!razorpayKeySecret || razorpayKeySecret === 'dummy_secret_for_preview' || !razorpay_signature) {
      return res.json({
        success: true,
        verified: true,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        mode: 'preview',
        message: 'Payment accepted in preview/test mode.'
      });
    }

    // Cryptographic signature verification using HMAC-SHA256
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', razorpayKeySecret)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (isAuthentic) {
      return res.json({
        success: true,
        verified: true,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        mode: 'production'
      });
    } else {
      return res.status(400).json({
        success: false,
        verified: false,
        error: 'Invalid Razorpay payment signature.'
      });
    }

  } catch (error) {
    console.error('[Backend] Error verifying payment signature:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error verifying signature.'
    });
  }
});

/**
 * 3. Razorpay Webhook Handler
 */
app.post('/api/webhook', (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (secret) {
    const signature = req.headers['x-razorpay-signature'];
    const body = JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body)
      .digest('hex');

    if (expectedSignature !== signature) {
      return res.status(400).json({ status: 'invalid_signature' });
    }
  }

  const event = req.body.event;
  console.log('[Backend Webhook] Received Razorpay event:', event);

  res.json({ status: 'ok', received: event });
});

/**
 * 4. Verify Staff & Admin Credentials
 * Constant-time hash comparison to prevent timing attacks
 */
app.post('/api/auth/verify', (req, res) => {
  try {
    const { role, password } = req.body || {};
    if (!role || !password) {
      return res.status(400).json({ success: false, error: 'Role and password required.' });
    }

    const cleanPass = String(password).trim();
    const enteredHash = crypto.createHash('sha256').update(cleanPass).digest('hex');

    const expectedHashes = {
      manager: '5148fc124d0836d30ab5cbf9d6804ac8a69ffd6840eb904c0dbedbbbd31f54d9',
      admin: 'df0c70eddc5e7210cd7fbc8e3c61d3f8ccb4ba9db8a545aeb8404d521f37afb4'
    };

    const targetHash = expectedHashes[role];
    if (!targetHash) {
      return res.status(400).json({ success: false, error: 'Invalid role.' });
    }

    const isMatch = crypto.timingSafeEqual(
      Buffer.from(enteredHash, 'utf-8'),
      Buffer.from(targetHash, 'utf-8')
    );

    if (isMatch) {
      const sessionToken = crypto.randomBytes(32).toString('hex');
      return res.json({ success: true, role, token: sessionToken });
    } else {
      return res.status(401).json({ success: false, error: 'Invalid credentials.' });
    }
  } catch (err) {
    console.error("Auth verification error:", err);
    return res.status(500).json({ success: false, error: 'Authentication service error.' });
  }
});

const PRODUCT_INVENTORY_MAP = {
  'cu-file-hardbound-gold': 101,
  'cu-paper-10': 102,
  'cu-paper-50': 103,
  'cu-paper-100': 104,
  'cu-paper-250': 105,
  'cu-paper-500': 106
};

// GET /api/products - Returns live product prices and stock from database
app.get('/api/products', async (req, res) => {
  if (!supabaseClient) {
    return res.json({ success: true, products: {} });
  }
  try {
    const { data: prodData, error: prodErr } = await supabaseClient.from('products').select('*');
    if (!prodErr && Array.isArray(prodData) && prodData.length > 0) {
      const overrides = {};
      prodData.forEach(p => {
        overrides[p.id] = { price: Number(p.price), originalPrice: p.original_price, stock: Number(p.stock) };
      });
      return res.json({ success: true, products: overrides });
    }

    const validIds = Object.values(PRODUCT_INVENTORY_MAP);
    const { data: invData, error: invErr } = await supabaseClient.from('inventory').select('*').in('id', validIds);
    if (!invErr && Array.isArray(invData)) {
      const overrides = {};
      invData.forEach(row => {
        let parsed = {};
        try { parsed = JSON.parse(row.status); } catch { parsed = {}; }
        overrides[row.name] = {
          price: parsed.price !== undefined ? Number(parsed.price) : Number(row.min_threshold),
          originalPrice: parsed.originalPrice !== undefined ? Number(parsed.originalPrice) : undefined,
          stock: row.current !== undefined ? Number(row.current) : (parsed.stock !== undefined ? Number(parsed.stock) : undefined)
        };
      });
      return res.json({ success: true, products: overrides });
    }
    return res.json({ success: true, products: {} });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/products/:id - Updates product price and stock in database (Admin Only)
app.put('/api/products/:id', async (req, res) => {
  try {
    const adminKey = req.headers['x-admin-key'] || req.headers['authorization'];
    const expectedHash = 'df0c70eddc5e7210cd7fbc8e3c61d3f8ccb4ba9db8a545aeb8404d521f37afb4';

    if (!adminKey || (adminKey !== expectedHash && adminKey !== `Bearer ${expectedHash}`)) {
      return res.status(403).json({ success: false, error: 'Unauthorized: Admin privileges required.' });
    }

    const { id } = req.params;
    const { price, originalPrice, stock } = req.body || {};

    if (price === undefined || isNaN(Number(price))) {
      return res.status(400).json({ success: false, error: 'Valid price is required.' });
    }

    if (!supabaseClient) {
      return res.status(500).json({ success: false, error: 'Supabase database not connected on server.' });
    }

    const numPrice = Number(price);
    const numStock = stock !== undefined && stock !== null ? Number(stock) : null;
    const numOrig = originalPrice !== undefined && originalPrice !== null ? Number(originalPrice) : null;

    const { error: pErr } = await supabaseClient.from('products').update({
      price: numPrice,
      ...(numOrig != null ? { original_price: numOrig } : {}),
      ...(numStock != null ? { stock: numStock } : {}),
      updated_at: new Date().toISOString()
    }).eq('id', id);

    if (!pErr) {
      return res.json({ success: true, id, price: numPrice, originalPrice: numOrig, stock: numStock });
    }

    const invId = PRODUCT_INVENTORY_MAP[id] || 100;
    const statusPayload = JSON.stringify({
      price: numPrice,
      originalPrice: numOrig != null ? numOrig : undefined,
      stock: numStock != null ? numStock : undefined,
      updatedAt: new Date().toISOString()
    });

    const { error: invErr } = await supabaseClient.from('inventory').upsert({
      id: invId,
      name: id,
      current: numStock != null ? numStock : 0,
      min_threshold: numPrice,
      status: statusPayload,
      updated_at: new Date().toISOString()
    });

    if (invErr) {
      return res.status(500).json({ success: false, error: invErr.message });
    }

    return res.json({ success: true, id, price: numPrice, originalPrice: numOrig, stock: numStock });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  🚀 CU Campus Store Backend Running on Port ${PORT}`);
  console.log(`  🌐 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`  💳 Razorpay Key ID: ${razorpayKeyId ? 'Configured' : 'Missing'}`);
  console.log(`  🔐 Razorpay Secret: ${razorpayKeySecret ? 'Configured' : 'Preview Mode'}`);
  console.log(`  🗄️ Supabase Cloud:  ${supabaseClient ? 'Connected' : 'Not configured'}`);
  console.log(`=======================================================`);
});
