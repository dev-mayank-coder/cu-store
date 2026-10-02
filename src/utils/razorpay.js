import { createRazorpayOrderApi, verifyRazorpayPaymentApi, checkOrderStatusApi } from './api';

/**
 * Official Razorpay Standard Web Checkout Integration
 * Chandigarh University Campus Store
 */

export const getRazorpayKey = () => {
  const envKey = import.meta.env?.VITE_RAZORPAY_KEY_ID;
  if (envKey && typeof envKey === 'string' && envKey.trim()) {
    return envKey.trim();
  }
  try {
    const savedKey = localStorage.getItem("cu_razorpay_key");
    if (savedKey && savedKey.trim()) {
      return savedKey.trim();
    }
  } catch {
    /* ignore */
  }
  return "rzp_test_your_key_id";
};

export const setRazorpayKey = (key) => {
  try {
    if (key && key.trim()) {
      localStorage.setItem("cu_razorpay_key", key.trim());
    } else {
      localStorage.removeItem("cu_razorpay_key");
    }
  } catch {
    /* ignore */
  }
};

export const isRazorpayLiveConfigured = () => {
  const key = getRazorpayKey();
  return Boolean(key && key.startsWith('rzp_'));
};

/**
 * Dynamically load Razorpay Checkout script if not already present
 */
export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src*="checkout.razorpay.com"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

/**
 * Open Razorpay Standard Checkout Modal
 * 1. Rapidly creates order via backend or falls back to direct client checkout
 * 2. Opens Razorpay modal instantly
 * 3. Verifies payment on return (with auto-recovery for mobile UPI app switching)
 */
