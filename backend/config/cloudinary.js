const cloudinary = require('cloudinary').v2;

const CLOUDINARY_FOLDER = 'culinary-compass/recipes';
const ALLOWED_UPLOAD_FORMATS = 'jpg,jpeg,png,webp';

const getCloudinaryCredentials = () => ({
  cloudName: String(process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  apiKey: String(process.env.CLOUDINARY_API_KEY || '').trim(),
  apiSecret: String(process.env.CLOUDINARY_API_SECRET || '').trim(),
});

const configureCloudinary = () => {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { cloudName, apiKey, apiSecret };
};

// Configure SDK on load if environment variables are already present
configureCloudinary();

const isCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  return Boolean(cloudName && apiKey && apiSecret);
};

const getUploadSignature = () => {
  const creds = configureCloudinary();
  if (!creds) {
    const err = new Error('Cloudinary is not configured');
    err.statusCode = 503;
    err.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw err;
  }

  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request(
    {
      folder: CLOUDINARY_FOLDER,
      timestamp,
      allowed_formats: ALLOWED_UPLOAD_FORMATS,
    },
    creds.apiSecret
  );

  return {
    cloudName: creds.cloudName,
    apiKey: creds.apiKey,
    timestamp,
    folder: CLOUDINARY_FOLDER,
    allowedFormats: ALLOWED_UPLOAD_FORMATS,
    signature,
  };
};

/**
 * Extracts Cloudinary public_id ONLY for URLs hosted on res.cloudinary.com
 * inside the culinary-compass/recipes folder. Returns null for everything else.
 */
const extractCloudinaryPublicId = (imageUrl) => {
  if (typeof imageUrl !== 'string') return null;
  const trimmed = imageUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') {
      return null;
    }

    const uploadMarker = '/image/upload/';
    const uploadIdx = parsed.pathname.indexOf(uploadMarker);
    if (uploadIdx === -1) return null;

    const afterUpload = parsed.pathname.slice(uploadIdx + uploadMarker.length);
    const folderPrefix = `${CLOUDINARY_FOLDER}/`;
    const folderRegex = new RegExp(`(?:^|/)(${folderPrefix.replace(/\//g, '\\/')}.+)$`);
    const match = afterUpload.match(folderRegex);
    if (!match || !match[1]) return null;

    const decoded = decodeURIComponent(match[1]);
    // Strip file extension for Cloudinary destroy API
    const publicId = decoded.replace(/\.[^/.]+$/, '');
    return publicId || null;
  } catch {
    return null;
  }
};

/**
 * Best-effort deletion for Cloudinary images belonging to our recipe folder.
 * Never throws and never touches non-Cloudinary or external URLs.
 */
const deleteCloudinaryImage = async (imageUrl) => {
  const publicId = extractCloudinaryPublicId(imageUrl);
  if (!publicId) return false;

  const creds = configureCloudinary();
  if (!creds) return false;

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true,
    });
    if (result?.result && result.result !== 'ok' && result.result !== 'not found') {
      console.warn(`Cloudinary image deletion returned unexpected status (${publicId}):`, result.result);
      return false;
    }
    return true;
  } catch (err) {
    console.warn(`Unable to delete Cloudinary recipe image (${publicId}):`, err.message);
    return false;
  }
};

module.exports = {
  cloudinary,
  CLOUDINARY_FOLDER,
  ALLOWED_UPLOAD_FORMATS,
  configureCloudinary,
  isCloudinaryConfigured,
  getUploadSignature,
  extractCloudinaryPublicId,
  deleteCloudinaryImage,
};
