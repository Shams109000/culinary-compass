export const DEFAULT_RECIPE_IMAGE = '/default-recipe.svg';
export const MAX_RECIPE_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
export const ACCEPTED_RECIPE_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ACCEPTED_RECIPE_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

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
