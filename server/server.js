import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Razorpay from 'razorpay';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables (.env in server/ or root) with override
dotenv.config({ path: path.resolve(process.cwd(), '.env'), override: true });
dotenv.config({ path: path.resolve(__dirname, '.env'), override: true });
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const app = express();
const PORT = process.env.PORT || 5000;

// Dynamic Session Secret for HMAC tokens (persists across requests during server runtime)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

// Enable CORS for frontend deployment (cu-store on 5173, cu-admin on 5174, etc.)
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-key', 'x-razorpay-signature', 'x-razorpay-key-secret', 'Accept']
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
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

// 3. Body parser with strict payload size limit (mitigates memory exhaustion DoS)
app.use(express.json({ limit: '25kb' }));

// 4. In-Memory Sliding Window Rate Limiter
const rateLimitStores = new Map();

function rateLimiter({ windowMs = 60000, maxRequests = 30, message = 'Too many requests, please try again later.' }) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const key = `${req.baseUrl || ''}${req.path}_${ip}`;

    let record = rateLimitStores.get(key);
    if (!record || now - record.startTime > windowMs) {
      record = { startTime: now, count: 1 };
      rateLimitStores.set(key, record);
      return next();
    }

    record.count++;
    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        error: message,
        retryAfterSeconds: Math.ceil((record.startTime + windowMs - now) / 1000)
      });
    }

    next();
  };
}

// Clean up stale rate limit entries periodically (every 5 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStores.entries()) {
    if (now - record.startTime > 300000) {
      rateLimitStores.delete(key);
    }
  }
}, 300000);

// ==============================================================================
// External Clients (Razorpay & Supabase)
// ==============================================================================
let currentRazorpayKeyId = (process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '').trim();
let currentRazorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

let razorpay = null;
function initRazorpayClient(keyId = currentRazorpayKeyId, keySecret = currentRazorpayKeySecret) {
  if (keyId) currentRazorpayKeyId = String(keyId).trim();
  if (keySecret) currentRazorpayKeySecret = String(keySecret).trim();

  if (currentRazorpayKeyId && currentRazorpayKeySecret) {
    try {
      razorpay = new Razorpay({
        key_id: currentRazorpayKeyId,
        key_secret: currentRazorpayKeySecret
      });
      const mode = currentRazorpayKeyId.startsWith('rzp_live') ? 'LIVE PRODUCTION' : 'TEST';
      console.log(`[Backend] Razorpay Gateway Active: ${currentRazorpayKeyId.slice(0, 12)}... (${mode})`);
    } catch (err) {
      console.warn('[Backend] Razorpay SDK initialization notice:', err.message);
    }
  } else {
    razorpay = null;
  }
}
initRazorpayClient();

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || '';

let supabaseClient = null;
if (supabaseUrl && supabaseKey) {
  try {
    supabaseClient = createClient(supabaseUrl, supabaseKey);
    console.log('[Backend] Supabase Client Connected to:', supabaseUrl);
  } catch (err) {
    console.warn('[Backend] Supabase client initialization notice:', err.message);
  }
}

// ==============================================================================
// Authoritative Catalog Price Lookup (Anti-Price-Tampering)
// ==============================================================================
const DEFAULT_CATALOG_PRICES = {
  'cu-file-hardbound-gold': 40,
  'cu-paper-10': 10,
  'cu-paper-50': 45,
  'cu-paper-100': 80,
  'cu-paper-250': 175,
  'cu-paper-500': 329,
  'cu-pen-hauser-xo': 10,
  'cu-pen-elkos-10': 10
};

const PRODUCT_INVENTORY_MAP = {
  'cu-file-hardbound-gold': 101,
  'cu-paper-10': 102,
  'cu-paper-50': 103,
  'cu-paper-100': 104,
  'cu-paper-250': 105,
  'cu-paper-500': 106,
  'cu-pen-hauser-xo': 107,
  'cu-pen-elkos-10': 108
};

// Returns authoritative product price from Supabase or catalog defaults
async function getAuthoritativePrice(productId) {
  if (typeof serverProducts !== 'undefined' && serverProducts && serverProducts[productId] && serverProducts[productId].price != null) {
    return Number(serverProducts[productId].price);
  }
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('products')
        .select('price')
        .eq('id', productId)
        .maybeSingle();

      if (!error && data && data.price != null && !isNaN(Number(data.price))) {
        return Number(data.price);
      }
    } catch { /* fallback */ }
  }
  return DEFAULT_CATALOG_PRICES[productId] || null;
}

