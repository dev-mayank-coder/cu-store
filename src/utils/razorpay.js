/**
 * Legacy forwarder: Razorpay has been replaced with Cashfree Gateway.
 * Re-exporting Cashfree implementations for safety and backward compatibility.
 */
export * from './cashfree';
export {
  openCashfreeCheckout as openRazorpayCheckout,
  getCashfreeAppId as getRazorpayKey,
  setCashfreeAppId as setRazorpayKey
} from './cashfree';
