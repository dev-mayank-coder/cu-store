/**
 * Cloudinary Media & Product Image Service
 * Optimizes Chandigarh University Campus Store products with:
 * - f_auto: Automatic WebP/AVIF delivery
 * - q_auto: Intelligent perceptual compression
 * - w_auto/c_scale: Responsive image scaling
 */

const DEFAULT_CLOUD_NAME = 'cu-store-campus';

export const getCloudName = () => {
  try {
    const envCloud = import.meta.env?.VITE_CLOUDINARY_CLOUD_NAME;
    if (envCloud && typeof envCloud === 'string' && envCloud.trim()) {
      return envCloud.trim();
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_CLOUD_NAME;
};

/**
 * Curated high-performance Cloudinary CDN product assets
 */
export const CLOUDINARY_ASSETS = {
  // Official Hardbound Practical File
  practicalFile: 'https://res.cloudinary.com/k3vvwvyx/image/upload/f_auto,q_auto/Picsart_26-09-20_01-17-34-446',
  // Blank A4 12 Sheets Emergency Pack
  paper12: 'https://res.cloudinary.com/k3vvwvyx/image/upload/f_auto,q_auto/12',
  // Blank A4 50 Sheets Standard Pack
  paper50: 'https://res.cloudinary.com/k3vvwvyx/image/upload/f_auto,q_auto/50',
  // Blank A4 100 Sheets Project Pack
  paper100: 'https://res.cloudinary.com/k3vvwvyx/image/upload/f_auto,q_auto/100',
  // Blank A4 250 Sheets Half Ream
  paper250: 'https://res.cloudinary.com/k3vvwvyx/image/upload/f_auto,q_auto/250',
  // Blank A4 500 Sheets Full Ream
  paper500: 'https://res.cloudinary.com/k3vvwvyx/image/upload/f_auto,q_auto/500',
  // Hauser XO Ball Pen (Blue, Black, Red)
  hauserXO: 'https://res.cloudinary.com/k3vvwvyx/image/upload/v1790934961/file_000000002ad0820b9b9710576ce0c0a9.png',
  // Elkos Blue Pen
  elkos10: 'https://res.cloudinary.com/k3vvwvyx/image/upload/v1790934947/file_00000000cef481faa9c0741e955dee5a.png'
};

/**
 * Generate Cloudinary optimized delivery URL
 * @param {string} publicIdOrUrl - Cloudinary public ID or external image URL
 * @param {object} options - { width, height, quality, crop, format }
 */
export function getOptimizedImageUrl(publicIdOrUrl, options = {}) {
  if (!publicIdOrUrl) return '';

  const {
    width = 800,
    height,
    quality = 'auto',
    crop = 'limit',
    format = 'auto'
  } = options;

  const cloudName = getCloudName();

  // If it's already a full URL
  if (publicIdOrUrl.startsWith('http://') || publicIdOrUrl.startsWith('https://')) {
    // If it's an existing Cloudinary URL, only inject transformations if not already present
    if (publicIdOrUrl.includes('cloudinary.com') && publicIdOrUrl.includes('/upload/')) {
      if (publicIdOrUrl.includes('/upload/f_') || publicIdOrUrl.includes('/upload/q_') || publicIdOrUrl.includes('/upload/c_')) {
        return publicIdOrUrl;
      }
      const transformString = `f_${format},q_${quality},w_${width},c_${crop}${height ? `,h_${height}` : ''}/`;
      return publicIdOrUrl.replace('/upload/', `/upload/${transformString}`);
    }
    // Return direct URL as is
    return publicIdOrUrl;
  }

  // Build full Cloudinary URL from public ID
  const transform = [`f_${format}`, `q_${quality}`, `w_${width}`, `c_${crop}`];
  if (height) transform.push(`h_${height}`);

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transform.join(',')}/${publicIdOrUrl}`;
}
