export const DEFAULT_RECIPE_IMAGE = '/default-recipe.svg';
export const MAX_RECIPE_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
export const ACCEPTED_RECIPE_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ACCEPTED_RECIPE_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

const CLOUDINARY_RECIPE_FOLDER = 'culinary-compass/recipes';

/**
 * Checks whether a URL is hosted by Cloudinary inside our Culinary Compass recipe folder.
 */
const isOurCloudinaryUrl = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') return false;
    return (
      parsed.pathname.includes('/image/upload/') &&
      parsed.pathname.includes(`/${CLOUDINARY_RECIPE_FOLDER}/`)
    );
  } catch {
    return false;
  }
};

/**
 * Returns true when an image value was created via our upload flow
 * (either a legacy local /uploads/... path or a Cloudinary URL in our recipe folder).
 */
export const isHostedUpload = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return trimmed.startsWith('/uploads/') || isOurCloudinaryUrl(trimmed);
};

/**
 * Inserts Cloudinary on-the-fly optimization parameters (f_auto,q_auto,w_<width>)
 * ONLY for our Cloudinary recipe URLs. Returns every other URL unchanged.
 */
export const cloudinaryOptimized = (url, width = 600) => {
  if (!isOurCloudinaryUrl(url)) {
    return url;
  }

  const safeWidth = Number.isFinite(Number(width)) && Number(width) > 0 ? Math.round(Number(width)) : 600;
  const uploadMarker = '/image/upload/';
  const idx = url.indexOf(uploadMarker);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + uploadMarker.length);
  const rest = url.slice(idx + uploadMarker.length);
  const transform = `f_auto,q_auto,w_${safeWidth}/`;

  if (rest.startsWith('f_auto,')) {
    return url;
  }

  return `${prefix}${transform}${rest}`;
};

/**
 * Validate whether a string is a properly formatted http or https URL.
 */
export const isValidHttpUrl = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
};

/**
 * Resolve stored recipe image references into a browser-loadable URL,
 * falling back to DEFAULT_RECIPE_IMAGE when missing.
 */
export const resolveRecipeImage = (src) => {
  if (typeof src !== 'string' || !src.trim()) {
    return DEFAULT_RECIPE_IMAGE;
  }

  const trimmed = src.trim();
  if (trimmed === DEFAULT_RECIPE_IMAGE) {
    return DEFAULT_RECIPE_IMAGE;
  }

  if (trimmed.startsWith('/uploads/')) {
    const apiUrl = import.meta.env.VITE_API_URL;
    if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
      try {
        return `${new URL(apiUrl).origin}${trimmed}`;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }

  return trimmed;
};

/**
 * Shared img onError handler so failed loads swap cleanly once to the fallback image.
 */
export const handleRecipeImageError = (event) => {
  const img = event?.currentTarget || event?.target;
  if (!img || img.dataset?.fallbackApplied === 'true') return;
  if (img.dataset) {
    img.dataset.fallbackApplied = 'true';
  }
  img.src = DEFAULT_RECIPE_IMAGE;
};
