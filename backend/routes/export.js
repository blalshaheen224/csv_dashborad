import express from 'express';
import { createObjectCsvWriter } from 'csv-writer';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { getShopifyHeaders, transformToShopify } from '../services/shopifyTemplate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// تصدير CSV
router.post('/csv', async (req, res, next) => {
  try {
    const { products, platform = 'shopify', options = {} } = req.body;

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: 'Products array is required' });
    }

    const filename = `products_${platform}_${Date.now()}.csv`;
    const exportsDir = join(__dirname, '../exports');
    
    // تأكد من وجود مجلد exports
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }
    
    const filepath = join(exportsDir, filename);

    let headers, transformedProducts;

    switch (platform.toLowerCase()) {
      case 'shopify':
      default:
        headers = getShopifyHeaders();
        transformedProducts = products.map(p => transformToShopify(p));
        break;
    }

    const csvWriter = createObjectCsvWriter({
      path: filepath,
      header: headers,
      alwaysQuote: true
    });

    await csvWriter.writeRecords(transformedProducts);

    // إرسال الملف
    res.download(filepath, filename, (err) => {
      if (err) {
        console.error('Download error:', err);
      }
      // حذف الملف بعد الإرسال
      setTimeout(() => {
        try {
          fs.unlinkSync(filepath);
        } catch (e) {
          console.error('Error deleting file:', e);
        }
      }, 1000);
    });
  } catch (error) {
    next(error);
  }
});

// معاينة CSV (بدون تحميل)
router.post('/preview', async (req, res, next) => {
  try {
    const { products, platform = 'shopify' } = req.body;

    if (!products || !Array.isArray(products)) {
      return res.status(400).json({ error: 'Products array is required' });
    }

    let headers, transformedProducts;

    switch (platform.toLowerCase()) {
      case 'shopify':
      default:
        headers = getShopifyHeaders();
        transformedProducts = products.map(p => transformToShopify(p));
        break;
    }

    res.json({
      success: true,
      headers: headers.map(h => h.title),
      data: transformedProducts,
      total: transformedProducts.length
    });
  } catch (error) {
    next(error);
  }
});

export default router;