import Lead from '@/lib/models/Lead';
import connectToDatabase from '@/lib/db';
import { assignLeadAutomatically } from '@/lib/actions/assignment';

export async function GET(request) {
  const searchParams = request.nextUrl.searchParams;
  const hubMode = searchParams.get('hub.mode');
  const verifyToken = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (hubMode === 'subscribe' && verifyToken === process.env.META_VERIFY_TOKEN) {
    console.log('[Webhook] Verification successful');
    return new Response(challenge, { status: 200 });
  } else {
    console.warn('[Webhook] Verification failed');
    return new Response('Verification failed', { status: 403 });
  }
}

export async function POST(request) {
  try {
    await connectToDatabase();
    console.log('[Webhook] Connected to DB');

    const body = await request.json();
    console.log('[Webhook] Received payload:', JSON.stringify(body, null, 2));

    const leadgenId = body.entry?.[0]?.changes?.[0]?.value?.leadgen_id;
    const formId = body.entry?.[0]?.changes?.[0]?.value?.form_id;
    const pageId = body.entry?.[0]?.changes?.[0]?.value?.page_id;

    console.log('[Webhook] Extracted IDs:', { leadgenId, formId, pageId });

    if (!leadgenId) {
      console.warn('[Webhook] Missing leadgen_id in payload');
      return new Response('No leadgen_id found in payload', { status: 400 });
    }

    const token = process.env.META_PAGE_ACCESS_TOKEN;

    const response = await fetch(`https://graph.facebook.com/v19.0/${leadgenId}?access_token=${token}`);
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Webhook] Failed to fetch lead data:', errorText);
      return new Response('Failed to fetch lead data from Facebook', { status: 500 });
    }
    const leadData = await response.json();
    console.log('[Webhook] Lead data:', JSON.stringify(leadData, null, 2));

    let formName = '';
    let adId = '';
    let adName = '';
    let campaignId = '';
    let campaignName = '';
    let pageName = '';

    try {
      if (formId) {
        const formResponse = await fetch(`https://graph.facebook.com/v19.0/${formId}?fields=name&access_token=${token}`);
        if (formResponse.ok) {
          const formData = await formResponse.json();
          formName = formData.name || '';
          console.log('[Webhook] Form name:', formName);
        } else {
          console.warn('[Webhook] Failed to fetch form name');
        }
      }

      if (pageId) {
        const pageResponse = await fetch(`https://graph.facebook.com/v19.0/${pageId}?fields=name&access_token=${token}`);
        if (pageResponse.ok) {
          const pageData = await pageResponse.json();
          pageName = pageData.name || '';
          console.log('[Webhook] Page name:', pageName);
        } else {
          console.warn('[Webhook] Failed to fetch page name');
        }
      }

      if (leadData.field_data) {
        adId = extractFieldValue(leadData, 'ad_id') || '';
        campaignId = extractFieldValue(leadData, 'campaign_id') || '';

        console.log('[Webhook] Extracted adId and campaignId:', { adId, campaignId });

        if (adId) {
          const adResponse = await fetch(`https://graph.facebook.com/v19.0/${adId}?fields=name,campaign{id,name}&access_token=${token}`);
          if (adResponse.ok) {
            const adData = await adResponse.json();
            adName = adData.name || '';
            console.log('[Webhook] Ad name:', adName);

            if (adData.campaign) {
              campaignId = campaignId || adData.campaign.id || '';
              campaignName = adData.campaign.name || '';
              console.log('[Webhook] Campaign from ad:', { campaignId, campaignName });
            }
          } else {
            console.warn('[Webhook] Failed to fetch ad details');
          }
        }

        if (campaignId && !campaignName) {
          const campaignResponse = await fetch(`https://graph.facebook.com/v19.0/${campaignId}?fields=name&access_token=${token}`);
          if (campaignResponse.ok) {
            const campaignData = await campaignResponse.json();
            campaignName = campaignData.name || '';
            console.log('[Webhook] Campaign name:', campaignName);
          } else {
            console.warn('[Webhook] Failed to fetch campaign name');
          }
        }
      }
    } catch (error) {
      console.error('[Webhook] Error fetching additional details:', error);
    }

    const formattedLead = {
      leadgen_id: leadData.id,
      form_id: formId || '',
      form_name: formName,
      page_id: pageId || '',
      page_name: pageName,
      ad_id: adId,
      ad_name: adName,
      campaign_id: campaignId,
      campaign_name: campaignName,
      created_time: new Date(leadData.created_time),
      full_name: extractFieldValue(leadData, 'full_name'),
      email: extractFieldValue(leadData, 'email'),
      phone_number: extractFieldValue(leadData, 'phone_number'),
      location: extractFieldValue(leadData, 'location'),
      source: '',     
      platform: '',        
      raw_data: leadData,
      status: 'new',
      project_id: '',      
      timeline: [{
        action: 'created',
        note: 'Lead received from Meta webhook',
        timestamp: new Date()
      }]
    };

    console.log('[Webhook] Final formatted lead:', JSON.stringify(formattedLead, null, 2));

    // Create the lead and get the created document
    const createdLead = await Lead.create(formattedLead);
    console.log('[Webhook] Lead saved to DB successfully');

    // Auto-assign the lead
    try {
      const assignmentResult = await assignLeadAutomatically(createdLead._id.toString());
      if (assignmentResult.success) {
        console.log(`[Webhook] Lead auto-assigned to ${assignmentResult.assignedTo.name}`);
      } else {
        console.log(`[Webhook] Lead not auto-assigned: ${assignmentResult.reason}`);
      }
    } catch (assignError) {
      console.error('[Webhook] Failed to auto-assign lead:', assignError);
      // Don't fail the webhook if assignment fails
    }

    return new Response('Lead data processed successfully', { status: 200 });
  } catch (error) {
    console.error('[Webhook] Unexpected error processing webhook:', error);
    return new Response('Internal server error', { status: 500 });
  }
}

function extractFieldValue(leadData, fieldName) {
  try {
    return leadData.field_data?.find(field => field.name === fieldName)?.values?.[0] || '';
  } catch (error) {
    console.error(`[Webhook] Error extracting field "${fieldName}":`, error);
    return '';
  }
}
