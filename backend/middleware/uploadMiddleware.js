const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { UPLOADS_RECIPES_DIR } = require('../utils/fileCleanup');

const MAX_RECIPE_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const ensureUploadsDir = () => {
  try {
    fs.mkdirSync(UPLOADS_RECIPES_DIR, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') {
      console.warn('Unable to initialize uploads directory:', err.message);
    }
  }
};

ensureUploadsDir();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      fs.mkdirSync(UPLOADS_RECIPES_DIR, { recursive: true });
      cb(null, UPLOADS_RECIPES_DIR);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const extFromMime = ALLOWED_MIME_TO_EXT[file.mimetype?.toLowerCase()];
    const rawExt = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : extFromMime || '.jpg';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `recipe-${uniqueSuffix}${safeExt}`);
  },
});

const fileFilter = (req, file, cb) => {
  const mime = (file.mimetype || '').toLowerCase();
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (ALLOWED_MIME_TO_EXT[mime] && (!ext || ALLOWED_EXTENSIONS.has(ext))) {
    return cb(null, true);
  }

  const err = new Error('Invalid file format. Only JPG, JPEG, PNG, and WebP images are allowed.');
  err.statusCode = 400;
  return cb(err);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_RECIPE_IMAGE_BYTES,
    files: 1,
  },
});

/**
 * Middleware wrapper around Multer single-image upload so file validation
 * and size errors return clean 400 JSON responses.
 */
const uploadRecipeImage = (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Image size must be 5MB or less.',
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'Invalid image upload request.',
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || 'Unable to upload recipe image.',
    });
  });
};

module.exports = {
  MAX_RECIPE_IMAGE_BYTES,
  uploadRecipeImage,
};
