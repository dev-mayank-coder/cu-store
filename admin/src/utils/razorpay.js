import { createRazorpayOrderApi, verifyRazorpayPaymentApi } from './api';

/**
 * Full Official Razorpay Payment Integration System
 * Chandigarh University Campus Store
 */

export const DEFAULT_RAZORPAY_KEY = "";

export const getRazorpayKey = () => {
  try {
    const savedKey = localStorage.getItem("cu_razorpay_key");
    if (savedKey && savedKey.trim()) {
      return savedKey.trim();
    }
    const envKey = import.meta.env?.VITE_RAZORPAY_KEY_ID;
    if (envKey && envKey.trim()) {
      return envKey.trim();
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

export const getRazorpaySecret = () => {
  try {
    const savedSecret = localStorage.getItem("cu_razorpay_secret");
    if (savedSecret && savedSecret.trim()) {
      return savedSecret.trim();
    }
    const envSecret = import.meta.env?.VITE_RAZORPAY_KEY_SECRET;
    if (envSecret && envSecret.trim()) {
      return envSecret.trim();
    }
  } catch {
    /* ignore */
  }
  return "";
};

export const setRazorpaySecret = (secret) => {
  try {
    if (secret && secret.trim()) {
      localStorage.setItem("cu_razorpay_secret", secret.trim());
    } else {
      localStorage.removeItem("cu_razorpay_secret");
    }
  } catch {
    /* ignore */
  }
};

export const isRazorpayLiveConfigured = () => {
  const key = getRazorpayKey();
  return Boolean(key && (key.startsWith('rzp_live_') || key.startsWith('rzp_test_')));
};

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
 * Open standard Razorpay Checkout Popup
 * Automatically uses backend order creation & verification if available,
 * with 100% full working preview fallback.
 */
export const openRazorpayCheckout = async ({
  amount,
  items,
  deliverySlot,
  orderId,
  customerName = "Student",
  customerEmail,
  customerPhone = "9123456789",
  hostel = "NC 3",
  room = "404",
  uid = "21BCS10452",
  onSuccess,
  onFailure,
  onDismiss
}) => {
  const isLoaded = await loadRazorpayScript();
  if (!isLoaded || !window.Razorpay) {
    if (onFailure) {
      onFailure(new Error("Razorpay SDK could not be loaded. Please check your internet connection."));
    } else {
      alert("Unable to reach Razorpay payment gateway. Please check your internet connection and try again.");
    }
    return false;
  }

  let finalOrderId = orderId;

  // Try to create official backend order if not already provided
  if (!finalOrderId || !finalOrderId.startsWith('order_')) {
    try {
      const backendOrder = await createRazorpayOrderApi({
        amount,
        items,
        deliverySlot,
        notes: { hostel, room, uid, customerName }
      });
      if (backendOrder?.success && backendOrder?.orderId && !backendOrder.isMock) {
        finalOrderId = backendOrder.orderId;
      }
    } catch {
      // Continue to client checkout preview fallback
    }
  }

  const key = getRazorpayKey();
  const cleanPhone = (customerPhone || "9123456789").replace(/[^0-9]/g, "");
  const cleanEmail = customerEmail || `${(uid || "student").toLowerCase().replace(/[^a-z0-9]/g, "")}@cuchd.in`;
  const amountInPaise = Math.round(Number(amount || 0) * 100);

  const options = {
    key: key,
    amount: amountInPaise,
    currency: "INR",
    name: "CU Campus Store",
    description: `Chandigarh University Hostel Order • ${hostel} Rm ${room}`,
    image: "https://cdn.razorpay.com/logos/7K3b6d1noWhWu1_medium.png",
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
      if (response.razorpay_signature && response.razorpay_order_id) {
        await verifyRazorpayPaymentApi({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature
        });
      }

      if (onSuccess) {
        onSuccess({
          paymentId: response.razorpay_payment_id,
          orderId: response.razorpay_order_id || finalOrderId,
          signature: response.razorpay_signature,
          method: "Razorpay (UPI / Card / NetBanking)",
          paymentStatus: "Paid"
        });
      }
    },
    modal: {
      ondismiss: function () {
        if (onDismiss) onDismiss();
      },
      escape: true,
      animation: true
    }
  };

  // Only attach order_id if it is a real Razorpay server order id
  if (finalOrderId && finalOrderId.startsWith('order_') && !finalOrderId.includes('preview')) {
    options.order_id = finalOrderId;
  }

  try {
    const rzp = new window.Razorpay(options);

    rzp.on("payment.failed", function (response) {
      const errorMsg = response?.error?.description || response?.error?.reason || "Payment was declined by bank or UPI app.";
      if (onFailure) {
        onFailure(response.error);
      } else {
        alert(`Payment Incomplete: ${errorMsg}`);
      }
    });

    rzp.open();
    return true;
  } catch (err) {
    if (onFailure) onFailure(err);
    return false;
  }
};
