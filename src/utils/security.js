/**
 * Security & Data Privacy Utilities
 * Chandigarh University Store
 */

/**
 * Mask sensitive phone number for display (e.g., +91 98*** **210)
 */
export function maskPhone(phone = "") {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return phone;
  const start = digits.slice(0, 2);
  const end = digits.slice(-3);
  return `+91 ${start}*** **${end}`;
}

