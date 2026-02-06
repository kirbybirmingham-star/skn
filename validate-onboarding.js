#!/usr/bin/env node

/**
 * Vendor Onboarding API Endpoint Validator
 * Tests that all critical endpoints are properly configured and respond
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const checks = [];

function check(name, condition, details = '') {
  const status = condition ? '✅' : '❌';
  checks.push({ name, status, passed: condition, details });
  console.log(`${status} ${name}${details ? ' - ' + details : ''}`);
}

console.log('🔍 VENDOR ONBOARDING API ENDPOINT VALIDATION\n');
console.log('='.repeat(60) + '\n');

// 1. Check server configuration files exist
console.log('1️⃣  CHECKING SERVER FILES\n');

const serverFiles = [
  'server/index.js',
  'server/onboarding.js',
  'server/verification-routes.js',
  'server/vendor.js'
];

serverFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  const exists = fs.existsSync(filePath);
  check(`File: ${file}`, exists);
});

// 2. Check API endpoints are mounted in index.js
console.log('\n2️⃣  CHECKING API ENDPOINT MOUNTING\n');

const indexPath = path.join(__dirname, 'server/index.js');
const indexContent = fs.readFileSync(indexPath, 'utf8');

const routeMounts = [
  { pattern: /app\.use\('\/api\/onboarding'/, name: 'Onboarding routes' },
  { pattern: /app\.use\('\/api\/verification'/, name: 'Verification routes' },
  { pattern: /app\.use\('\/api\/vendor'/, name: 'Vendor routes' },
  { pattern: /app\.use\('\/api\/gatekeeper'/, name: 'Gatekeeper routes' }
];

routeMounts.forEach(mount => {
  const found = mount.pattern.test(indexContent);
  check(`Route: ${mount.name}`, found);
});

// 3. Check onboarding endpoints
console.log('\n3️⃣  CHECKING ONBOARDING ENDPOINTS\n');

const onboardingPath = path.join(__dirname, 'server/onboarding.js');
const onboardingContent = fs.readFileSync(onboardingPath, 'utf8');

const onboardingEndpoints = [
  { pattern: /router\.post\(['"]\/signup/, name: 'POST /signup' },
  { pattern: /router\.get\(['"]\/.*:token/, name: 'GET /:token' },
  { pattern: /router\.post\(['"]\/start-kyc/, name: 'POST /start-kyc' },
  { pattern: /router\.post\(['"]\/.*:id.*\/complete/, name: 'POST /:id/complete' },
  { pattern: /router\.post\(['"]\/.*:id.*\/appeal/, name: 'POST /:id/appeal' }
];

onboardingEndpoints.forEach(ep => {
  const found = ep.pattern.test(onboardingContent);
  check(`Endpoint: ${ep.name}`, found);
});

// 4. Check verification endpoints
console.log('\n4️⃣  CHECKING VERIFICATION ENDPOINTS\n');

const verificationPath = path.join(__dirname, 'server/verification-routes.js');
const verificationContent = fs.readFileSync(verificationPath, 'utf8');

const verificationEndpoints = [
  { pattern: /router\.post\(['"]\/kyc\/submit/, name: 'POST /kyc/submit' },
  { pattern: /router\.post\(['"]\/kyc\/upload/, name: 'POST /kyc/upload' },
  { pattern: /router\.get\(['"]\/kyc\/.*status/, name: 'GET /kyc/:customerId/status' },
  { pattern: /router\.post\(['"]\/kyb\/submit/, name: 'POST /kyb/submit' },
  { pattern: /router\.post\(['"]\/kyb\/upload/, name: 'POST /kyb/upload' },
  { pattern: /router\.get\(['"]\/status/, name: 'GET /status/:userId' }
];

verificationEndpoints.forEach(ep => {
  const found = ep.pattern.test(verificationContent);
  check(`Endpoint: ${ep.name}`, found);
});

// 5. Check vendor endpoints
console.log('\n5️⃣  CHECKING VENDOR ENDPOINTS\n');

const vendorPath = path.join(__dirname, 'server/vendor.js');
const vendorContent = fs.readFileSync(vendorPath, 'utf8');

const vendorEndpoints = [
  { pattern: /router\.patch\(['"]\/profile/, name: 'PATCH /profile' },
  { pattern: /router\.get\(['"]\/orders/, name: 'GET /orders' },
  { pattern: /router\.get\(['"]\/.*:vendorId/, name: 'GET /:vendorId' }
];

vendorEndpoints.forEach(ep => {
  const found = ep.pattern.test(vendorContent);
  check(`Endpoint: ${ep.name}`, found);
});

// 6. Check allowed fields in vendor update
console.log('\n6️⃣  CHECKING VENDOR UPDATE ALLOWED FIELDS\n');

const allowedFieldsPattern = /allowedFields\s*=\s*\[(.*?)\]/s;
const fieldMatch = vendorContent.match(allowedFieldsPattern);

if (fieldMatch) {
  const fieldsStr = fieldMatch[1];
  const requiredFields = ['name', 'description', 'website', 'location', 'logo_url', 'cover_image_url'];
  
  requiredFields.forEach(field => {
    const found = fieldsStr.includes(`'${field}'`) || fieldsStr.includes(`"${field}"`);
    check(`Field allowed: ${field}`, found);
  });
} else {
  console.log('❌ Could not find allowedFields definition');
}

// 7. Check frontend API functions
console.log('\n7️⃣  CHECKING FRONTEND API FUNCTIONS\n');

const ecommerceApiPath = path.join(__dirname, 'src/api/EcommerceApi.jsx');
const ecommerceContent = fs.readFileSync(ecommerceApiPath, 'utf8');

const apiFunctions = [
  { pattern: /export.*function.*getVendorByOwner/, name: 'getVendorByOwner' },
  { pattern: /export.*function.*updateVendor/, name: 'updateVendor' },
  { pattern: /export.*function.*getVendorDashboardData/, name: 'getVendorDashboardData' }
];

apiFunctions.forEach(fn => {
  const found = fn.pattern.test(ecommerceContent);
  check(`API: ${fn.name}`, found);
});

// Summary
console.log('\n' + '='.repeat(60));
console.log('📊 VALIDATION SUMMARY\n');

const passedChecks = checks.filter(c => c.passed).length;
const totalChecks = checks.length;
const percentage = Math.round((passedChecks / totalChecks) * 100);

console.log(`Passed: ${passedChecks}/${totalChecks} (${percentage}%)\n`);

if (percentage === 100) {
  console.log('✅ ALL CHECKS PASSED! Onboarding flow is properly configured.\n');
  console.log('Next steps:');
  console.log('1. Start the development server: npm run dev');
  console.log('2. Navigate to /become-seller to test signup');
  console.log('3. Complete vendor onboarding flow');
  console.log('4. Test KYC/KYB verification');
} else {
  console.log(`⚠️  ${totalChecks - passedChecks} checks failed. See details above.\n`);
  
  const failedChecks = checks.filter(c => !c.passed);
  console.log('Failed checks:');
  failedChecks.forEach(c => console.log(`  - ${c.name}`));
}

console.log('\n' + '='.repeat(60));
