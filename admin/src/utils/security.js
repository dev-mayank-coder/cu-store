/**
 * Security & Data Privacy Utilities
 * Chandigarh University Store
 */

// Optional SHA-256 hash configured via environment for offline preview (no credentials committed)
export const ROLE_HASHES = {
  admin: (import.meta.env?.VITE_ADMIN_PASSWORD_HASH || "").trim().toLowerCase()
};

/**
 * Hash a plain text string using Web Crypto API SHA-256
 */
export async function sha256Hex(text = "") {
  try {
    if (typeof window !== "undefined" && window.crypto?.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
    }
  } catch {
    /* fallback */
  }

  // Fallback simple bit-shift hash if crypto.subtle is unavailable
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return (h >>> 0).toString(16);
}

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

/**
 * Mask sensitive student UID for display (e.g., 21B***452)
 */
export function maskUid(uid = "") {
  if (!uid || uid.length < 4) return uid || "";
  const clean = uid.trim();
  const start = clean.slice(0, 3);
  const end = clean.slice(-3);
  return `${start}***${end}`;
}

/**
 * Strip potentially dangerous HTML / script characters
 */
export function sanitizeText(text = "") {
  if (typeof text !== "string") return "";
  return text
    .replace(/[<>]/g, "")
    .replace(/javascript:/gi, "")
    .trim();
}