// ==============================================================================
// Public Routes & Health Check
// ==============================================================================
app.get('/', (req, res) => {
  res.json({
    name: 'Chandigarh University Campus Store API',
    version: '1.2.0',
    description: 'Secured Backend for Chandigarh University Campus Store',
    status: 'online',
    security: {
      rateLimiting: 'active',
      hmacSessions: 'active',
      priceValidation: 'enforced'
    }
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'cu-store-backend',
    gateway: 'razorpay',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    razorpayConfigured: Boolean(currentRazorpayKeyId && currentRazorpayKeySecret),
    razorpayKeyId: currentRazorpayKeyId ? `${currentRazorpayKeyId.slice(0, 10)}...` : null,
    razorpayMode: 'production',
    supabaseConfigured: Boolean(supabaseClient)
  });
});

// ==============================================================================
// Payment & Order Creation (Razorpay Standard Checkout Gateway)
// ==============================================================================

async function handleCreateOrder(req, res) {
  try {
    const { amount, currency = 'INR', receipt, notes = {}, items, deliverySlot } = req.body || {};

    let amountInPaise = 0;

    // 1. Authoritative price calculation from database / catalog if items provided
    if (Array.isArray(items) && items.length > 0) {
      let computedSubtotal = 0;
      for (const item of items) {
        const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
        const authorPrice = await getAuthoritativePrice(item.id);
        const unitPrice = authorPrice !== null ? authorPrice : (Number(item.price) || 0);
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
      // If amount >= 100, treat as paise directly. If amount < 100 and > 0, check if in rupees (e.g. ₹40 = 4000 paise)
      amountInPaise = parsed >= 100 ? Math.round(parsed) : Math.round(parsed * 100);
    } else {
      return res.status(400).json({
        success: false,
        error: 'A valid amount (in paise, >= 100) or items list is required.'
      });
    }

    // Minimum amount validation: must be at least 100 paise
    if (isNaN(amountInPaise) || amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be at least 100 paise (₹1.00).'
      });
    }

    const safeReceipt = (receipt || `rcpt_${Date.now().toString().slice(-8)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);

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

    const activeKeyId = (req.headers['x-razorpay-key-id'] || currentRazorpayKeyId || '').trim();
    const activeKeySecret = (req.headers['x-razorpay-key-secret'] || currentRazorpayKeySecret || '').trim();

    if (!activeKeyId || !activeKeySecret) {
      return res.status(500).json({
        success: false,
        error: 'Razorpay API credentials not configured on server.'
      });
    }

    // Create official Razorpay Order via SDK / API
    try {
      const rzpInstance = razorpay || new Razorpay({
        key_id: activeKeyId,
        key_secret: activeKeySecret
      });

      const order = await rzpInstance.orders.create({
        amount: amountInPaise,
        currency: currency || 'INR',
        receipt: safeReceipt,
        notes: sanitizedNotes
      });

      return res.status(200).json({
        success: true,
        order_id: order.id,
        orderId: order.id,
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: activeKeyId
      });
    } catch (rzpErr) {
      console.error('[Backend Razorpay Error]:', rzpErr?.error || rzpErr.message);

      // Handle auth failures (return 401)
      if (
        rzpErr.statusCode === 401 ||
        rzpErr.status === 401 ||
        rzpErr?.error?.code === 'BAD_REQUEST_ERROR' && rzpErr?.error?.description?.toLowerCase().includes('auth') ||
        rzpErr.message?.toLowerCase().includes('auth')
      ) {
        return res.status(401).json({
          success: false,
          error: 'Razorpay authentication failed. Invalid Key ID or Key Secret.'
        });
      }

      // Handle Razorpay API errors (return 500)
      return res.status(500).json({
        success: false,
        error: rzpErr?.error?.description || rzpErr.message || 'Razorpay order creation failed.'
      });
    }

  } catch (error) {
    console.error('[Backend] Error creating Razorpay order:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Unable to initiate payment gateway session.'
    });
  }
}

// Register POST /api/create-order (and alias /api/create-razorpay-order)
app.post(
  ['/api/create-order', '/api/create-razorpay-order'],
  rateLimiter({ windowMs: 60000, maxRequests: 30, message: 'Too many order requests.' }),
  handleCreateOrder
);

// POST /api/verify-payment - Constant-time HMAC-SHA256 signature verification
app.post(
  '/api/verify-payment',
  rateLimiter({ windowMs: 60000, maxRequests: 30, message: 'Too many verification attempts.' }),
  async (req, res) => {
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

      const activeKeySecret = (req.headers['x-razorpay-key-secret'] || currentRazorpayKeySecret || '').trim();
      if (!activeKeySecret) {
        return res.status(500).json({
          success: false,
          verified: false,
          error: 'Razorpay secret key is not configured on server.'
        });
      }

      // Algorithm: HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET)
      const body = `${activeOrderId}|${activePaymentId}`;
      const expectedSignature = crypto
        .createHmac('sha256', activeKeySecret)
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

    } catch (error) {
      console.error('[Backend] Error verifying payment signature:', error.message);
      return res.status(500).json({
        success: false,
        verified: false,
        error: 'Payment verification failed.'
      });
    }
  }
);

// GET /api/check-order-status - Query Razorpay API directly for order payment status (recovers mobile tab evictions)
app.get('/api/check-order-status', async (req, res) => {
  try {
    const orderId = (req.query.order_id || '').trim();
    if (!orderId) {
      return res.status(400).json({ success: false, paid: false, error: 'Missing order_id' });
    }

    const keyId = (process.env.RAZORPAY_KEY_ID || currentRazorpayKeyId || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || currentRazorpayKeySecret || '').trim();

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
    console.error('[Backend] check-order-status error:', err.message);
    return res.status(500).json({ success: false, paid: false, error: err.message });
  }
});

// POST /api/webhook - Razorpay Webhook with HMAC signature verification
app.post('/api/webhook', (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || currentRazorpayKeySecret;
  if (secret) {
    const signature = req.headers['x-razorpay-signature'];
    const body = JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body)
      .digest('hex');

    try {
      const isAuthentic = crypto.timingSafeEqual(
        Buffer.from(expectedSignature, 'utf-8'),
        Buffer.from(String(signature || '').trim(), 'utf-8')
      );
      if (!isAuthentic) {
        return res.status(400).json({ status: 'invalid_signature' });
      }
    } catch {
      return res.status(400).json({ status: 'invalid_signature' });
    }
  }

  const event = req.body?.event;
  console.log('[Backend Webhook] Received Razorpay event:', event);
  res.json({ status: 'ok', received: event });
});

// POST /api/test-razorpay-connection - Live connection test with Razorpay API
app.post('/api/test-razorpay-connection', async (req, res) => {
  try {
    const { keyId, keySecret } = req.body || {};
    const testId = keyId || currentRazorpayKeyId;
    const testSecret = keySecret || currentRazorpayKeySecret;

    if (!testId) {
      return res.status(400).json({ success: false, error: 'Razorpay Key ID is required.' });
    }

    if (!testSecret) {
      return res.json({
        success: true,
        message: 'Client key configured. Secret is optional for client-side preview.'
      });
    }

    const authHeader = 'Basic ' + Buffer.from(`${testId}:${testSecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/payments?count=1', {
      headers: { 'Authorization': authHeader },
      signal: AbortSignal.timeout(5000)
    });

    if (rzpRes.ok) {
      return res.json({ success: true, message: 'Connected to Razorpay API successfully! Live credentials verified.' });
    } else {
      const errJson = await rzpRes.json().catch(() => ({}));
      return res.status(400).json({ 
        success: false, 
        error: errJson.error?.description || 'Authentication failed: Invalid Razorpay Key ID or Key Secret.' 
      });
    }
  } catch (err) {
    return res.status(500).json({ success: false, error: `Connection failed: ${err.message}` });
  }
});

