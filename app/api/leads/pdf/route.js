import { NextResponse } from 'next/server';
import puppeteer from 'puppeteer';
import { getLead } from '@/lib/actions/leads';

export async function GET(request) {
  try {
    // Get the lead ID from the URL
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Lead ID is required' }, { status: 400 });
    }

    // Get the lead data
    const lead = await getLead(id);
    
    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    }
    
    // Launch a browser instance
    const browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    
    // Generate HTML content for the PDF
    const html = generatePdfTemplate(lead);
    
    // Set the HTML content
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    // Generate PDF
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '1cm', right: '1cm', bottom: '1cm', left: '1cm' }
    });
    
    // Close the browser
    await browser.close();
    
    // Return the PDF
    return new NextResponse(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Lead_${lead.lead.full_name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf"`
      }
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}

function generatePdfTemplate(lead) {
  const { lead: leadData, properties } = lead;
  
  // Format date function
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Generate timeline HTML
  const timelineHtml = leadData.timeline && leadData.timeline.length > 0 
    ? leadData.timeline.map(item => `
      <div class="timeline-item">
        <div class="timeline-icon ${item.action}">
          ${getIconForAction(item.action)}
        </div>
        <div class="timeline-content">
          <h4>${item.action.charAt(0).toUpperCase() + item.action.slice(1)}</h4>
          ${item.note ? `<p>${item.note}</p>` : ''}
          <p class="timeline-date">${formatDate(item.timestamp)}</p>
        </div>
      </div>
    `).join('') 
    : '<p class="no-data">No timeline entries available.</p>';
  
  // Generate properties HTML
  const propertiesHtml = properties && properties.length > 0 
    ? properties.map(property => `
      <div class="property-item">
        <h4>${property.title}</h4>
        <p><strong>Location:</strong> ${property.location.address}</p>
        <p><strong>Price:</strong> $${property.price.toLocaleString()}</p>
      </div>
    `).join('') 
    : '<p class="no-data">No properties linked to this lead.</p>';
  
  // Return the complete HTML template
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Lead Details: ${leadData.full_name}</title>
      <style>
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          margin: 0;
          padding: 20px;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          padding-bottom: 10px;
          border-bottom: 1px solid #eaeaea;
        }
        .lead-info {
          margin-bottom: 30px;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
        }
        .info-item {
          margin-bottom: 10px;
        }
        .info-label {
          font-weight: bold;
          margin-right: 10px;
        }
        .section-title {
          font-size: 18px;
          margin-top: 30px;
          margin-bottom: 15px;
          padding-bottom: 5px;
          border-bottom: 1px solid #eaeaea;
        }
        .timeline-item {
          margin-bottom: 20px;
          padding-left: 20px;
          border-left: 2px solid #ddd;
          position: relative;
        }
        .timeline-icon {
          position: absolute;
          left: -10px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #f0f0f0;
          text-align: center;
          line-height: 20px;
        }
        .timeline-icon.created { background: #3b82f6; }
        .timeline-icon.updated { background: #8b5cf6; }
        .timeline-icon.contacted { background: #8b5cf6; }
        .timeline-icon.converted { background: #10b981; }
        .timeline-icon.rejected { background: #ef4444; }
        .timeline-icon.note { background: #6b7280; }
        .timeline-content h4 {
          margin: 0 0 5px 0;
        }
        .timeline-date {
          font-size: 12px;
          color: #6b7280;
          margin: 5px 0 0 0;
        }
        .property-item {
          margin-bottom: 20px;
          padding: 15px;
          border: 1px solid #eaeaea;
          border-radius: 5px;
        }
        .property-item h4 {
          margin-top: 0;
          margin-bottom: 10px;
        }
        .no-data {
          color: #6b7280;
          font-style: italic;
        }
        .status-badge {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: bold;
        }
        .status-new { background: #dbeafe; color: #1e40af; }
        .status-contacted { background: #ede9fe; color: #5b21b6; }
        .status-converted { background: #d1fae5; color: #065f46; }
        .status-rejected { background: #fee2e2; color: #b91c1c; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Lead Details</h1>
        <p>Generated on ${new Date().toLocaleDateString()}</p>
      </div>
      
      <div class="lead-info">
      <h2>${leadData.full_name}</h2>
      <div class="info-grid">
          <div class="info-item">
            <span class="info-label">Email:</span>
            <span>${leadData.email || 'N/A'}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Phone:</span>
            <span>${leadData.phone_number || 'N/A'}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Status:</span>
            <span class="status-badge status-${leadData.status}">${leadData.status.charAt(0).toUpperCase() + leadData.status.slice(1)}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Source:</span>
            <span>${leadData.source.charAt(0).toUpperCase() + leadData.source.slice(1)}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Location:</span>
            <span>${leadData.location || 'N/A'}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Tags:</span>
            <span>${leadData.tags && leadData.tags.length > 0 ? leadData.tags.join(', ') : 'N/A'}</span>
          </div>
        </div>
        
        ${leadData.note ? `
        <div class="info-item" style="margin-top: 15px;">
          <span class="info-label">Note:</span>
          <p>${leadData.note}</p>
        </div>
        ` : ''}
      </div>
      
      <h3 class="section-title">Interested Properties</h3>
      <div class="properties-section">
        ${propertiesHtml}
      </div>
      
      <h3 class="section-title">Timeline</h3>
      <div class="timeline-section">
        ${timelineHtml}
      </div>
    </body>
    </html>
  `;
}

function getIconForAction(action) {
  switch (action) {
    case 'created':
      return '+';
    case 'updated':
      return '✎';
    case 'contacted':
      return '☎';
    case 'converted':
      return '✓';
    case 'rejected':
      return '✕';
    case 'note':
      return '📝';
    default:
      return '•';
  }
}