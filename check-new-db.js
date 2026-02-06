import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: 'c:/Users/xZeian/Documents/augment-projects/gatekeeper-identity/.env.local' });

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function checkTables() {
    console.log('--- Checking New Supabase Project Tables ---');
    console.log('URL:', process.env.VITE_SUPABASE_URL);

    const tables = ['vendors', 'orders', 'order_items', 'products', 'profiles'];
    for (const table of tables) {
        try {
            const { error } = await supabase.from(table).select('count', { count: 'exact', head: true });
            if (error) {
                console.log(`❌ Table ${table}:`, error.message);
            } else {
                console.log(`✅ Table ${table}: EXISTS`);
            }
        } catch (e) {
            console.log(`🔥 Table ${table}: CRASHED`, e.message);
        }
    }
}

checkTables();