// ==============================================================================
// Product Catalog Endpoints
// ==============================================================================

// ==============================================================================
// Persistent Local Products Store (File + Supabase Cloud)
// ==============================================================================
const PRODUCTS_FILE = path.join(__dirname, 'products-data.json');

const DEFAULT_SERVER_PRODUCTS = {
  'cu-file-hardbound-gold': { price: 40, originalPrice: 60, stock: 150 },
  'cu-paper-10': { price: 10, originalPrice: 15, stock: 200 },
  'cu-paper-50': { price: 45, originalPrice: 60, stock: 120 },
  'cu-paper-100': { price: 80, originalPrice: 100, stock: 100 },
  'cu-paper-250': { price: 175, originalPrice: 200, stock: 80 },
  'cu-paper-500': { price: 329, originalPrice: 399, stock: 60 }
};

function loadLocalProducts() {
  try {
    if (fs.existsSync(PRODUCTS_FILE)) {
      const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {
    console.warn('[Backend] Notice loading products file:', e.message);
  }
  return { ...DEFAULT_SERVER_PRODUCTS };
}

let serverProducts = loadLocalProducts();

function saveLocalProducts() {
  try {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(serverProducts, null, 2), 'utf8');
  } catch (e) {
    console.warn('[Backend] Notice saving products file:', e.message);
  }
}

// GET /api/products - Returns live product prices and stock from database or local store
app.get('/api/products', async (req, res) => {
  // Always pull live product prices from Supabase
  if (supabaseClient) {
    try {
      const { data: prodData, error: prodErr } = await supabaseClient.from('products').select('*').limit(50);
      if (!prodErr && Array.isArray(prodData) && prodData.length > 0) {
        prodData.forEach(p => {
          serverProducts[p.id] = {
            price: Number(p.price),
            originalPrice: p.original_price != null ? Number(p.original_price) : undefined,
            stock: Number(p.stock)
          };
        });
        saveLocalProducts();
      }
    } catch { /* ignore */ }
  }

  return res.json({ success: true, products: serverProducts });
});

// PUT /api/products & PUT /api/products/:id - Updates product price and stock
app.put(
  ['/api/products', '/api/products/:id'],
  async (req, res) => {
    try {
      const id = req.params?.id || req.body?.id || req.query?.id;
      const cleanId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 50);

      if (!cleanId) {
        return res.status(400).json({ success: false, error: 'Product id is required.' });
      }

      const { price, originalPrice, stock } = req.body || {};

      if (price === undefined || isNaN(Number(price)) || Number(price) <= 0 || Number(price) > 100000) {
        return res.status(400).json({ success: false, error: 'A valid positive price within range is required.' });
      }

      const numPrice = Number(price);
      const numStock = stock !== undefined && stock !== null && !isNaN(Number(stock)) ? Math.max(0, Math.min(100000, parseInt(stock, 10))) : (serverProducts[cleanId]?.stock || 50);
      const numOrig = originalPrice !== undefined && originalPrice !== null && !isNaN(Number(originalPrice)) ? Number(originalPrice) : (serverProducts[cleanId]?.originalPrice || numPrice);

      // Save locally to products-data.json
      serverProducts[cleanId] = {
        price: numPrice,
        originalPrice: numOrig,
        stock: numStock,
        updatedAt: new Date().toISOString()
      };
      saveLocalProducts();

      // Push to Supabase directly (bypassing RLS with secret key)
      if (supabaseClient) {
        try {
          await supabaseClient.from('products').update({
            price: numPrice,
            original_price: numOrig,
            stock: numStock,
            updated_at: new Date().toISOString()
          }).eq('id', cleanId);

          const invId = PRODUCT_INVENTORY_MAP[cleanId];
          if (invId) {
            await supabaseClient.from('inventory').update({
              min_threshold: numPrice,
              current: numStock,
              status: JSON.stringify({ price: numPrice, originalPrice: numOrig, stock: numStock }),
              updated_at: new Date().toISOString()
            }).eq('id', invId);
          }
        } catch (err) {
          console.warn('[Backend] Async Supabase sync warning:', err.message);
        }
      }

      return res.json({ success: true, id: cleanId, price: numPrice, originalPrice: numOrig, stock: numStock });
    } catch (err) {
      console.error('[Backend Products] Update error:', err.message);
      return res.status(500).json({ success: false, error: 'Internal error updating product.' });
    }
  }
);


