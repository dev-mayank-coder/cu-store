/**
 * CU Store Frontend API Client
 * Official Razorpay Standard Checkout & Verification Client
 */

export const getApiBaseUrl = () => {
  try {
    const envUrl = import.meta.env?.VITE_API_URL;
    if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
      return envUrl.trim().replace(/\/+$/, '');
    }
  } catch {
    /* ignore */
  }
  return '';
};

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
    let res = await fetch(`${baseUrl}/api/create-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000)
    });

    if (res.status === 404) {
      // Fallback to alias if /api/create-order not found
      res = await fetch(`${baseUrl}/api/create-razorpay-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000)
      });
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
  try {
    const res = await fetch(`${baseUrl}/api/verify-payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      }),
      signal: AbortSignal.timeout(12000)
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

    return {
      verified: false,
      error: data.error || 'Payment signature verification failed. Please contact support if debited.'
    };
  } catch (err) {
    console.error('[CU Store] Payment verification network error:', err.message);
    return {
      verified: false,
      error: 'Unable to verify payment with server: ' + err.message
    };
  }
}
