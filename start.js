import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('\n🚀 Starting CSV Dashboard...\n');

let backendProcess = null;
let frontendProcess = null;

// تشغيل Backend باستخدام node مباشرة (بدون npm)
backendProcess = spawn('node', ['--watch', 'server.js'], {
  cwd: join(__dirname, 'backend'),
  stdio: 'inherit',
  shell: false
});

// تشغيل Frontend باستخدام npx vite مباشرة (بدون npm)
frontendProcess = spawn('npx', ['vite', '--host'], {
  cwd: join(__dirname, 'frontend'),
  stdio: 'inherit',
  shell: true // مطلوب لـ npx على Windows
});

backendProcess.on('error', (err) => {
  console.error('❌ Backend error:', err.message);
});

frontendProcess.on('error', (err) => {
  console.error('❌ Frontend error:', err.message);
});

backendProcess.on('exit', (code) => {
  console.log(`\n⚠️ Backend exited with code ${code}`);
});

frontendProcess.on('exit', (code) => {
  console.log(`\n⚠️ Frontend exited with code ${code}`);
});

// إيقاف نظيف عند Ctrl+C
const shutdown = () => {
  console.log('\n🛑 Shutting down...');
  if (backendProcess) backendProcess.kill('SIGTERM');
  if (frontendProcess) frontendProcess.kill('SIGTERM');
  setTimeout(() => process.exit(0), 500);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

setTimeout(() => {
  console.log('\n✅ Dashboard is running!');
  console.log('📊 Frontend: http://localhost:5173');
  console.log('🔌 Backend:  http://localhost:5000\n');
}, 2000);