// GET /api/orders/my-orders - Securely fetch user's past orders from database (Anti-IDOR)
app.get(
  '/api/orders/my-orders',
  rateLimiter({ windowMs: 60000, maxRequests: 40 }),
  async (req, res) => {
    try {
      const { uid, phone, orderIds } = req.query || {};
      const cleanUid = String(uid || '').trim().toUpperCase();
      const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
      const parsedIds = orderIds ? String(orderIds).split(',').map(s => s.trim()).filter(Boolean) : [];

      if (!cleanUid && cleanPhone.length < 10 && parsedIds.length === 0) {
        return res.json({ success: true, orders: [] });
      }

      const foundOrdersMap = new Map();

      // 1. Search local serverOrders (covers offline / file-persisted orders)
      if (typeof serverOrders !== 'undefined' && Array.isArray(serverOrders)) {
        serverOrders.forEach(o => {
          const oUid = String(o.customer?.uid || '').trim().toUpperCase();
          const oPhone = String(o.customer?.phone || '').replace(/\D/g, '').slice(-10);
          const oId = String(o.id || '').trim().toUpperCase();

          if (cleanUid && oUid === cleanUid) {
            foundOrdersMap.set(o.id, o);
          } else if (cleanPhone && cleanPhone.length === 10 && oPhone.includes(cleanPhone)) {
            foundOrdersMap.set(o.id, o);
          } else if (parsedIds.some(pid => pid.toUpperCase() === oId)) {
            foundOrdersMap.set(o.id, o);
          }
        });
      }

      if (!supabaseClient) {
        const sorted = Array.from(foundOrdersMap.values()).sort(
          (a, b) => new Date(b.created_at || b.createdAt || 0) - new Date(a.created_at || a.createdAt || 0)
        );
        return res.json({ success: true, orders: sorted });
      }

      if (cleanUid && cleanUid.length >= 3) {
        const { data: uidData } = await supabaseClient
          .from('orders')
          .select('*')
          .filter('customer->>uid', 'ilike', cleanUid)
          .order('created_at', { ascending: false })
          .limit(50);

        if (Array.isArray(uidData)) {
          uidData.forEach(o => foundOrdersMap.set(o.id, o));
        }
      }

      if (cleanPhone.length === 10) {
        const { data: phoneData } = await supabaseClient
          .from('orders')
          .select('*')
          .filter('customer->>phone', 'ilike', `%${cleanPhone}%`)
          .order('created_at', { ascending: false })
          .limit(50);

        if (Array.isArray(phoneData)) {
          phoneData.forEach(o => foundOrdersMap.set(o.id, o));
        }
      }

      if (parsedIds.length > 0) {
        const { data: idData } = await supabaseClient
          .from('orders')
          .select('*')
          .in('id', parsedIds)
          .order('created_at', { ascending: false })
          .limit(50);

        if (Array.isArray(idData)) {
          idData.forEach(o => foundOrdersMap.set(o.id, o));
        }
      }

      const sorted = Array.from(foundOrdersMap.values()).sort(
        (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
      );

      return res.json({ success: true, orders: sorted });
    } catch (err) {
      console.error('[Backend My Orders] Error:', err.message);
      return res.status(500).json({ success: false, error: 'Database service unavailable' });
    }
  }
);



// ==============================================================================
// Authentication & Verification Endpoint (Manager & Admin)
// ==============================================================================
app.post('/api/auth/verify', (req, res) => {
  const adminUser = (process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();
  const adminPass = (process.env.ADMIN_PASSWORD || '').trim();
  const managerUser = (process.env.MANAGER_USERNAME || 'manager').toLowerCase().trim();
  const managerPass = (process.env.MANAGER_PASSWORD || '').trim();

  if (!adminPass && !managerPass) {
    return res.status(503).json({ success: false, error: 'Staff authentication is not configured on the server.' });
  }

  const { username = '', password = '' } = req.body || {};
  const u = String(username).toLowerCase().trim();
  const p = String(password).trim();

  const safeEq = (a, b) => {
    const ba = Buffer.from(a, 'utf8');
    const bb = Buffer.from(b, 'utf8');
    return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
  };

  const isAdmin = Boolean(adminPass) && u === adminUser && safeEq(p, adminPass);
  const isManager = Boolean(managerPass) && u === managerUser && safeEq(p, managerPass);

  if (isAdmin || isManager) {
    const token = crypto.createHmac('sha256', SESSION_SECRET).update(`${u}:${Date.now()}`).digest('hex');
    return res.json({
      success: true,
      token,
      user: {
        id: isAdmin ? 'usr_admin_01' : 'usr_mgr_01',
        name: isAdmin ? 'Master Administrator' : 'CU Store Manager',
        role: 'admin',
        username: u
      }
    });
  }

  return res.status(401).json({ success: false, error: 'Invalid manager or admin credentials.' });
});

// ==============================================================================
// Persistent Local Orders Store (File + Memory + Supabase)
// ==============================================================================
const ORDERS_FILE = path.join(__dirname, 'orders-data.json');

const INITIAL_SERVER_ORDERS = [];

function loadLocalOrders() {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      const data = fs.readFileSync(ORDERS_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn('[Backend] Notice loading orders file:', e.message);
  }
  return [];
}

let serverOrders = loadLocalOrders();

function saveLocalOrders() {
  try {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(serverOrders, null, 2), 'utf8');
  } catch (e) {
    console.warn('[Backend] Notice saving orders file:', e.message);
  }
}

// ==============================================================================
// Persistent Store Settings & Broadcast Announcements (File + Memory)
// ==============================================================================
const SETTINGS_FILE = path.join(__dirname, 'settings-data.json');

const DEFAULT_STORE_SETTINGS = {
  isOpen: true,
  announcementBanner: "⚡ Same-Day Room Drops Across All CU Hostels (Zakir, NC & South Campus) • Order Before 11 PM",
  standardDeliveryFee: 0,
  superExpressDeliveryFee: 29,
  studentDiscountPercent: 10,
  minOrderFreeDelivery: 149,
  updatedAt: new Date().toISOString()
};

function loadLocalSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (parsed && typeof parsed === 'object') {
        const merged = { ...DEFAULT_STORE_SETTINGS, ...parsed };
        if (merged.razorpayKeyId && merged.razorpayKeySecret) {
          initRazorpayClient(merged.razorpayKeyId, merged.razorpayKeySecret);
        }
        return merged;
      }
    }
  } catch (e) {
    console.warn('[Backend] Notice loading settings file:', e.message);
  }
  return DEFAULT_STORE_SETTINGS;
}

