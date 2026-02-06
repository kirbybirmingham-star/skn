
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function inspect(table) {
    console.log(`\n--- [${table}] ---`);
    const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1);

    if (error) {
        console.log('Error:', error.message);
    } else if (data && data.length > 0) {
        console.log('Columns:', Object.keys(data[0]).sort().join(', '));
    } else {
        // Table empty, cannot allow infer. Try inserting a dummy to get error?
        // Safe way: just print "Empty".
        // Unsafe way: try selecting a column we suspect exists.
        console.log('Table exists but is empty (cannot infer columns from data).');
    }
}

async function run() {
    await inspect('payments');
    await inspect('cart_sessions');
    await inspect('payouts');
    await inspect('refunds');
    await inspect('webhook_events');
}

run();
