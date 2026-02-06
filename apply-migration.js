
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const migrationFile = path.resolve(process.cwd(), 'supabase_migrations/20260127_fix_marketplace_schema.sql');
const sql = fs.readFileSync(migrationFile, 'utf8');

async function apply() {
    console.log('Attempting to apply migration via RPC...');

    try {
        const { error } = await supabase.rpc('execute_sql', { sql });

        if (error) {
            console.log('❌ RPC failed:', error.message);
            // Check if it's a "function not found" error
            if (error.code === '42883' || error.message.includes('function execute_sql')) {
                console.log('ℹ️  The `execute_sql` function does not exist on this Supabase project.');
                console.log('⚠️  Please run the migration manually in the Supabase Dashboard SQL Editor.');
            }
            process.exit(1);
        } else {
            console.log('✅ Migration applied successfully via RPC!');
        }
    } catch (e) {
        console.log('🔥 Unexpected error:', e.message);
        process.exit(1);
    }
}

apply();
