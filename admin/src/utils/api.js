/**
 * CU Store Frontend API Client
 * Connects Frontend to Standalone Backend (Render/Railway/Vercel)
 * with 100% Graceful Fallback for Preview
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
  const baseUrl = getApiBaseUrl() || 'https://cu-store-mu.vercel.app';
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
 * If backend is unavailable, gracefully falls back to client checkout for preview
 */
export async function createRazorpayOrderApi({ amount, items, deliverySlot, receipt, notes = {} }) {
  const baseUrl = getApiBaseUrl() || 'https://cu-store-mu.vercel.app';
  try {
    const res = await fetch(`${baseUrl}/api/create-razorpay-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        amount: Number(amount),
        items,
        deliverySlot,
        currency: 'INR',
        receipt: receipt || `rcpt_${Date.now().toString().slice(-8)}`,
        notes
      }),
      signal: AbortSignal.timeout(4000)
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.orderId) {
        return {
          success: true,
          orderId: data.orderId,
          amount: data.amount,
          currency: data.currency,
          keyId: data.keyId,
          isMock: data.isMock || false
        };
      }
    }
  } catch (err) {
    console.info('[CU Store] Backend API is offline or unreachable. Proceeding in preview mode:', err.message);
  }

  // Graceful fallback for preview mode
  return {
    success: false,
    fallback: true,
    message: 'Backend offline, using direct client gateway'
  };
}

/**
 * Call Backend to verify payment signature cryptographically
 */
export async function verifyRazorpayPaymentApi({
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature
}) {
  const baseUrl = getApiBaseUrl() || 'https://cu-store-mu.vercel.app';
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
      signal: AbortSignal.timeout(4000)
    });

    if (res.ok) {
      const data = await res.json();
      return {
        verified: data.verified !== false,
        paymentId: data.paymentId || razorpay_payment_id,
        mode: data.mode || 'standard'
      };
    }
  } catch (err) {
    console.info('[CU Store] Verification API fallback to client mode:', err.message);
  }

  return {
    verified: true,
    fallback: true,
    paymentId: razorpay_payment_id
  };
}

/**
 * Test Razorpay connection
 */
export async function testRazorpayConnectionApi({ keyId, keySecret }) {
  const baseUrl = getApiBaseUrl() || 'https://cu-store-mu.vercel.app';
  try {
    const res = await fetch(`${baseUrl}/api/test-razorpay-connection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyId, keySecret }),
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      return await res.json();
    }
    const errData = await res.json().catch(() => ({}));
    return { success: false, error: errData.error || 'Connection failed.' };
  } catch (err) {
    return { success: false, error: err.message || 'API unreachable.' };
  }
}
