import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY
);

async function testConnection() {
    console.log('--- Testing Marketplace Supabase Connection ---');
    console.log('URL:', process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

    try {
        const { data, error } = await supabase.from('vendors').select('count', { count: 'exact', head: true });
        if (error) {
            console.error('❌ Connection Failed:', error.message);
            console.error('Error Code:', error.code);
        } else {
            console.log('✅ Connection Successful! Found vendors table.');
        }
    } catch (e) {
        console.error('🔥 Crash during connection test:', e.message);
    }
}

testConnection();
