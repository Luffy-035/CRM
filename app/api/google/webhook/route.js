import Lead from '@/lib/models/Lead';
import connectToDatabase from '@/lib/db';
import { assignLeadAutomatically } from '@/lib/actions/assignment';

export async function POST(request) {
  try {
    await connectToDatabase();
    console.log('[Google Webhook] Connected to DB');

    const body = await request.json();
    console.log('[Google Webhook] Received payload:', JSON.stringify(body, null, 2));

    // Extract the lead ID from the Google Ads payload
    const leadId = body.lead_id;
    const formId = body.form_id?.toString() || '';
    const campaignId = body.campaign_id?.toString() || '';
    const adGroupId = body.adgroup_id?.toString() || '';
    const creativeId = body.creative_id?.toString() || '';
    const gclId = body.gcl_id || '';
    const googleKey = body.google_key || '';
    const isTest = body.is_test || false;
    const leadSubmitTime = body.lead_submit_time || new Date().toISOString();

    console.log('[Google Webhook] Extracted IDs:', { leadId, formId, campaignId, adGroupId, creativeId });

    if (!leadId) {
      console.warn('[Google Webhook] Missing lead_id in payload');
      return new Response('No lead_id found in payload', { status: 400 });
    }

    // Verify the Google key if configured
    const configuredGoogleKey = process.env.GOOGLE_WEBHOOK_KEY;
    if (configuredGoogleKey && googleKey !== configuredGoogleKey) {
      console.warn('[Google Webhook] Invalid google_key');
      return new Response('Invalid google_key', { status: 403 });
    }

    // Extract user information from the user_column_data array
    const userData = body.user_column_data || [];
    
    // Helper function to extract field values from user_column_data
    const extractUserField = (columnId) => {
      const field = userData.find(item => item.column_id === columnId);
      return field?.string_value || '';
    };

    // Extract common user fields
    const fullName = extractUserField('FULL_NAME');
    const email = extractUserField('EMAIL');
    const phoneNumber = extractUserField('PHONE_NUMBER');
    const location = extractUserField('LOCATION') || extractUserField('ADDRESS');

    // Format the lead data to match our database schema
    const formattedLead = {
      leadgen_id: leadId,
      form_id: formId,
      form_name: '', // Google doesn't provide form name in the webhook
      ad_id: creativeId,
      ad_name: '', // Google doesn't provide ad name in the webhook
      campaign_id: campaignId,
      campaign_name: '', // Google doesn't provide campaign name in the webhook
      page_id: '', // Not applicable for Google Ads
      page_name: '', // Not applicable for Google Ads
      created_time: new Date(leadSubmitTime),
      full_name: fullName,
      email: email,
      phone_number: phoneNumber,
      location: location,
      source: 'google', // Set source as 'google' to distinguish from Facebook leads
      platform: 'google ads',
      raw_data: body, // Store the entire payload for reference
      status: 'new',
      timeline: [{
        action: 'created',
        note: 'Lead received from Google Ads webhook',
        timestamp: new Date()
      }]
    };

    console.log('[Google Webhook] Final formatted lead:', JSON.stringify(formattedLead, null, 2));

    // Skip saving test leads to the database if configured to do so
    if (isTest && process.env.SKIP_TEST_LEADS === 'true') {
      console.log('[Google Webhook] Skipping test lead');
      return new Response('Test lead received but not saved', { status: 200 });
    }

    // Create the lead and get the created document
    const createdLead = await Lead.create(formattedLead);
    console.log('[Google Webhook] Lead saved to DB successfully');

    // Auto-assign the lead
    try {
      const assignmentResult = await assignLeadAutomatically(createdLead._id.toString());
      if (assignmentResult.success) {
        console.log(`[Google Webhook] Lead auto-assigned to ${assignmentResult.assignedTo.name}`);
      } else {
        console.log(`[Google Webhook] Lead not auto-assigned: ${assignmentResult.reason}`);
      }
    } catch (assignError) {
      console.error('[Google Webhook] Failed to auto-assign lead:', assignError);
      // Don't fail the webhook if assignment fails
    }

    return new Response('Lead data processed successfully', { status: 200 });
  } catch (error) {
    console.error('[Google Webhook] Unexpected error processing webhook:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
