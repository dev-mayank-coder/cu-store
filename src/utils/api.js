/**
 * CU Store Frontend API Client
 * Official Razorpay Standard Checkout & Verification Client
 */

export const getApiBaseUrl = () => {
  try {
    if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      return 'http://localhost:5000';
    }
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
      signal: AbortSignal.timeout(5000)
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
    const res = await fetch(`${baseUrl}/api/health`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(3000)
    });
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
 * Endpoint: POST /api/create-order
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
    const res = await fetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000)
    });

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

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(`${baseUrl}/api/verify-payment`, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body,
        signal: AbortSignal.timeout(4000)
      });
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
      if (attempt < 1) await new Promise((resolve) => setTimeout(resolve, 300));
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
    const res = await fetch(`${baseUrl}/api/check-order-status?order_id=${encodeURIComponent(orderId)}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(3500)
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('[CU Store] checkOrderStatusApi error:', err.message);
  }
  return { success: false, paid: false };
}
