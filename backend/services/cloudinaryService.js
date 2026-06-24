// backend/services/cloudinaryService.js
import { v2 as cloudinary } from 'cloudinary';
import sharp from 'sharp';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// إعداد Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

/**
 * رفع صورة إلى Cloudinary مع معالجة Shopify-compatible
 * Shopify specs:
 * - Max: 4480 x 4480 pixels
 * - Max size: 20 MB
 * - Formats: JPEG, PNG, GIF, WebP
 * - Recommended: 2048 x 2048 for products
 */
export async function uploadToCloudinary(filePath, options = {}) {
  const {
    folder = 'csv-dashboard/products',
    width = 2048,
    height = 2048,
    quality = 'auto',
    format = 'auto'
  } = options;

  console.log('\n☁️ === Cloudinary Upload ===');
  console.log('📁 File:', filePath);
  console.log('📏 Dimensions:', width, 'x', height);

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      // ✅ التبسيط - إزالة gravity، استخدام crop: limit فقط
      transformation: [
        { 
          width, 
          height, 
          crop: 'limit', // يحافظ على النسبة الأصلية
          // ❌ gravity: 'auto' - تم إزالته لأنه غير متوافق مع limit
        },
        { quality, fetch_format: format },
        { flags: 'progressive' } // تحميل تدريجي
      ],
      resource_type: 'image',
      use_filename: true,
      unique_filename: true
    });

    console.log('✅ Upload successful!');
    console.log('🔗 URL:', result.secure_url);
    console.log('=== End Cloudinary Upload ===\n');

    return result;
  } catch (error) {
    console.error('❌ Cloudinary upload error:', error.message);
    throw new Error(`Failed to upload image: ${error.message}`);
  }
}

/**
 * معالجة الصورة محلياً قبل الرفع (اختياري)
 */
export async function processImage(inputPath, options = {}) {
  const {
    width = 2048,
    height = 2048,
    quality = 85,
    format = 'webp'
  } = options;

  const outputPath = join(
    __dirname, 
    `../uploads/processed-${Date.now()}.${format}`
  );

  try {
    await sharp(inputPath)
      .resize(width, height, {
        fit: 'inside', // يحافظ على النسبة
        withoutEnlargement: true
      })
      .toFormat(format, { quality })
      .toFile(outputPath);

    return outputPath;
  } catch (error) {
    console.error('Image processing error:', error);
    throw new Error(`Failed to process image: ${error.message}`);
  }
}

/**
 * حذف صورة من Cloudinary
 */
export async function deleteFromCloudinary(publicId) {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    throw new Error(`Failed to delete image: ${error.message}`);
  }
}

/**
 * التحقق من صحة إعدادات Cloudinary
 */
export async function verifyCloudinaryConfig() {
  try {
    const result = await cloudinary.api.ping();
    return result.status === 'ok';
  } catch (error) {
    return false;
  }
}