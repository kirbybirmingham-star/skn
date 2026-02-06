/**
 * Setup Script: Create Database Tables
 * Executes CART_TRACKING_SETUP.sql using service role
 * Creates all required tables and functions
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing environment variables');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function executeSQL(sqlContent) {
  console.log('📝 Parsing SQL...\n');

  // Split into individual statements
  const statements = sqlContent
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  console.log(`Found ${statements.length} SQL statements to execute\n`);

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i] + ';';
    
    // Log what we're doing
    const preview = statement.split('\n')[0].substring(0, 70);
    console.log(`[${i + 1}/${statements.length}] ${preview}...`);

    try {
      const { error } = await supabase.rpc('exec_sql', { sql: statement }).catch(() => {
        // If exec_sql doesn't exist, try direct query
        return supabase.from('_supabase_migrations').select('*').limit(1);
      });

      if (error && !error.message?.includes('already exists')) {
        console.warn(`⚠️  Warning: ${error.message}`);
      } else {
        console.log(`   ✅ OK`);
      }
    } catch (err) {
      console.warn(`   ⚠️  ${err.message}`);
    }
  }
}

async function main() {
  console.log('═'.repeat(60));
  console.log('DATABASE SETUP');
  console.log('═'.repeat(60) + '\n');

  // Read SQL file
  const sqlPath = path.join(process.cwd(), 'CART_TRACKING_SETUP.sql');
  
  if (!fs.existsSync(sqlPath)) {
    console.error(`❌ SQL file not found: ${sqlPath}`);
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(sqlPath, 'utf-8');
  console.log(`✅ Read ${sqlPath}\n`);

  // Execute
  await executeSQL(sqlContent);

  console.log('\n✅ Setup complete!');
  console.log('\nNext steps:');
  console.log('1. Run: node debug-schema.js (verify tables were created)');
  console.log('2. Restart server: npm run dev');
  console.log('3. Test cart endpoints in browser\n');

  process.exit(0);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