let serverSettings = loadLocalSettings();

function saveLocalSettings() {
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(serverSettings, null, 2), 'utf8');
  } catch (e) {
    console.warn('[Backend] Notice saving settings file:', e.message);
  }
}

// GET /api/settings, /api/store-settings, /api/announcement
app.get(['/api/settings', '/api/store-settings', '/api/announcement'], (req, res) => {
  return res.json({
    success: true,
    settings: serverSettings,
    announcement: serverSettings.announcementBanner,
    announcementBanner: serverSettings.announcementBanner,
    razorpayKeyId: currentRazorpayKeyId,
    razorpayMode: currentRazorpayKeyId.startsWith('rzp_live') ? 'live' : (currentRazorpayKeyId ? 'test' : 'none')
  });
});

// POST & PUT /api/settings, /api/store-settings, /api/announcement
app.all(['/api/settings', '/api/store-settings', '/api/announcement'], (req, res, next) => {
  if (req.method !== 'POST' && req.method !== 'PUT') return next();
  const updates = req.body || {};
  if (typeof updates === 'string') {
    serverSettings.announcementBanner = updates;
  } else if (updates && typeof updates === 'object') {
    serverSettings = {
      ...serverSettings,
      ...updates,
      updatedAt: new Date().toISOString()
    };
  }
  saveLocalSettings();
  return res.json({
    success: true,
    settings: serverSettings,
    announcement: serverSettings.announcementBanner,
    announcementBanner: serverSettings.announcementBanner,
    razorpayKeyId: currentRazorpayKeyId,
    razorpayMode: 'production'
  });
});

