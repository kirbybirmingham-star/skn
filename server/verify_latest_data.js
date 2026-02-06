import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Load env vars
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase credentials in .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function verifyLatestData() {
    const result = {};

    // 1. Fetch Latest Order
    const { data: orders } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

    if (orders && orders.length > 0) {
        result.latestOrder = orders[0];
    }

    // 2. Fetch Latest Payment
    const { data: payments } = await supabase
        .from('payments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

    if (payments && payments.length > 0) {
        result.latestPayment = payments[0];
    }

    fs.writeFileSync('server/latest_data.json', JSON.stringify(result, null, 2));
    console.log('Data written to server/latest_data.json');
}

verifyLatestData().catch(console.error);

