// backend/services/groqService.js
import dotenv from 'dotenv';
dotenv.config();

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-oss-20b';

/**
 * إرسال طلب إلى Groq API مع debugging كامل
 */
async function callGroqAPI(prompt, model = DEFAULT_MODEL) {
  const GROQ_API_KEY = process.env.GROQ_API_KEY;
  
  console.log("\n🤖 === Groq API Request ===");
  console.log("🔑 API Key:", GROQ_API_KEY ? GROQ_API_KEY.substring(0, 10) + '...' : 'NOT SET');
  console.log("📝 Prompt length:", prompt.length, "chars");
  
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not set in environment variables');
  }

  const requestBody = {
    model: model,
    messages: [
      {
        role: 'system',
        content: 'You are an expert e-commerce copywriter and SEO specialist. Always provide complete, helpful responses.'
      },
      {
        role: 'user',
        content: prompt
      }
    ],
    temperature: 0.7,
    max_tokens: 2048,  // ✅ زيادة الحد الأقصى
    top_p: 0.95,
    stream: false
  };

  try {
    const startTime = Date.now();
    
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    const duration = Date.now() - startTime;
    console.log(`⏱️  Response time: ${duration}ms`);
    console.log(`📡 HTTP Status: ${response.status}`);

    // قراءة الـ response كاملاً
    const rawData = await response.json();
    
    // ✅ Debug: طباعة كامل الـ response
    console.log("📦 Full Response:", JSON.stringify(rawData, null, 2).substring(0, 500));

    if (!response.ok) {
      const errorMessage = rawData?.error?.message || `HTTP ${response.status}`;
      console.error("❌ API Error:", errorMessage);
      throw new Error(`Groq API error: ${errorMessage}`);
    }

    // ✅ التحقق من وجود choices
    if (!rawData.choices || rawData.choices.length === 0) {
      console.error("❌ No choices in response");
      console.error("Full response:", JSON.stringify(rawData));
      throw new Error('No choices in Groq response');
    }

    const choice = rawData.choices[0];
    const finishReason = choice.finish_reason;
    
    console.log(`🏁 Finish reason: ${finishReason}`);

    // ✅ التحقق من finish_reason
    if (finishReason === 'length') {
      console.warn("⚠️ Response was cut off due to max_tokens limit");
    } else if (finishReason === 'content_filter') {
      console.warn("⚠️ Response was filtered by content safety");
    }

    // ✅ استخراج المحتوى مع fallback
    let text = choice.message?.content;
    
    // إذا كان المحتوى فارغاً، جرب refusal
    if (!text && choice.message?.refusal) {
      console.warn("⚠️ Content is empty, got refusal:", choice.message.refusal);
      throw new Error(`Content was refused: ${choice.message.refusal}`);
    }

    // إذا كان المحتوى لا يزال فارغاً
    if (!text || text.trim() === '') {
      console.error("❌ Empty content in response");
      console.error("Choice object:", JSON.stringify(choice, null, 2));
      throw new Error('Empty content in Groq response');
    }

    console.log(`✅ Content extracted: ${text.length} chars`);
    console.log("=== End Groq API Request ===\n");

    return text;
  } catch (error) {
    console.error('❌ Groq API Error:', error.message);
    throw error;
  }
}

/**
 * تنظيف النص من markdown code blocks
 */
function cleanMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/^```html\n?/i, '')
    .replace(/^```\n?/i, '')
    .replace(/\n?```$/i, '')
    .trim();
}

/**
 * توليد وصف منتج احترافي
 */
export async function generateDescription({ title, type, category, features, language = 'en' }) {
  const langName = language === 'ar' ? 'Arabic' : 'English';
  
  const prompt = `You are an expert e-commerce copywriter specializing in ${langName} product descriptions for Shopify stores.

Product Details:
- Title: ${title}
- Type: ${type || 'Not specified'}
- Category: ${category || 'General'}
- Key Features: ${features || 'Suggest relevant features'}

Create a compelling product description in ${langName} that:
1. Starts with an engaging hook (1-2 sentences)
2. Highlights key benefits (not just features)
3. Uses persuasive language
4. Is 100-150 words (keep it concise)
5. Includes a call-to-action at the end
6. Is SEO-friendly with natural keywords`;

  try {
    const description = await callGroqAPI(prompt);
    return cleanMarkdown(description);
  } catch (error) {
    console.error('Description generation error:', error);
    throw new Error(`AI generation failed: ${error.message}`);
  }
}

/**
 * توليد SEO Title
 */
export async function generateSEOTitle({ title, description }) {
  const prompt = `Generate an SEO-optimized title (max 60 characters) for this product:
Title: ${title}
Description: ${description || 'N/A'}

Return ONLY the title text, nothing else. No quotes, no explanations.`;

  try {
    const seoTitle = await callGroqAPI(prompt);
    return seoTitle.trim().replace(/^["']|["']$/g, '');
  } catch (error) {
    console.error('SEO Title generation error:', error);
    throw error;
  }
}

/**
 * توليد Tags
 */
export async function generateTags({ title, type, category }) {
  const prompt = `Generate 8-12 relevant product tags for Shopify (comma-separated, lowercase, no spaces within tags):
Product: ${title}
Type: ${type || 'general'}
Category: ${category || 'general'}

Return ONLY comma-separated tags, nothing else. Example: tag1,tag2,tag3`;

  try {
    const tags = await callGroqAPI(prompt);
    return tags.trim().replace(/^["']|["']$/g, '');
  } catch (error) {
    console.error('Tags generation error:', error);
    throw error;
  }
}

/**
 * معالجة جماعية
 */
export async function batchGenerateDescriptions(products, onProgress) {
  const results = [];
  
  for (let i = 0; i < products.length; i++) {
    try {
      const description = await generateDescription(products[i]);
      results.push({
        id: products[i].id,
        description,
        success: true
      });
      
      onProgress?.({
        index: i,
        completed: i + 1,
        total: products.length,
        success: true
      });
      
      if (i < products.length - 1) {
        await new Promise(r => setTimeout(r, 1000));
      }
    } catch (error) {
      results.push({
        id: products[i].id,
        error: error.message,
        success: false
      });
      
      onProgress?.({
        index: i,
        completed: i + 1,
        total: products.length,
        success: false,
        error: error.message
      });
    }
  }
  
  return results;
}

/**
 * اختبار الاتصال
 */
export async function testGeminiConnection() {
  try {
    console.log("🧪 Testing Groq API connection...");
    const startTime = Date.now();
    const response = await callGroqAPI('Say "Hello" in one word. Reply with just the word, nothing else.');
    const duration = Date.now() - startTime;
    
    return {
      success: true,
      message: `Groq API is working correctly!`,
      response: response.trim(),
      duration: `${duration}ms`
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
}