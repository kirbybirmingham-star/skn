
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function inspect() {
    console.log('--- Inspecting Payments Table Schema ---');
    const { data, error } = await supabase
        .from('payments')
        .select('*')
        .limit(1);

    if (error) {
        console.log('Error:', error.message);
    } else if (data && data.length > 0) {
        console.log('Columns:', Object.keys(data[0]).sort().join(', '));
    } else {
        console.log('Table exists but is empty (cannot infer columns).');
    }

    // Also check refunds/cart_sessions specifically for "relation does not exist" error
    const tables = ['refunds', 'cart_sessions', 'payouts', 'webhook_events'];
    for (const t of tables) {
        const { error: err } = await supabase.from(t).select('count', { count: 'exact', head: true });
        if (err && err.code === '42P01') {
            console.log(`Table '${t}' DOES NOT EXIST.`);
        } else if (err) {
            console.log(`Table '${t}' error: ${err.message}`);
        } else {
            console.log(`Table '${t}' EXISTS.`);
        }
    }
}

inspect();
