import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Upload, Link2, Trash2, Image as ImageIcon, CheckCircle2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  DEFAULT_RECIPE_IMAGE,
  MAX_RECIPE_IMAGE_BYTES,
  ACCEPTED_RECIPE_IMAGE_TYPES,
  ACCEPTED_RECIPE_IMAGE_EXTENSIONS,
  isHostedUpload,
  isValidHttpUrl,
  resolveRecipeImage,
  handleRecipeImageError,
} from '../../utils/recipeImages';

/**
 * Dual-mode recipe image selector supporting direct signed Cloudinary upload
 * (with local-dev Multer fallback), pasted HTTP/HTTPS image URLs, live preview,
 * removal, and fallback indication.
 */
const RecipeImageInput = ({ value, onChange, onErrorStateChange }) => {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const initialIsExternalUrl = Boolean(
    value && /^https?:\/\//i.test(value.trim()) && !isHostedUpload(value)
  );
  const [activeTab, setActiveTab] = useState(initialIsExternalUrl ? 'url' : 'upload');
  const [urlInput, setUrlInput] = useState(initialIsExternalUrl ? value : '');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imageLoadError, setImageLoadError] = useState(false);

  // Sync URL input when an existing recipe finishes loading in Edit mode
  useEffect(() => {
    const trimmed = (value || '').trim();
    if (/^https?:\/\//i.test(trimmed) && !isHostedUpload(trimmed)) {
      setUrlInput(trimmed);
      setActiveTab('url');
    } else if (!trimmed || trimmed === DEFAULT_RECIPE_IMAGE || isHostedUpload(trimmed)) {
      setUrlInput('');
      if (isHostedUpload(trimmed)) {
        setActiveTab('upload');
      }
    }
    setImageLoadError(false);
  }, [value]);

  const trimmedUrlInput = urlInput.trim();
  const hasInvalidUrlInput = activeTab === 'url' && Boolean(trimmedUrlInput) && !isValidHttpUrl(trimmedUrlInput);

  useEffect(() => {
    if (onErrorStateChange) {
      onErrorStateChange({
        uploading,
        hasInvalidUrl: hasInvalidUrlInput,
      });
    }
  }, [uploading, hasInvalidUrlInput, onErrorStateChange]);

  const trimmedValue = (value || '').trim();
  const isDefaultFallback = !trimmedValue || trimmedValue === DEFAULT_RECIPE_IMAGE;
  const isUploadedImage = isHostedUpload(trimmedValue);
  const previewSrc = imageLoadError ? DEFAULT_RECIPE_IMAGE : resolveRecipeImage(trimmedValue);

  const uploadViaLegacyFallback = async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    const res = await api.post('/recipes/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total) {
          setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        }
      },
    });

    const uploadedUrl = res.data?.imageUrl;
    if (!uploadedUrl) {
      throw new Error('Server did not return an image path.');
    }
    return {
      url: uploadedUrl,
      message: res.data?.message || 'Recipe image uploaded successfully!',
    };
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    // Reset input value so the same file can be re-selected after removal
    event.target.value = '';
    if (!file) return;

    const mimeValid = ACCEPTED_RECIPE_IMAGE_TYPES.includes(file.type?.toLowerCase());
    const extValid = ACCEPTED_RECIPE_IMAGE_EXTENSIONS.test(file.name || '');

    if (!mimeValid || !extValid) {
      showToast('Please upload a valid JPG, JPEG, PNG, or WebP image.', 'error');
      return;
    }

    if (file.size > MAX_RECIPE_IMAGE_BYTES) {
      showToast('Image file is too large. Maximum allowed size is 5MB.', 'error');
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);

      let uploadedUrl = '';
      let successMessage = 'Recipe image uploaded successfully!';

      try {
        const sigRes = await api.get('/recipes/upload-signature');
        const { cloudName, apiKey, timestamp, folder, allowedFormats, signature } = sigRes.data || {};

        const cloudFormData = new FormData();
        cloudFormData.append('file', file);
        cloudFormData.append('api_key', apiKey);
        cloudFormData.append('timestamp', String(timestamp));
        cloudFormData.append('folder', folder);
        cloudFormData.append('allowed_formats', allowedFormats);
        cloudFormData.append('signature', signature);

        // Use plain axios (never our api instance) so JWT Authorization header is not sent to Cloudinary
        const cloudRes = await axios.post(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
          cloudFormData,
          {
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total) {
                setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
              }
            },
          }
        );

        uploadedUrl = cloudRes.data?.secure_url;
        if (!uploadedUrl) {
          throw new Error('Cloudinary did not return an image URL.');
        }
      } catch (sigOrUploadErr) {
        if (
          sigOrUploadErr.response?.status === 503 &&
          sigOrUploadErr.response?.data?.code === 'CLOUDINARY_NOT_CONFIGURED'
        ) {
          const fallbackResult = await uploadViaLegacyFallback(file);
          uploadedUrl = fallbackResult.url;
          successMessage = fallbackResult.message;
        } else {
          throw sigOrUploadErr;
        }
      }

      setUrlInput('');
      setActiveTab('upload');
      setImageLoadError(false);
      onChange(uploadedUrl);
      showToast(successMessage, 'success');
    } catch (err) {
      console.error('Recipe image upload failed:', err);
      const errMsg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        'Failed to upload image. Please try again.';
      showToast(errMsg, 'error');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleUrlChange = (e) => {
    const nextUrl = e.target.value;
    setUrlInput(nextUrl);
    setImageLoadError(false);

    const nextTrimmed = nextUrl.trim();
    if (!nextTrimmed) {
      // Only clear value if the current value wasn't a hosted upload
      if (!isUploadedImage) {
        onChange('');
      }
      return;
    }

    if (isValidHttpUrl(nextTrimmed)) {
      onChange(nextTrimmed);
    }
  };

  const handleRemoveImage = () => {
    setUrlInput('');
    setImageLoadError(false);
    onChange('');
  };

  return (
    <div className="space-y-3 w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          Recipe Image (Optional)
        </label>

        {/* Method selector */}
        <div
          role="tablist"
          aria-label="Recipe image source"
          className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 border border-slate-200 self-start sm:self-auto max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'upload'}
            onClick={() => setActiveTab('upload')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'upload'
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Image</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'url'}
            onClick={() => setActiveTab('url')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'url'
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Paste Image URL</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-4">
        {activeTab === 'upload' ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-navy-900">
                Upload a photo from your device
              </p>
              <p className="text-[11px] text-slate-500">
                Supports JPG, JPEG, PNG, or WebP up to 5MB.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Upload recipe image file"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-60 cursor-pointer w-full sm:w-auto"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{uploadProgress > 0 ? `Uploading ${uploadProgress}%...` : 'Uploading...'}</span>
                  </>
                ) : isUploadedImage ? (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>Replace Image</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Upload Image</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="recipe-image-url-input"
              className="block text-xs font-semibold text-navy-900"
            >
              Image URL
            </label>
            <div className="relative flex items-center">
              <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                id="recipe-image-url-input"
                type="url"
                value={urlInput}
                onChange={handleUrlChange}
                placeholder="https://images.unsplash.com/photo-..."
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border text-sm focus:outline-none transition ${
                  hasInvalidUrlInput
                    ? 'border-red-400 focus:border-red-500 ring-2 ring-red-500/10'
                    : 'border-slate-200 focus:border-culinary-500'
                }`}
              />
            </div>
            {hasInvalidUrlInput ? (
              <p className="text-[11px] text-red-600 font-medium flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Please enter a valid URL starting with http:// or https://</span>
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">
                Paste a direct image link, or leave blank to use the default Culinary Compass image.
              </p>
            )}
          </div>
        )}

        {/* Live Image Preview */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-3 border-t border-slate-200/80">
          <div className="relative w-full sm:w-44 aspect-[16/10] rounded-xl overflow-hidden bg-slate-200 border border-slate-200 shrink-0">
            <img
              src={previewSrc}
              alt="Recipe preview"
              className="w-full h-full object-cover"
              onError={(e) => {
                if (!isDefaultFallback) {
                  setImageLoadError(true);
                }
                handleRecipeImageError(e);
              }}
            />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            {isDefaultFallback ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                <ImageIcon className="w-3.5 h-3.5 text-culinary-600" />
                <span>Default fallback image will be used</span>
              </div>
            ) : imageLoadError ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Image URL could not be loaded — showing fallback preview</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{isUploadedImage ? 'Uploaded recipe image active' : 'Image URL active'}</span>
              </div>
            )}

            <p className={`text-xs text-slate-500 w-full ${isDefaultFallback ? 'break-words' : 'break-all'}`}>
              {isDefaultFallback
                ? 'Upload an image or paste an Image URL above to customize your recipe cover.'
                : trimmedValue}
            </p>

            {!isDefaultFallback && (
              <button
                type="button"
                onClick={handleRemoveImage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Image</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeImageInput;
