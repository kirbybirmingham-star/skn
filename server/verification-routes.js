/**
 * Marketplace KYC/KYB Verification Routes
 * Integrates with Gatekeeper (modular verification service)
 * Marketplace persists verification data in its own database
 */

import express from 'express';
import { supabase } from './supabaseClient.js';
import * as GatekeeperService from './gatekeeper-service.js';

const router = express.Router();

/**
 * POST /api/verification/kyc/submit
 * Submit customer KYC verification
 * 1. Call Gatekeeper for verification logic
 * 2. Store verification data in marketplace database
 */
router.post('/kyc/submit', async (req, res) => {
  try {
    const {
      customer_id,
      full_name,
      date_of_birth,
      email,
      phone,
      address,
      city,
      state,
      postal_code,
      country,
      document_type,
      document_number,
      document_image_url,
      selfie_image_url
    } = req.body;

    if (!customer_id || !full_name) {
      return res.status(400).json({ error: 'Missing required fields: customer_id, full_name' });
    }

    // Step 1: Submit to Gatekeeper for verification
    console.log(`[KYC] Submitting KYC verification for customer: ${customer_id}`);
    
    const gatekeeperResponse = await GatekeeperService.submitKYCVerification({
      id: customer_id,
      full_name,
      date_of_birth,
      email,
      phone,
      address,
      city,
      state,
      postal_code,
      country,
      document_type,
      document_number,
      document_image_url,
      selfie_image_url
    });

    // Step 2: Store verification record in marketplace database using kyc_verifications
    const { data: kyc_record, error: kycError } = await supabase
      .from('kyc_verifications')
      .insert({
        user_id: customer_id,
        verification_type: 'individual',
        status: gatekeeperResponse.status || 'pending_documents',
        provider: 'gatekeeper',
        submitted_at: new Date().toISOString(),
        verification_result: {
          full_name,
          date_of_birth,
          email,
          phone,
          address,
          city,
          state,
          postal_code,
          country,
          document_type,
          document_number,
          document_image_url,
          selfie_image_url,
          gatekeeper_id: gatekeeperResponse.id,
          gatekeeper_response: gatekeeperResponse
        }
      })
      .select()
      .single();

    if (kycError) {
      console.error('[KYC] Failed to store KYC verification in marketplace:', kycError.message);
      return res.status(500).json({ 
        error: 'Failed to store KYC verification',
        details: kycError.message 
      });
    }

    console.log(`[KYC] KYC verification stored for customer ${customer_id}`);

    res.json({
      success: true,
      verification_id: kyc_record.id,
      gatekeeper_verification_id: gatekeeperResponse.id,
      status: gatekeeperResponse.status,
      message: 'KYC verification submitted and stored'
    });
  } catch (error) {
    console.error('[KYC] Error submitting KYC:', error.message);
    res.status(500).json({ 
      error: 'KYC submission failed',
      details: error.message 
    });
  }
});

/**
 * GET /api/verification/kyc/:customerId/status
 * Get customer KYC verification status
 */
router.get('/kyc/:customerId/status', async (req, res) => {
  try {
    const { customerId } = req.params;

    const { data: kyc_record, error } = await supabase
      .from('kyc_verifications')
      .select('*')
      .eq('user_id', customerId)
      .eq('verification_type', 'individual')
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      return res.status(500).json({ error: 'Failed to get KYC status', details: error.message });
    }

    if (!kyc_record) {
      return res.json({
        verified: false,
        status: 'not_submitted',
        message: 'No KYC record found'
      });
    }

    res.json({
      verified: kyc_record.status === 'approved',
      status: kyc_record.status,
      verified_at: kyc_record.reviewed_at,
      rejection_reason: kyc_record.verification_result?.rejection_reason,
      submitted_at: kyc_record.submitted_at
    });
  } catch (error) {
    console.error('[KYC] Error getting KYC status:', error.message);
    res.status(500).json({ error: 'Failed to get KYC status', details: error.message });
  }
});

/**
 * POST /api/verification/kyb/submit
 * Submit vendor KYB verification
 * 1. Call Gatekeeper for verification logic
 * 2. Store verification data in marketplace database
 */