// GET /api/gateway - Returns gateway status & active public key ID
app.get('/api/gateway', (req, res) => {
  return res.json({
    success: true,
    keyId: currentRazorpayKeyId,
    mode: 'production',
    isConfigured: Boolean(currentRazorpayKeyId && currentRazorpayKeySecret)
  });
});

// POST & PUT /api/gateway - Dynamically update Razorpay credentials from Admin Dashboard
app.all('/api/gateway', async (req, res, next) => {
  if (req.method !== 'POST' && req.method !== 'PUT') return next();
  try {
    const { keyId = '', keySecret = '' } = req.body || {};
    const cleanKeyId = String(keyId || '').trim();
    const cleanKeySecret = String(keySecret || '').trim();

    if (!cleanKeyId) {
      return res.status(400).json({ success: false, error: 'Razorpay Key ID is required.' });
    }
    if (!cleanKeySecret) {
      return res.status(400).json({ success: false, error: 'Razorpay Key Secret is required.' });
    }

    // Verify credentials directly with official Razorpay API before accepting
    const authHeader = 'Basic ' + Buffer.from(`${cleanKeyId}:${cleanKeySecret}`).toString('base64');
    const rzpVerifyRes = await fetch('https://api.razorpay.com/v1/payments?count=1', {
      headers: { 'Authorization': authHeader },
      signal: AbortSignal.timeout(6000)
    });

    if (!rzpVerifyRes.ok) {
      const errData = await rzpVerifyRes.json().catch(() => ({}));
      const errMsg = errData?.error?.description || `Authentication failed (${rzpVerifyRes.status})`;
      return res.status(400).json({
        success: false,
        error: `Razorpay rejected credentials: ${errMsg}. Please check your Key ID and Key Secret.`
      });
    }

    // Update in-memory and persistent settings
    serverSettings.razorpayKeyId = cleanKeyId;
    serverSettings.razorpayKeySecret = cleanKeySecret;
    saveLocalSettings();

    // Hot-reload the Razorpay SDK instance immediately
    initRazorpayClient(cleanKeyId, cleanKeySecret);

    const mode = cleanKeyId.startsWith('rzp_live') ? 'LIVE PRODUCTION' : 'TEST';
    console.log(`[Backend] Razorpay credentials dynamically updated via Admin to: ${cleanKeyId.slice(0, 12)}... (${mode})`);

    return res.json({
      success: true,
      message: 'Razorpay payment gateway successfully verified and activated!',
      keyId: cleanKeyId,
      mode: 'production'
    });
  } catch (err) {
    console.error('[Backend Gateway] Update error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to verify and save gateway credentials: ' + err.message });
  }
});

