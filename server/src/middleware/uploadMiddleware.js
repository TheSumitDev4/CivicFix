import multer from 'multer';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  if (!file || !ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
    return cb(
      new AppError('Unsupported file format. Only JPEG, PNG, and WebP images are allowed.', 400)
    );
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
    fields: 15,
    parts: 20,
    fieldSize: 100 * 1024, // 100 KB per text field
  },
  fileFilter,
});

export function hasValidImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }

  // JPEG: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  // WebP: "RIFF" .... "WEBP"
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  return isJpeg || isPng || isWebp;
}

export function uploadComplaintImage(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new AppError('Image exceeds the 5 MB maximum file size limit.', 400));
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
          return next(new AppError('Only a single image file may be uploaded under the "image" field.', 400));
        }
        return next(new AppError('Invalid multipart file upload request.', 400));
      }
      return next(err);
    }

    if (req.file && !hasValidImageSignature(req.file.buffer)) {
      return next(
        new AppError(
          'Invalid image file content. Please upload a genuine JPEG, PNG, or WebP photo.',
          400
        )
      );
    }

    return next();
  });
}
