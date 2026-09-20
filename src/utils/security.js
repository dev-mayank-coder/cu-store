/**
 * Security & Data Privacy Utilities
 * Chandigarh University Store
 */

// Precomputed SHA-256 hashes for privileged role verification (no plain-text passwords in code)
export const ROLE_HASHES = {
  // SHA-256 of manager password
  manager: "5148fc124d0836d30ab5cbf9d6804ac8a69ffd6840eb904c0dbedbbbd31f54d9",
  // SHA-256 of super admin password
  admin: "df0c70eddc5e7210cd7fbc8e3c61d3f8ccb4ba9db8a545aeb8404d521f37afb4"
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
