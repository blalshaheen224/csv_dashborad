// backend/routes/ai.js
import express from 'express';
import { 
  generateDescription, 
  generateSEOTitle, 
  generateTags,
  testGeminiConnection
} from '../services/groqService.js';

const router = express.Router();

// اختبار الاتصال
router.get('/test', async (req, res, next) => {
  try {
    const result = await testGeminiConnection();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// توليد وصف لمنتج واحد
router.post('/generate-description', async (req, res, next) => {
  try {
    const { title, type, category, features, language = 'en' } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Product title is required' });
    }

    const description = await generateDescription({
      title, type, category, features, language
    });

    res.json({ 
      success: true, 
      description,
      tokens: description.length
    });
  } catch (error) {
    next(error);
  }
});

// توليد أوصاف لعدة منتجات (Batch) - Server-Sent Events
router.post('/batch-generate', async (req, res, next) => {
  try {
    const { products, language = 'en' } = req.body;

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: 'Products array is required' });
    }

    if (products.length > 10) {
      return res.status(400).json({ 
        error: 'Maximum 10 products per batch (due to rate limits)' 
      });
    }

    // استخدام SSE لإرسال التقدم
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    for (let i = 0; i < products.length; i++) {
      try {
        const description = await generateDescription({
          ...products[i],
          language
        });

        res.write(`data: ${JSON.stringify({
          type: 'progress',
          index: i,
          id: products[i].id,
          description,
          completed: i + 1,
          total: products.length,
          success: true
        })}\n\n`);

        // تأخير لتجنب Rate Limit (15 RPM = 4 ثواني)
        if (i < products.length - 1) {
          await new Promise(r => setTimeout(r, 4100));
        }
      } catch (error) {
        res.write(`data: ${JSON.stringify({
          type: 'error',
          index: i,
          id: products[i].id,
          error: error.message,
          completed: i + 1,
          total: products.length,
          success: false
        })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
    res.end();
  } catch (error) {
    next(error);
  }
});

// توليد SEO Title
router.post('/generate-seo', async (req, res, next) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Product title is required' });
    }

    const seoTitle = await generateSEOTitle({ title, description });

    res.json({ success: true, seoTitle });
  } catch (error) {
    next(error);
  }
});

// توليد Tags
router.post('/generate-tags', async (req, res, next) => {
  try {
    const { title, type, category } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Product title is required' });
    }

    const tags = await generateTags({ title, type, category });

    res.json({ success: true, tags });
  } catch (error) {
    next(error);
  }
});

export default router;