router.post('/kyb/submit', async (req, res) => {
  try {
    const {
      vendor_id,
      business_name,
      business_registration_number,
      business_type,
      ein_tax_id,
      business_address,
      business_city,
      business_state,
      business_postal_code,
      business_country,
      authorized_representative_name,
      authorized_representative_title,
      authorized_representative_email,
      beneficial_owners,
      company_registration_document_url,
      ownership_verification_document_url,
      beneficial_ownership_declaration_url
    } = req.body;

    if (!vendor_id || !business_name) {
      return res.status(400).json({ error: 'Missing required fields: vendor_id, business_name' });
    }

    // Step 1: Submit to Gatekeeper for verification
    console.log(`[KYB] Submitting KYB verification for vendor: ${vendor_id}`);
    
    const gatekeeperResponse = await GatekeeperService.submitKYBVerification({
      id: vendor_id,
      name: business_name,
      registration_number: business_registration_number,
      business_type,
      ein_tax_id,
      address: business_address,
      city: business_city,
      state: business_state,
      postal_code: business_postal_code,
      country: business_country,
      authorized_representative_name,
      authorized_representative_title,
      authorized_representative_email,
      beneficial_owners,
      company_registration_document_url,
      ownership_verification_document_url,
      beneficial_ownership_declaration_url
    });

    // Step 2: Store verification record in marketplace database using kyc_verifications
    const { data: kyb_record, error: kybError } = await supabase
      .from('kyc_verifications')
      .insert({
        vendor_id,
        verification_type: 'business',
        status: gatekeeperResponse.status || 'pending_documents',
        provider: 'gatekeeper',
        submitted_at: new Date().toISOString(),
        verification_result: {
          business_name,
          business_registration_number,
          business_type,
          ein_tax_id,
          business_address,
          business_city,
          business_state,
          business_postal_code,
          business_country,
          authorized_representative_name,
          authorized_representative_title,
          authorized_representative_email,
          beneficial_owners: beneficial_owners || [],
          company_registration_document_url,
          ownership_verification_document_url,
          beneficial_ownership_declaration_url,
          gatekeeper_id: gatekeeperResponse.id,
          gatekeeper_response: gatekeeperResponse
        }
      })
      .select()
      .single();

    if (kybError) {
      console.error('[KYB] Failed to store KYB verification in marketplace:', kybError.message);
      return res.status(500).json({ 
        error: 'Failed to store KYB verification',
        details: kybError.message 
      });
    }

    console.log(`[KYB] KYB verification stored for vendor ${vendor_id}`);

    res.json({
      success: true,
      verification_id: kyb_record.id,
      gatekeeper_verification_id: gatekeeperResponse.id,
      status: gatekeeperResponse.status,
      message: 'KYB verification submitted and stored'
    });
  } catch (error) {
    console.error('[KYB] Error submitting KYB:', error.message);
    res.status(500).json({ 
      error: 'KYB submission failed',
      details: error.message 
    });
  }
});

/**
 * GET /api/verification/kyb/:vendorId/status
 * Get vendor KYB verification status
 */
router.get('/kyb/:vendorId/status', async (req, res) => {
  try {
    const { vendorId } = req.params;

    const { data: kyb_record, error } = await supabase
      .from('kyc_verifications')
      .select('*')
      .eq('vendor_id', vendorId)
      .eq('verification_type', 'business')
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      return res.status(500).json({ error: 'Failed to get KYB status', details: error.message });
    }

    if (!kyb_record) {
      return res.json({
        verified: false,
        status: 'not_submitted',
        message: 'No KYB record found'
      });
    }

    res.json({
      verified: kyb_record.status === 'approved',
      status: kyb_record.status,
      verified_at: kyb_record.reviewed_at,
      rejection_reason: kyb_record.verification_result?.rejection_reason,
      submitted_at: kyb_record.submitted_at,
      business_name: kyb_record.verification_result?.business_name
    });
  } catch (error) {
    console.error('[KYB] Error getting KYB status:', error.message);
    res.status(500).json({ error: 'Failed to get KYB status', details: error.message });
  }
});

/**
 * GET /api/verification/kyc/:customerId/raw
 * Get full KYC verification details (admin/internal use)
 */
router.get('/kyc/:customerId/raw', async (req, res) => {
  try {
    const { customerId } = req.params;

    const { data: kyc_record, error } = await supabase
      .from('kyc_verifications')
      .select('*')
      .eq('user_id', customerId)
      .eq('verification_type', 'individual')
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      return res.status(500).json({ error: 'Failed to get KYC record', details: error.message });
    }

    res.json(kyc_record || {});
  } catch (error) {
    console.error('[KYC] Error getting KYC record:', error.message);
    res.status(500).json({ error: 'Failed to get KYC record', details: error.message });
  }
});

/**
 * GET /api/verification/kyb/:vendorId/raw
 * Get full KYB verification details (admin/internal use)
 */
router.get('/kyb/:vendorId/raw', async (req, res) => {
  try {
    const { vendorId } = req.params;

    const { data: kyb_record, error } = await supabase
      .from('kyc_verifications')
      .select('*')
      .eq('vendor_id', vendorId)
      .eq('verification_type', 'business')
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      return res.status(500).json({ error: 'Failed to get KYB record', details: error.message });
    }

    res.json(kyb_record || {});
  } catch (error) {
    console.error('[KYB] Error getting KYB record:', error.message);
    res.status(500).json({ error: 'Failed to get KYB record', details: error.message });
  }
});

/**
 * GET /api/verification/status/:userId
 * Get overall verification status for a user
 */
