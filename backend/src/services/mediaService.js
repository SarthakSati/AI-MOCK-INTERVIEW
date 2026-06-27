const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

// Configure Cloudinary if credentials exist
const isCloudinaryConfigured = process.env.CLOUDINARY_CLOUD_NAME && 
                               process.env.CLOUDINARY_API_KEY && 
                               process.env.CLOUDINARY_API_SECRET;

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  console.log('☁️ Cloudinary Media storage configured.');
} else {
  console.log('📁 Local disk media storage configured (Cloudinary keys missing).');
}

/**
 * Uploads a local file to Cloudinary (if configured) or returns local relative server URL.
 * @param {string} localFilePath - Path to the local file in uploads folder
 * @param {string} resourceType - 'auto', 'video', 'raw', or 'image'
 * @returns {Promise<string>} URL of the uploaded file
 */
exports.uploadFile = async (localFilePath, resourceType = 'auto') => {
  if (!fs.existsSync(localFilePath)) {
    throw new Error('Local file not found for upload');
  }

  // If Cloudinary is configured, upload and delete local file
  if (isCloudinaryConfigured) {
    try {
      const result = await cloudinary.uploader.upload(localFilePath, {
        resource_type: resourceType,
        folder: 'ai_interview_prep'
      });
      // Delete temporary local file
      fs.unlinkSync(localFilePath);
      return result.secure_url;
    } catch (err) {
      console.warn('Cloudinary upload failed, falling back to local file path:', err.message);
    }
  }

  // Fallback: return relative local server path (accessible via static middleware)
  const filename = path.basename(localFilePath);
  return `/uploads/${filename}`;
};