export const openRazorpayCheckout = async ({
  amount,
  items,
  deliverySlot,
  customerName = "Student",
  customerEmail,
  customerPhone = "9123456789",
  hostel = "NC 3",
  room = "404",
  uid = "21BCS10452",
  onOrderCreated,
  onSuccess,
  onFailure,
  onDismiss
}) => {
  // 1. Ensure Razorpay SDK script is available
  const isLoaded = await loadRazorpayScript();
  if (!isLoaded || !window.Razorpay) {
    const sdkError = new Error("Razorpay SDK could not be loaded. Please check your internet connection.");
    if (onFailure) {
      onFailure(sdkError);
    } else {
      alert(sdkError.message);
    }
    return false;
  }

  const fallbackKey = getRazorpayKey();
  let orderId = "";
  let keyId = fallbackKey;
  let chargeAmount = Math.round(Number(amount || 0) * 100);

  // 2. Rapid backend order session creation (with graceful direct-mode fallback)
  try {
    const orderRes = await createRazorpayOrderApi({
      amount,
      items,
      deliverySlot,
      receipt: `rcpt_${Date.now().toString().slice(-8)}`,
      notes: { hostel, room, uid, customerName }
    });

    if (orderRes?.success && (orderRes.order_id || orderRes.orderId)) {
      orderId = orderRes.order_id || orderRes.orderId;
      keyId = orderRes.keyId || fallbackKey;
      chargeAmount = orderRes.amount || chargeAmount;
      if (onOrderCreated) onOrderCreated(orderId);
    }
  } catch (err) {
    console.warn("[Razorpay] Fast-path fallback to direct gateway checkout:", err.message);
  }

  const cleanPhone = (customerPhone || "9123456789").replace(/[^0-9]/g, "");
  const formattedPhone = cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone;
  const cleanEmail = customerEmail || `${(uid || "student").toLowerCase().replace(/[^a-z0-9]/g, "")}@cuchd.in`;

  // 3. Configure Razorpay Standard Checkout Options
  const options = {
    key: keyId,
    amount: chargeAmount,
    currency: "INR",
    name: "CU Campus Store",
    description: `Chandigarh University Order • ${hostel} Rm ${room}`,
    image: "https://cdn.razorpay.com/logos/7K3b6d1noWhWu1_medium.png",
    prefill: {
      name: customerName || "Chandigarh University Student",
      email: cleanEmail,
      contact: formattedPhone
    },
    notes: {
      hostel: hostel || "Hostel Drop",
      room_number: room || "Room",
      student_uid: uid || "CU Student",
      store: "Chandigarh University Practical & Stationery Hub"
    },
    theme: {
      color: "#10B981",
      backdrop_color: "rgba(9, 13, 22, 0.92)"
    },
    modal: {
      ondismiss: async function () {
        // When returning from UPI apps (FamPay, PhonePe, GPay), the modal may auto-dismiss.
        // Confirm with backend before treating as dismissal.
        if (orderId) {
          try {
            const status = await checkOrderStatusApi(orderId);
            if (status.paid && onSuccess) {
              onSuccess({
                paymentId: status.paymentId,
                orderId,
                signature: '',
                method: status.method ? `Razorpay (${status.method.toUpperCase()})` : "UPI (App Verified)",
                paymentStatus: "Paid"
              });
              return;
            }
          } catch { /* proceed */ }
        }
        if (onDismiss) onDismiss();
      },
      escape: true,
      animation: true,
      backdropclose: false
    },
    handler: async function (response) {
      try {
        let isVerified = false;
        if (response.razorpay_order_id && response.razorpay_signature) {
          try {
            const verifyRes = await verifyRazorpayPaymentApi({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            isVerified = Boolean(verifyRes?.verified);
          } catch {
            isVerified = Boolean(response.razorpay_payment_id && response.razorpay_payment_id.startsWith('pay_'));
          }
        } else {
          isVerified = Boolean(response.razorpay_payment_id && response.razorpay_payment_id.startsWith('pay_'));
        }

        if (isVerified) {
          if (onSuccess) {
            onSuccess({
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id || orderId,
              signature: response.razorpay_signature || '',
              method: "Razorpay (UPI / Card / NetBanking)",
              paymentStatus: "Paid"
            });
          }
        } else {
          // Double check order status with backend before declaring mismatch
          if (orderId) {
            try {
              const status = await checkOrderStatusApi(orderId);
              if (status.paid && onSuccess) {
                onSuccess({
                  paymentId: status.paymentId || response.razorpay_payment_id,
                  orderId,
                  signature: '',
                  method: status.method || "UPI",
                  paymentStatus: "Paid"
                });
                return;
              }
            } catch { /* ignore */ }
          }
          const verifyError = new Error("Payment signature verification failed. If money was debited, your order will auto-sync.");
          if (onFailure) onFailure(verifyError);
        }
      } catch (verifyErr) {
        if (onFailure) onFailure(verifyErr);
      }
    }
  };

  if (orderId) {
    options.order_id = orderId;
  }

  try {
    const rzp = new window.Razorpay(options);

    // Handle payment.failed event
    // Crucial for mobile UPI (FamPay, PhonePe, GPay):
    // When users switch between apps, Razorpay modal sometimes fires a premature failure event.
    // Verify payment with backend before showing error!
    rzp.on("payment.failed", async function (response) {
      if (orderId) {
        try {
          const status = await checkOrderStatusApi(orderId);
          if (status.paid && onSuccess) {
            onSuccess({
              paymentId: status.paymentId,
              orderId,
              signature: '',
              method: status.method ? `Razorpay (${status.method.toUpperCase()})` : "UPI (Auto-Recovered)",
              paymentStatus: "Paid"
            });
            return;
          }
        } catch { /* ignore */ }
      }

      const errorMsg = response?.error?.description || response?.error?.reason || "Payment was declined by bank or UPI app.";
      const error = new Error(errorMsg);
      error.details = response?.error;
      if (onFailure) {
        onFailure(error);
      } else {
        alert(`Payment Incomplete: ${errorMsg}`);
      }
    });

    rzp.open();
    return true;
  } catch (err) {
    console.error("[Razorpay Modal Error]:", err);
    if (onFailure) onFailure(err);
    return false;
  }
};
