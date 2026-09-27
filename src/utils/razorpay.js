import { createRazorpayOrderApi, verifyRazorpayPaymentApi } from './api';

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
  return "";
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
 * 1. Calls backend endpoint to create order (POST /api/create-order)
 * 2. Opens Razorpay modal with order_id
 * 3. On success, receives razorpay_payment_id, razorpay_order_id, razorpay_signature
 * 4. Sends all three to backend verify endpoint (POST /api/verify-payment)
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

  // 2. Call backend endpoint to create order
  const orderRes = await createRazorpayOrderApi({
    amount,
    items,
    deliverySlot,
    receipt: `rcpt_${Date.now().toString().slice(-8)}`,
    notes: { hostel, room, uid, customerName }
  });

  if (!orderRes.success || (!orderRes.order_id && !orderRes.orderId)) {
    const orderError = new Error(orderRes.error || "Failed to initiate Razorpay order session.");
    if (onFailure) {
      onFailure(orderError);
    } else {
      alert(orderError.message);
    }
    return false;
  }

  const orderId = orderRes.order_id || orderRes.orderId;
  if (onOrderCreated) onOrderCreated(orderId);
  const keyId = orderRes.keyId || getRazorpayKey();

  const cleanPhone = (customerPhone || "9123456789").replace(/[^0-9]/g, "");
  const cleanEmail = customerEmail || `${(uid || "student").toLowerCase().replace(/[^a-z0-9]/g, "")}@cuchd.in`;

  // 3. Configure Razorpay Standard Checkout Options
  const options = {
    key: keyId,
    amount: orderRes.amount || Math.round(Number(amount || 0) * 100),
    currency: orderRes.currency || "INR",
    name: "CU Campus Store",
    description: `Chandigarh University Hostel Order • ${hostel} Rm ${room}`,
    image: "https://cdn.razorpay.com/logos/7K3b6d1noWhWu1_medium.png",
    order_id: orderId,
    prefill: {
      name: customerName || "Chandigarh University Student",
      email: cleanEmail,
      contact: cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone
    },
    notes: {
      hostel: hostel || "Hostel Drop",
      room_number: room || "Room",
      student_uid: uid || "CU Student",
      store: "Chandigarh University Practical & Stationery Hub"
    },
    theme: {
      color: "#10B981",
      backdrop_color: "rgba(9, 13, 22, 0.9)"
    },
    handler: async function (response) {
      try {
        // Step 3: Send payment_id, order_id, signature to verify endpoint
        const verifyRes = await verifyRazorpayPaymentApi({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature
        });

        if (verifyRes.verified) {
          if (onSuccess) {
            onSuccess({
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id || orderId,
              signature: response.razorpay_signature,
              method: "Razorpay (UPI / Card / NetBanking)",
              paymentStatus: "Paid"
            });
          }
        } else {
          const verifyError = new Error(verifyRes.error || "Payment signature mismatch: Verification failed.");
          if (onFailure) {
            onFailure(verifyError);
          } else {
            alert(verifyError.message);
          }
        }
      } catch (verifyErr) {
        if (onFailure) onFailure(verifyErr);
      }
    },
    modal: {
      ondismiss: function () {
        // Handle modal dismiss (user cancelled payment)
        if (onDismiss) onDismiss();
      },
      escape: true,
      animation: true
    }
  };

  try {
    const rzp = new window.Razorpay(options);

    // Handle payment.failed event
    rzp.on("payment.failed", function (response) {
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
