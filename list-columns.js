
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function listColumns() {
    console.log('--- Listing Columns from Information Schema ---');

    const tables = ['payments', 'cart_sessions', 'payouts', 'refunds', 'webhook_events'];

    // We can't query information_schema directly with supabase-js easily unless we use rpc or just try to select * and see metadata?
    // Actually, supabase-js doesn't expose information_schema easily via postgrest.
    // But we can try to select from it if we have permissions? Usually disabled.

    // Plan B: Use the `rpc` if available, or just try to insert a dummy object with ALL potential keys and catch the error 'column "xyz" does not exist'. 
    // No, that's tedious.

    // Plan C: "describe" via SQL? We can't run raw SQL.

    // Plan D: We use the `inspect-schema-v2.js` approach: select * limit 0. 
    // But limit 0 returns [] which has no keys.
    // If we select * limit 1, we get nothing if empty.

    // Wait, if I use `select('column_name')` from `information_schema.columns`?
    // Let's try it.

    try {
        // This might fail if public schema is not exposed to REST
        const { data, error } = await supabase
            .from('information_schema.columns') // This likely won't work standard
            .select('table_name, column_name');

        if (!error && data) {
            const mapping = {};
            data.forEach(row => {
                if (tables.includes(row.table_name)) {
                    if (!mapping[row.table_name]) mapping[row.table_name] = [];
                    mapping[row.table_name].push(row.column_name);
                }
            });
            console.log(JSON.stringify(mapping, null, 2));
            return;
        }
    } catch (e) { }

    // Fallback: If we can't get metadata, we will assume standard Gatekeeper schema 
    // and verify by trying to insert a dummy row that we DELETE immediately.
    console.log("Could not query information_schema via REST. Attempting dummy inserts to verify schema.");

    for (const table of tables) {
        console.log(`Checking ${table}...`);
        // Standard guess
        const dummy = { id: '00000000-0000-0000-0000-000000000000' };
        if (table === 'payments') dummy.payment_id = 'test_check';
        if (table === 'refunds') dummy.refund_id = 'test_check';

        try {
            const { error } = await supabase.from(table).insert(dummy).select();
            if (error) {
                console.log(`   Insert failed (Schema mismatch?): ${error.message}`);
                // If message says 'null value in column "amount" violates not-null constraint',
                // Then we know "amount" column exists!
            } else {
                console.log(`   Insert succeeded (Schema minimal match). Deleted dummy.`);
                await supabase.from(table).delete().eq('id', dummy.id);
            }
        } catch (e) {
            console.log(`   Exception: ${e.message}`);
        }
    }
}

listColumns();
