import cloudinary, { configureCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { AppError } from '../utils/AppError.js';

export async function uploadImageBuffer(buffer, mimetype = 'image/jpeg') {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Image upload service (Cloudinary) is not configured on the server. Set CLOUDINARY_* environment variables.',
      503
    );
  }

  configureCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'civicfix/complaints',
        resource_type: 'image',
        transformation: [
          { width: 1600, height: 1200, crop: 'limit' },
          { quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error || !result) {
          return reject(new AppError('Failed to upload image to cloud storage.', 502));
        }
        return resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

export async function deleteImageByPublicId(publicId) {
  if (!publicId || !isCloudinaryConfigured()) {
    return;
  }

  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch {
    // Do not block primary complaint flow if cloud cleanup fails
  }
}
