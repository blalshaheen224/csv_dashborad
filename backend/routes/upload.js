import express from 'express';
import multer from 'multer';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { uploadToCloudinary, processImage } from '../services/cloudinaryService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// إعداد Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = join(__dirname, '../uploads');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, WebP, GIF allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024 // 20 MB (Shopify limit)
  }
});

// رفع صورة واحدة
router.post('/single', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const result = await uploadToCloudinary(req.file.path, {
      folder: 'csv-dashboard/products',
      width: 2000,
      height: 2000,
      quality: 'auto',
      format: 'auto'
    });

    res.json({
      success: true,
      url: result.secure_url,
      public_id: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes
    });
  } catch (error) {
    next(error);
  }
});

// رفع عدة صور
router.post('/multiple', upload.array('images', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const results = await Promise.all(
      req.files.map(file => uploadToCloudinary(file.path, {
        folder: 'csv-dashboard/products',
        width: 2000,
        height: 2000,
        quality: 'auto',
        format: 'auto'
      }))
    );

    res.json({
      success: true,
      images: results.map(r => ({
        url: r.secure_url,
        public_id: r.public_id,
        width: r.width,
        height: r.height
      }))
    });
  } catch (error) {
    next(error);
  }
});

// معالجة صورة (تغيير حجم، ضغط)
router.post('/process', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { width = 1200, height = 1200, quality = 80 } = req.body;

    const processedPath = await processImage(req.file.path, {
      width: parseInt(width),
      height: parseInt(height),
      quality: parseInt(quality)
    });

    const result = await uploadToCloudinary(processedPath, {
      folder: 'csv-dashboard/products'
    });

    res.json({
      success: true,
      url: result.secure_url,
      public_id: result.public_id
    });
  } catch (error) {
    next(error);
  }
});

export default router;