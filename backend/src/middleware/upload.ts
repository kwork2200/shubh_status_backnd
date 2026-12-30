import multer from 'multer';
import { ApiError } from '../utils/errors';

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
    else cb(new ApiError(400, 'INVALID_IMAGE_TYPE', 'Only JPG, PNG and WEBP images are allowed'));
  },
});

export const uploadGreeting = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
}).single('image');

export const uploadSingle = (field: string) => memoryUpload.single(field);
export const uploadMany = (field: string, max = 20) => memoryUpload.array(field, max);
