
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load Marketplace .env
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function inspectTable(tableName) {
    console.log(`\n--- Inspecting [${tableName}] ---`);
    try {
        const { count, error: countError } = await supabase
            .from(tableName)
            .select('*', { count: 'exact', head: true });

        if (countError) {
            console.log(`❌ Error: ${countError.message} (${countError.code})`);
            return;
        }

        console.log(`✅ Row Count: ${count}`);

        if (count > 0) {
            const { data, error } = await supabase
                .from(tableName)
                .select('*')
                .limit(1);

            if (data && data.length > 0) {
                console.log('Sample Row Keys:', Object.keys(data[0]).join(', '));
                console.log('Sample Row Data (Partial):', JSON.stringify(data[0], null, 2));
            }
        } else {
            console.log('⚠️ Table is empty.');
        }

    } catch (err) {
        console.log(`🔥 Exception: ${err.message}`);
    }
}

async function verify() {
    console.log('Connecting to:', process.env.SUPABASE_URL);

    await inspectTable('orders');
    await inspectTable('payments');
    await inspectTable('payouts');
    await inspectTable('refunds');
    await inspectTable('cart_sessions');
    await inspectTable('order_items');
}

verify();
