const fs = require('fs');
const path = require('path');
const os = require('os');
const { deleteCloudinaryImage } = require('../config/cloudinary');

const DEFAULT_RECIPE_IMAGE = '/default-recipe.svg';
const LOCAL_UPLOADS_PREFIX = '/uploads/recipes/';
const BUNDLED_UPLOADS_RECIPES_DIR = path.resolve(__dirname, '..', 'uploads', 'recipes');
const UPLOADS_RECIPES_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'culinary-compass-uploads', 'recipes')
  : BUNDLED_UPLOADS_RECIPES_DIR;

/**
 * Validate whether a recipe image field value is safe and well-formed.
 * Allows empty string (handled as default fallback), local uploaded paths,
 * the built-in fallback asset, or valid http/https URLs.
 */
const isValidRecipeImageValue = (value) => {
  if (value === undefined || value === null) return true;
  if (typeof value !== 'string') return false;

  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed === DEFAULT_RECIPE_IMAGE) return true;

  if (trimmed.startsWith(LOCAL_UPLOADS_PREFIX)) {
    const filename = trimmed.slice(LOCAL_UPLOADS_PREFIX.length);
    return Boolean(filename) && !filename.includes('/') && !filename.includes('\\') && !filename.includes('..');
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Normalize an incoming recipe image string, substituting the default fallback
 * when the trimmed value is empty.
 */
const normalizeRecipeImage = (value) => {
  if (typeof value !== 'string') return DEFAULT_RECIPE_IMAGE;
  const trimmed = value.trim();
  return trimmed || DEFAULT_RECIPE_IMAGE;
};

/**
 * Delete a locally uploaded recipe image file from disk (or a Cloudinary image in our
 * recipe folder) when replaced or when its recipe is deleted. Best-effort: never throws.
 */
const deleteLocalRecipeImage = async (imageUrl) => {
  if (typeof imageUrl !== 'string') return false;
  const trimmed = imageUrl.trim();
  if (!trimmed) return false;

  if (!trimmed.startsWith(LOCAL_UPLOADS_PREFIX)) {
    return await deleteCloudinaryImage(trimmed);
  }

  const filename = path.basename(trimmed.slice(LOCAL_UPLOADS_PREFIX.length));
  if (!filename || filename === '.' || filename === '..') return false;

  const targetPath = path.resolve(UPLOADS_RECIPES_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_RECIPES_DIR + path.sep)) {
    return false;
  }

  try {
    await fs.promises.unlink(targetPath);
    return true;
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'EROFS') return false;
    console.warn(`Unable to clean up uploaded recipe image (${filename}):`, err.message);
    return false;
  }
};

module.exports = {
  DEFAULT_RECIPE_IMAGE,
  LOCAL_UPLOADS_PREFIX,
  BUNDLED_UPLOADS_RECIPES_DIR,
  UPLOADS_RECIPES_DIR,
  isValidRecipeImageValue,
  normalizeRecipeImage,
  deleteLocalRecipeImage,
};
