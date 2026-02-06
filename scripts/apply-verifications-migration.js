import { createClient } from '@supabase/supabase-js';
import { promises as fs } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Error: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env');
    process.exit(1);
}

// Create Supabase client with service role (bypasses RLS)
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyMigration() {
    console.log('--- Applying Verifications Table Migration ---');

    try {
        // Read migration file
        const filePath = join(__dirname, '..', 'supabase_migrations', 'add_verifications_table.sql');
        const sql = await fs.readFile(filePath, 'utf8');

        // Parse and execute each SQL statement
        const statements = sql
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        for (let i = 0; i < statements.length; i++) {
            const statement = statements[i];
            console.log(`[${i + 1}/${statements.length}] Executing statement...`);

            const { error } = await supabase.rpc('exec_sql', {
                sql: statement + ';'
            });

            if (error) {
                // Log full error but don't stop if it's "already exists"
                if (error.message?.includes('already exists')) {
                    console.log('    ⚠️  Table/Policy already exists. Skipping.');
                } else if (error.code === 'PGRST202') {
                    console.error('    ❌ Error: Supabase RPC "exec_sql" not found. Please apply manually.');
                    break;
                } else {
                    console.error(`    ❌ Error: ${error.message}`);
                    throw error;
                }
            } else {
                console.log('    ✅ Success');
            }
        }

        console.log('--- Migration Application Complete ---');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

applyMigration();
