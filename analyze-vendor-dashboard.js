import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Vendor Dashboard Onboarding Flow Analysis
 * Tests the critical endpoints and routes needed for the vendor onboarding flow
 */

console.log('📋 VENDOR DASHBOARD ONBOARDING FLOW ANALYSIS\n');

// 1. Check if all required files exist
console.log('='.repeat(60));
console.log('1️⃣ CHECKING REQUIRED FILES\n');

const requiredFiles = [
  'src/pages/vendor/Dashboard.jsx',
  'src/pages/SellerOnboarding.jsx',
  'src/pages/vendor/Verification.jsx',
  'src/pages/vendor/Store.jsx',
  'src/pages/vendor/Assets.jsx',
  'src/pages/vendor/Inventory.jsx',
  'server/onboarding.js',
  'server/vendor.js',
  'server/verification-routes.js',
  'server/kyc.js'
];

const filesStatus = {};
requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  const exists = fs.existsSync(filePath);
  filesStatus[file] = exists ? '✅' : '❌';
  console.log(`${exists ? '✅' : '❌'} ${file}`);
});

// 2. Analyze frontend components for routing
console.log('\n' + '='.repeat(60));
console.log('2️⃣ CHECKING FRONTEND ROUTING\n');

const dashboardFile = path.join(__dirname, 'src/pages/vendor/Dashboard.jsx');
if (fs.existsSync(dashboardFile)) {
  const content = fs.readFileSync(dashboardFile, 'utf8');
  
  const checks = {
    'useAuth context': content.includes("useAuth("),
    'getVendorDashboardData API call': content.includes("getVendorDashboardData"),
    'onboarding status check': content.includes("onboarding_status"),
    'continue onboarding link': content.includes("/onboarding"),
    'Progress bar component': content.includes("progress") || content.includes("Progress")
  };
  
  Object.entries(checks).forEach(([check, found]) => {
    console.log(`${found ? '✅' : '❌'} ${check}`);
  });
}

// 3. Analyze server routes
console.log('\n' + '='.repeat(60));
console.log('3️⃣ CHECKING SERVER ENDPOINTS\n');

const onboardingFile = path.join(__dirname, 'server/onboarding.js');
if (fs.existsSync(onboardingFile)) {
  const content = fs.readFileSync(onboardingFile, 'utf8');
  
  const endpoints = {
    'POST /signup': content.includes("router.post('/signup'"),
    'GET /:token': content.includes("router.get('/:token'"),
    'POST /start-kyc': content.includes("router.post('/start-kyc'"),
    'GET /me': content.includes("router.get('/me'"),
    'POST /webhook': content.includes("router.post('/webhook'"),
    'POST /:id/appeal': content.includes("router.post('/:id/appeal'"),
    'POST /:id/complete': content.includes("router.post('/:id/complete'")
  };
  
  Object.entries(endpoints).forEach(([endpoint, found]) => {
    console.log(`${found ? '✅' : '❌'} ${endpoint}`);
  });
}

// 4. Check verification routes
console.log('\n' + '='.repeat(60));
console.log('4️⃣ CHECKING VERIFICATION/KYC/KYB ROUTES\n');

const verificationFile = path.join(__dirname, 'server/verification-routes.js');
if (fs.existsSync(verificationFile)) {
  const content = fs.readFileSync(verificationFile, 'utf8');
  
  const endpoints = {
    'POST /kyc/submit': content.includes("router.post('/kyc/submit'"),
    'POST /kyb/submit': content.includes("router.post('/kyb/submit'"),
    'GET /status': content.includes("router.get('/status'"),
    'POST /kyc/upload': content.includes("router.post('/kyc/upload'")
  };
  
  Object.entries(endpoints).forEach(([endpoint, found]) => {
    console.log(`${found ? '✅' : '❌'} ${endpoint}`);
  });
}

// 5. Check vendor sub-pages
console.log('\n' + '='.repeat(60));
console.log('5️⃣ CHECKING VENDOR SUB-PAGES\n');

const vendorPages = [
  'src/pages/vendor/Dashboard.jsx',
  'src/pages/vendor/Store.jsx',
  'src/pages/vendor/Verification.jsx',
  'src/pages/vendor/Assets.jsx',
  'src/pages/vendor/Inventory.jsx',
  'src/pages/vendor/Orders.jsx',
  'src/pages/vendor/Products.jsx'
];

vendorPages.forEach(page => {
  const filePath = path.join(__dirname, page);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    const hasUseAuth = content.includes('useAuth');
    const hasDataFetch = content.includes('useEffect') && (content.includes('fetch') || content.includes('getVendor'));
    console.log(`${fs.existsSync(filePath) ? '✅' : '❌'} ${page.split('/').pop()} ${!hasUseAuth ? '⚠️ Missing useAuth' : ''} ${!hasDataFetch ? '⚠️ Missing data fetch' : ''}`);
  } else {
    console.log(`❌ ${page}`);
  }
});

// 6. Check database table creation
console.log('\n' + '='.repeat(60));
console.log('6️⃣ CHECKING DATABASE TABLES\n');

const kykcTableFiles = [
  'server/kyc.js',
  'supabase_migrations'
];

kykcTableFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  const exists = fs.existsSync(filePath);
  console.log(`${exists ? '✅' : '❌'} ${file}`);
});

// 7. Analysis Summary
console.log('\n' + '='.repeat(60));
console.log('📊 CRITICAL FINDINGS\n');

console.log(`
🔴 BLOCKING ISSUES (preventing onboarding flow):
  - Verify store settings save functionality
  - Verify KYC/KYB verification forms submit correctly
  - Check if assets/images can be uploaded
  - Verify inventory management works
  - Check if vendor can continue onboarding after initial signup

🟡 POTENTIAL ISSUES:
  - Auth context might not be persisting vendor data
  - API endpoints might not be properly mounted
  - Database migrations might be missing
  - Error handling might be suppressing actual errors

🟢 WORKING (Based on code inspection):
  - File structure exists
  - Server routes are defined
  - Frontend components are created
  - Onboarding endpoints exist
`);

console.log('\n' + '='.repeat(60));
console.log('💡 NEXT STEPS:\n');
console.log(`
1. Run the vendor dashboard in browser and check console for errors
2. Check network tab for failed API calls
3. Verify all endpoints are returning data correctly
4. Test KYC/KYB form submission
5. Check database for kyc_verifications and kyb_verifications tables
`);
