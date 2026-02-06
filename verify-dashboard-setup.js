#!/usr/bin/env node

/**
 * Quick verification script to check dashboard prerequisites
 * Run this to confirm the environment is set up correctly for testing
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('\n=== DASHBOARD SETUP VERIFICATION ===\n');

// Check 1: Env file exists
console.log('✓ Check 1: Environment configuration');
const envPath = path.join(__dirname, '.env');
const envExists = fs.existsSync(envPath);
console.log(`  .env file: ${envExists ? '✅ FOUND' : '❌ MISSING'}`);

if (!envExists) {
  console.log('  ⚠️ Create .env file with:');
  console.log('     VITE_SUPABASE_URL=<your-url>');
  console.log('     VITE_SUPABASE_ANON_KEY=<your-key>');
}

// Check 2: Required source files exist
console.log('\n✓ Check 2: Source files');
const files = [
  'src/pages/vendor/Dashboard.jsx',
  'src/api/EcommerceApi.jsx',
  'server/dashboard.js'
];

files.forEach(file => {
  const filePath = path.join(__dirname, file);
  const exists = fs.existsSync(filePath);
  console.log(`  ${file}: ${exists ? '✅' : '❌'}`);
});

// Check 3: API Routes
console.log('\n✓ Check 3: Database requirements');
console.log('  Required tables:');
console.log('    - vendors (with user_id, business_name, onboarding_status)');
console.log('    - order_items (with vendor_id, order_id, total_price)');
console.log('    - orders (with id, status)');
console.log('    - profiles (with id)');

// Check 4: Enhanced logging
console.log('\n✓ Check 4: Enhanced logging');
const dashboardContent = fs.readFileSync(path.join(__dirname, 'src/pages/vendor/Dashboard.jsx'), 'utf-8');
const hasLogging = dashboardContent.includes('[VENDOR_DASHBOARD]');
console.log(`  Dashboard logging: ${hasLogging ? '✅ ENABLED' : '❌ DISABLED'}`);

// Check 5: Running tests
console.log('\n✓ Check 5: Testing checklist');
console.log('  Before testing, ensure:');
console.log('    1. ✅ npm run dev is running');
console.log('    2. ✅ You are logged in as a vendor user');
console.log('    3. ✅ Browser Developer Tools are open (F12)');
console.log('    4. ✅ Console tab is visible');
console.log('    5. ✅ Terminal shows [Dashboard] logs');

console.log('\n=== READY TO DEBUG ===\n');
console.log('Next steps:');
console.log('1. Start server: npm run dev');
console.log('2. Login and navigate to /dashboard/vendor');
console.log('3. Open browser console (F12)');
console.log('4. Look for [VENDOR_DASHBOARD] logs');
console.log('5. Check terminal for [Dashboard] logs');
console.log('6. Share logs from both if not working\n');

process.exit(0);