router.get('/status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Get KYC status
    const { data: kyc, error: kycError } = await supabase
      .from('kyc_verifications')
      .select('*')
      .eq('user_id', userId)
      .eq('verification_type', 'individual')
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    // Get KYB status
    const { data: kyb, error: kybError } = await supabase
      .from('kyb_verifications')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    const kycStatus = kyc ? {
      type: 'KYC',
      status: kyc.status,
      submitted: kyc.submitted_at,
      verified: kyc.status === 'approved',
      verified_at: kyc.reviewed_at
    } : {
      type: 'KYC',
      status: 'not_submitted',
      verified: false
    };

    const kybStatus = kyb ? {
      type: 'KYB',
      status: kyb.status,
      submitted: kyb.submitted_at,
      verified: kyb.status === 'approved',
      verified_at: kyb.reviewed_at
    } : {
      type: 'KYB',
      status: 'not_submitted',
      verified: false
    };

    res.json({
      user_id: userId,
      kyc: kycStatus,
      kyb: kybStatus,
      fully_verified: kycStatus.verified && kybStatus.verified
    });
  } catch (error) {
    console.error('[VERIFICATION] Error getting status:', error.message);
    res.status(500).json({ 
      error: 'Failed to get verification status',
      details: error.message 
    });
  }
});

/**
 * POST /api/verification/kyc/upload
 * Upload KYC documents (identity proof, address proof, selfie)
 */
router.post('/kyc/upload', async (req, res) => {
  try {
    const {
      customer_id,
      document_type, // 'passport', 'license', 'national_id'
      document_url,
      selfie_url,
      address_proof_url
    } = req.body;

    if (!customer_id) {
      return res.status(400).json({ error: 'customer_id is required' });
    }

    if (!document_url) {
      return res.status(400).json({ error: 'At least document_url is required' });
    }

    // Get or create KYC verification record
    let kyc_record;
    
    const { data: existing } = await supabase
      .from('kyc_verifications')
      .select('*')
      .eq('user_id', customer_id)
      .eq('verification_type', 'individual')
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    if (existing) {
      // Update existing record
      const { data, error } = await supabase
        .from('kyc_verifications')
        .update({
          verification_result: {
            ...existing.verification_result,
            document_type,
            document_url,
            selfie_url,
            address_proof_url,
            updated_at: new Date().toISOString()
          },
          status: 'documents_submitted'
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      kyc_record = data;
    } else {
      // Create new record with uploaded documents
      const { data, error } = await supabase
        .from('kyc_verifications')
        .insert({
          user_id: customer_id,
          verification_type: 'individual',
          status: 'documents_submitted',
          provider: 'manual_upload',
          submitted_at: new Date().toISOString(),
          verification_result: {
            document_type,
            document_url,
            selfie_url,
            address_proof_url,
            submitted_at: new Date().toISOString()
          }
        })
        .select()
        .single();

      if (error) throw error;
      kyc_record = data;
    }

    console.log(`[KYC] Documents uploaded for customer: ${customer_id}`);

    res.json({
      success: true,
      verification_id: kyc_record.id,
      status: kyc_record.status,
      message: 'KYC documents uploaded successfully'
    });
  } catch (error) {
    console.error('[KYC] Error uploading documents:', error.message);
    res.status(500).json({ 
      error: 'Document upload failed',
      details: error.message 
    });
  }
});

/**
 * POST /api/verification/kyb/upload
 * Upload KYB documents (business registration, tax id, bank details)
 */
router.post('/kyb/upload', async (req, res) => {
  try {
    const {
      user_id,
      business_name,
      business_registration_url,
      tax_id_url,
      bank_details_url,
      owner_identification_url
    } = req.body;

    if (!user_id || !business_name) {
      return res.status(400).json({ error: 'user_id and business_name are required' });
    }

    if (!business_registration_url) {
      return res.status(400).json({ error: 'business_registration_url is required' });
    }

    // Get or create KYB verification record
    let kyb_record;
    
    const { data: existing } = await supabase
      .from('kyb_verifications')
      .select('*')
      .eq('user_id', user_id)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .single();

    if (existing) {
      // Update existing record
      const { data, error } = await supabase
        .from('kyb_verifications')
        .update({
          verification_result: {
            ...existing.verification_result,
            business_name,
            business_registration_url,
            tax_id_url,
            bank_details_url,
            owner_identification_url,
            updated_at: new Date().toISOString()
          },
          status: 'documents_submitted'
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw error;
      kyb_record = data;
    } else {
      // Create new record with uploaded documents
      const { data, error } = await supabase
        .from('kyb_verifications')
        .insert({
          user_id,
          verification_type: 'business',
          status: 'documents_submitted',
          provider: 'manual_upload',
          submitted_at: new Date().toISOString(),
          verification_result: {
            business_name,
            business_registration_url,
            tax_id_url,
            bank_details_url,
            owner_identification_url,
            submitted_at: new Date().toISOString()
          }
        })
        .select()
        .single();

      if (error) throw error;
      kyb_record = data;
    }

    console.log(`[KYB] Documents uploaded for business: ${business_name}`);

    res.json({
      success: true,
      verification_id: kyb_record.id,
      status: kyb_record.status,
      message: 'KYB documents uploaded successfully'
    });
  } catch (error) {
    console.error('[KYB] Error uploading documents:', error.message);
    res.status(500).json({ 
      error: 'Business document upload failed',
      details: error.message 
    });
  }
});

export default router;
