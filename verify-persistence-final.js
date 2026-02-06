
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function verifyWrite(table, data, uniqueKey) {
    console.log(`\nTesting table: [${table}]`);
    try {
        // 1. Insert
        const { error: insertError } = await supabase.from(table).insert(data);
        if (insertError) {
            console.log(`❌ Insert failed: ${insertError.message}`);
            return false;
        }
        console.log(`✅ Insert succeeded`);

        // 2. Read
        const { data: readData, error: readError } = await supabase
            .from(table)
            .select('*')
            .eq(uniqueKey, data[uniqueKey]);

        if (readError || !readData || readData.length === 0) {
            console.log(`❌ Read failed (Persistence issue?): ${readError?.message}`);
            return false;
        }
        console.log(`✅ Read verified: Found row with ${uniqueKey}=${data[uniqueKey]}`);

        // 3. Delete
        const { error: deleteError } = await supabase
            .from(table)
            .delete()
            .eq(uniqueKey, data[uniqueKey]);

        if (deleteError) {
            console.log(`⚠️ Delete failed: ${deleteError.message}`);
        } else {
            console.log(`✅ Cleanup succeeded`);
        }
        return true;

    } catch (e) {
        console.log(`🔥 Exception: ${e.message}`);
        return false;
    }
}

async function run() {
    console.log('--- Verifying Marketplace Persistence ---');
    console.log('URL:', process.env.SUPABASE_URL);

    // 1. Payments
    const payId = 'test_pay_' + Date.now();
    await verifyWrite('payments', {
        payment_id: payId,
        amount: 5000,
        status: 'pending',
        currency: 'USD',
        description: 'Test Verification Payment',
        customer_id: 'cust_ver_01'
    }, 'payment_id');

    // 2. Refunds
    // We need to insert a real payment first to get its UUID
    const refPayExtId = 'test_pay_ref_' + Date.now();
    const { data: payData, error: payError } = await supabase.from('payments').insert({
        payment_id: refPayExtId,
        amount: 2000,
        status: 'succeeded'
    }).select('id').single();

    if (payError || !payData) {
        console.log('❌ Could not setup prerequisite payment for refund test');
    } else {
        const payUUID = payData.id;

        await verifyWrite('refunds', {
            refund_id: 'test_ref_' + Date.now(),
            payment_id: payUUID, // HERE IS THE FIX: Use UUID
            amount: 2000,
            status: 'pending'
        }, 'refund_id');

        // Cleanup payment
        await supabase.from('payments').delete().eq('id', payUUID);
    }

    // 3. Payouts (if exists)
    await verifyWrite('payouts', {
        payout_id: 'test_payout_' + Date.now(),
        amount: 10000,
        status: 'pending',
        destination_account: 'acct_123'
    }, 'payout_id');

    // 4. Cart Sessions
    await verifyWrite('cart_sessions', {
        customer_id: 'cust_session_' + Date.now(),
        items_count: 3,
        total_amount_cents: 9900
    }, 'customer_id');

    // 5. Webhook Events
    await verifyWrite('webhook_events', {
        event_type: 'VERIFICATION_TEST',
        payload: { valid: true },
        status: 'received'
    }, 'event_type');
}

run();
