// backend/test-groq.js
import dotenv from 'dotenv';
import { testGeminiConnection } from './services/groqService.js';

dotenv.config();

async function test() {
  console.log('🧪 Testing Groq API...\n');

  if (!process.env.GROQ_API_KEY) {
    console.error('❌ GROQ_API_KEY is not set!');
    console.error('💡 Get it from: https://console.groq.com/keys');
    return;
  }

  const keyPreview = process.env.GROQ_API_KEY.substring(0, 10) + '...';
  console.log(`🔑 Using API key: ${keyPreview}\n`);

  const result = await testGeminiConnection();

  if (result.success) {
    console.log('\n✅ Success!');
    console.log(`📝 Response: ${result.response}`);
    console.log(`⏱️  Duration: ${result.duration}`);
    console.log('\n🎉 Groq API is working correctly!');
    console.log('🚀 You\'re now using the FASTEST AI API!');
  } else {
    console.error('\n❌ Error:', result.message);
  }
}

test();