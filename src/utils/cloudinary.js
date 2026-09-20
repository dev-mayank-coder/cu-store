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
  practicalFile: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
  // Blank A4 12 Sheets Emergency Pack
  paper12: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=800&q=80',
  // Blank A4 50 Sheets Standard Pack
  paper50: 'https://images.unsplash.com/photo-1586075010923-2dd4570fb338?auto=format&fit=crop&w=800&q=80',
  // Blank A4 100 Sheets Project Pack
  paper100: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=800&q=80',
  // Blank A4 250 Sheets Half Ream
  paper250: 'https://images.unsplash.com/photo-1607344645866-009c320c5ab8?auto=format&fit=crop&w=800&q=80',
  // Blank A4 500 Sheets Full Ream
  paper500: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80'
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
    // If it's an existing Cloudinary URL, inject transformations
    if (publicIdOrUrl.includes('cloudinary.com') && publicIdOrUrl.includes('/upload/')) {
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
