
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: 'c:/Users/xZeian/Documents/augment-projects/gatekeeper-identity/.env.local' });

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkTables() {
    console.log('--- Checking Payment & Order Tables ---');
    console.log('URL:', process.env.VITE_SUPABASE_URL);

    const tables = [
        'payments',
        'orders',
        'order_items',
        'cart_sessions',
        'payouts',
        'refunds',
        'webhook_events',
        'vendors'
    ];

    for (const table of tables) {
        try {
            // Check existence and count
            const { data, error, count } = await supabase
                .from(table)
                .select('*', { count: 'exact', head: true });

            if (error) {
                console.log(`❌ Table ${table}:`, error.message);
                if (error.code === '42P01') { // undefined_table
                    console.log(`   (Table does not exist)`);
                }
            } else {
                console.log(`✅ Table ${table}: EXISTS (Rows: ${count})`);

                // Get one row to see columns (schema inference)
                const { data: sample, error: sampleError } = await supabase
                    .from(table)
                    .select('*')
                    .limit(1);

                if (sample && sample.length > 0) {
                    console.log(`   Columns: ${Object.keys(sample[0]).join(', ')}`);
                } else if (!sampleError) {
                    console.log(`   (Table is empty, cannot infer columns from data)`);

                    // Try to insert a dummy row to get column error if possible, or just skip
                    // Actually, let's just create a dummy object based on what we expect and see if it fails? 
                    // No, that's risky.
                    // We can try to select specific columns we care about to see if they exist?
                    // Let's just rely on row data for now.
                }
            }
        } catch (e) {
            console.log(`🔥 Table ${table}: CRASHED`, e.message);
        }
    }
}

checkTables();
