/**
 * CU Store Frontend API Client
 * Official Razorpay Standard Checkout & Verification Client
 */

const fetchWithTimeout = async (url, options = {}, timeoutMs = 12000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
};

export const getApiBaseUrl = () => {
  try {
    const envUrl = import.meta.env?.VITE_API_URL;
    if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
      return envUrl.trim().replace(/\/+$/, '');
    }
  } catch {
    /* ignore */
  }
  return 'https://cu-store.onrender.com';
};

/**
 * Pre-warm backend connection (fire-and-forget, primes TLS/HTTP2 pool)
 */
export function prewarmBackend() {
  try {
    const baseUrl = getApiBaseUrl();
    fetch(`${baseUrl}/api/health`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(3500)
    }).catch(() => {});
  } catch {
    /* ignore */
  }
}

/**
 * Check backend health status
 */
export async function checkBackendHealth() {
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetchWithTimeout(`${baseUrl}/api/health`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    }, 3000);
    if (res.ok) {
      const data = await res.json();
      return { online: true, ...data };
    }
  } catch {
    /* backend offline or unreachable */
  }
  return { online: false, status: 'offline' };
}

/**
 * Call Backend to create official Razorpay Order ID
 * Endpoint: POST /api/create-order (with fallback to /api/create-razorpay-order)
 */
export async function createRazorpayOrderApi({ amount, items, deliverySlot, receipt, notes = {} }) {
  const baseUrl = getApiBaseUrl();
  const amountInPaise = Math.round(Number(amount || 0) * 100);

  const payload = {
    amount: amountInPaise,
    currency: 'INR',
    receipt: receipt || `rcpt_${Date.now().toString().slice(-8)}`,
    items,
    deliverySlot,
    notes
  };

  try {
    let res = await fetchWithTimeout(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload)
    }, 4500);

    if (res.status === 404) {
      // Fallback to alias if /api/create-order not found
      res = await fetchWithTimeout(`${baseUrl}/api/create-razorpay-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      }, 4500);
    }

    const data = await res.json().catch(() => ({}));

    if (res.ok && data.success && (data.order_id || data.orderId)) {
      const orderId = data.order_id || data.orderId;
      return {
        success: true,
        order_id: orderId,
        orderId: orderId,
        amount: data.amount,
        currency: data.currency || 'INR',
        keyId: data.keyId
      };
    }

    return {
      success: false,
      error: data.error || `Server error (${res.status})`
    };
  } catch (err) {
    console.error('[CU Store] Backend create-order API error:', err.message);
    return {
      success: false,
      error: 'Backend API is offline or unreachable: ' + err.message
    };
  }
}

/**
 * Call Backend to verify payment signature cryptographically
 * Endpoint: POST /api/verify-payment
 * Returns success only if signatures match
 */
export async function verifyRazorpayPaymentApi({
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature
}) {
  const baseUrl = getApiBaseUrl();
  const body = JSON.stringify({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
  let lastError = 'Unable to verify payment with server.';

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetchWithTimeout(`${baseUrl}/api/verify-payment`, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body
      }, 12000);
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success && data.verified) {
        return {
          verified: true,
          paymentId: data.paymentId || data.payment_id || razorpay_payment_id,
          orderId: data.orderId || data.order_id || razorpay_order_id,
          mode: data.mode || 'production'
        };
      }

      lastError = data.error || 'Payment signature verification failed. Please contact support if debited.';
      if (res.status >= 400 && res.status < 500) break;
    } catch (err) {
      lastError = 'Unable to verify payment with server: ' + err.message;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
    }
  }

  return { verified: false, error: lastError };
}

/**
 * Check payment status of an order directly via backend (handles mobile app switch / LMK tab reload)
 */
export async function checkOrderStatusApi(orderId) {
  if (!orderId) return { success: false, paid: false };
  const baseUrl = getApiBaseUrl();
  try {
    const res = await fetchWithTimeout(`${baseUrl}/api/check-order-status?order_id=${encodeURIComponent(orderId)}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    }, 6000);
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('[CU Store] checkOrderStatusApi error:', err.message);
  }
  return { success: false, paid: false };
}