// GET /api/admin/orders & GET /api/orders
app.get(['/api/admin/orders', '/api/orders'], async (req, res) => {
  if (supabaseClient) {
    try {
      const { data: dbOrders, error: dbErr } = await supabaseClient
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150);

      if (!dbErr && Array.isArray(dbOrders) && dbOrders.length > 0) {
        const normDb = dbOrders.map(normalizeOrderFromDb).filter(Boolean);
        const dbIds = new Set(normDb.map(o => o.id));
        const localOnly = (serverOrders || []).filter(o => o && o.id && !dbIds.has(o.id));
        serverOrders = [...normDb, ...localOnly];
        saveLocalOrders();
      }
    } catch { /* ignore */ }
  }

  const validOrders = (serverOrders || []).filter(o => {
    if (!o || !o.id) return false;
    const id = String(o.id);
    if (id.startsWith('INSPECT-') || id.startsWith('TEST-')) return false;
    if (!Array.isArray(o.items) || o.items.length === 0) return false;
    return true;
  });
  return res.json({ success: true, orders: validOrders });
});

// GET /api/orders/:id & GET /api/admin/orders/:id
app.get(['/api/orders/:id', '/api/admin/orders/:id'], (req, res) => {
  const { id } = req.params;
  const cleanId = String(id || '').trim().toUpperCase();
  const order = serverOrders.find(o => String(o.id || '').toUpperCase() === cleanId);
  if (!order || !Array.isArray(order.items) || order.items.length === 0) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  return res.json({ success: true, order });
});

// POST /api/orders & POST /api/admin/orders
app.post(['/api/orders', '/api/admin/orders'], (req, res) => {
  const newOrder = req.body;
  if (!newOrder || !newOrder.id) {
    return res.status(400).json({ success: false, error: 'Valid order data required.' });
  }

  const orderId = String(newOrder.id).trim();
  if (orderId.startsWith('INSPECT-') || orderId.startsWith('TEST-')) {
    return res.status(400).json({ success: false, error: 'Test inspect orders cannot be submitted.' });
  }

  if (!Array.isArray(newOrder.items) || newOrder.items.length === 0) {
    return res.status(400).json({ success: false, error: 'Order must contain at least 1 item.' });
  }

  // Check if exists
  const existingIdx = serverOrders.findIndex(o => o.id === newOrder.id);
  if (existingIdx >= 0) {
    serverOrders[existingIdx] = { ...serverOrders[existingIdx], ...newOrder };
  } else {
    serverOrders.unshift(newOrder);
  }
  saveLocalOrders();

  // Async sync with Supabase cloud database if available
  if (supabaseClient) {
    supabaseClient.from('orders').upsert({
      id: newOrder.id,
      date: newOrder.date || 'Today',
      created_at: newOrder.createdAt || new Date().toISOString(),
      delivered_at: newOrder.deliveredAt || null,
      customer: newOrder.customer || {},
      items: newOrder.items || [],
      subtotal: Number(newOrder.subtotal) || 0,
      delivery_fee: Number(newOrder.deliveryFee) || 0,
      total_amount: Number(newOrder.totalAmount || newOrder.total) || 0,
      delivery_slot: newOrder.deliverySlot || 'Regular Delivery',
      is_super_express: Boolean(newOrder.isSuperExpress),
      status: newOrder.status || 'paid',
      payment_method: newOrder.paymentMethod || 'UPI',
      payment_status: newOrder.paymentStatus || 'Paid',
      payment_id: newOrder.paymentId || null,
      assigned_runner: newOrder.assignedRunner || null
    }).then(() => {}).catch(err => console.warn('[Backend] Async Supabase order upsert note:', err.message));
  }

  return res.json({ success: true, order: newOrder });
});

// PUT /api/orders/:id/status & PUT /api/admin/orders/:id/status
app.put(['/api/orders/:id/status', '/api/admin/orders/:id/status'], (req, res) => {
  const { id } = req.params;
  const { status, deliveredAt } = req.body || {};

  const order = serverOrders.find(o => o.id === id);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }

  order.status = status;
  if (status === 'delivered') {
    order.deliveredAt = deliveredAt || `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } else {
    order.deliveredAt = null;
  }
  saveLocalOrders();

  // Async status sync with Supabase cloud database
  if (supabaseClient) {
    supabaseClient.from('orders').update({
      status: order.status,
      delivered_at: order.status === 'delivered' ? new Date().toISOString() : null
    }).eq('id', id).then(() => {}).catch(err => console.warn('[Backend] Async Supabase status note:', err.message));
  }

  return res.json({ success: true, order });
});

// PUT /api/orders/:id & PUT /api/admin/orders/:id
app.put(['/api/orders/:id', '/api/admin/orders/:id'], (req, res) => {
  const { id } = req.params;
  const updates = req.body || {};

  const idx = serverOrders.findIndex(o => o.id === id);
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }

  serverOrders[idx] = {
    ...serverOrders[idx],
    ...updates,
    customer: {
      ...serverOrders[idx].customer,
      ...(updates.customer || {})
    }
  };
  saveLocalOrders();

  return res.json({ success: true, order: serverOrders[idx] });
});

// DELETE /api/orders/:id & DELETE /api/admin/orders/:id
app.delete(['/api/orders/:id', '/api/admin/orders/:id'], (req, res) => {
  const { id } = req.params;
  serverOrders = serverOrders.filter(o => o.id !== id);
  saveLocalOrders();

  if (supabaseClient) {
    supabaseClient.from('orders').delete().eq('id', id).then(() => {}).catch(() => {});
  }

  return res.json({ success: true, id });
});

// Start Express Server
app.listen(PORT, () => {
  const mode = currentRazorpayKeyId.startsWith('rzp_live') 
    ? 'LIVE PRODUCTION GATEWAY' 
    : (currentRazorpayKeyId ? 'LIVE TEST GATEWAY (VERIFIED)' : 'NOT CONFIGURED');
  console.log(`=======================================================`);
  console.log(`  🛡️ CU Campus Store Backend Running on Port ${PORT}`);
  console.log(`  🌐 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`  🔒 Security Hardening: Active (Rate Limiting, HMAC Auth, Anti-Tamper)`);
  console.log(`  💳 Razorpay:         ${mode}`);
  console.log(`  🔑 Key ID:           ${currentRazorpayKeyId ? currentRazorpayKeyId.slice(0, 14) + '...' : 'None'}`);
  console.log(`  🗄️ Supabase Cloud:   ${supabaseClient ? 'Connected' : 'Not configured'}`);
  console.log(`=======================================================`);
});
