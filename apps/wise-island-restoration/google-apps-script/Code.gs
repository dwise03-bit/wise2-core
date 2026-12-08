/**
 * ============================================================================
 * WISE ISLAND EXTERIOR RESTORATION — GOOGLE APPS SCRIPT BACKEND AUTOMATION
 * ============================================================================
 * Connects index.html Quote Calculator & Google Forms directly to:
 *   1. Google Sheets ("Leads & Quotes" + "Dispatch Ledger")
 *   2. Automatic Gmail Quote Drafts ready for 1-click send
 *
 * SETUP (2 MINUTES):
 *   1. Open a new Google Sheet -> Extensions -> Apps Script
 *   2. Paste this entire file into Code.gs and click Save
 *   3. Update BUSINESS_CONFIG below with your live phone, email, and domain
 *   4. Select `setupTrackerHeaders` in the toolbar and click Run (grant permissions)
 *   5. Click Deploy -> New deployment -> Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   6. Copy the Web App URL and paste it into "Business Settings" on your site.
 */

const BUSINESS_CONFIG = {
  companyName: 'Wise Island Exterior Restoration',
  ownerName: 'Darrin Wise',
  phone: '(934) 236-1961',
  email: 'darrinwisejr@gmail.com',
  domain: 'https://wisevillain86.github.io/wise-island-restoration',
  leadsSheetName: 'Leads & Quotes',
  dispatchSheetName: 'Dispatch Ledger',
  minServiceCall: 150.0,
  shieldRatePerSqFt: 2.25,
  shieldMinimum: 95.0,
  subSplitPercent: 0.5
};

const SURFACE_RATES = {
  'Painted Cinderblock': { low: 2.5, high: 4.0 },
  'Metal Roll-Down Gate': { low: 3.0, high: 5.0 },
  'Exterior Stucco': { low: 2.75, high: 4.5 },
  'Wood Fence': { low: 3.0, high: 5.0 },
  'Unpainted Brick / Concrete': { low: 3.5, high: 5.0 }
};

/**
 * Run once to initialize and style the Google Sheets tracker tabs.
 */
function setupTrackerHeaders() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Leads & Quotes Sheet
  let leadsSheet = ss.getSheetByName(BUSINESS_CONFIG.leadsSheetName);
  if (!leadsSheet) {
    leadsSheet = ss.insertSheet(BUSINESS_CONFIG.leadsSheetName);
  }
  const leadHeaders = [
    'Timestamp',
    'Lead Source',
    'Client / Company',
    'Phone',
    'Email',
    'Property Address',
    'Surface Type',
    'Width (ft)',
    'Height (ft)',
    'Total Sq Ft',
    'Anti-Graffiti Shield',
    'Base Range ($)',
    'Shield Add-On ($)',
    'Total Estimate Range ($)',
    'Est. 50% Sub Payout (Mid)',
    'Status',
    'Notes'
  ];
  leadsSheet.getRange(1, 1, 1, leadHeaders.length).setValues([leadHeaders]);
  leadsSheet
    .getRange(1, 1, 1, leadHeaders.length)
    .setBackground('#121417')
    .setFontColor('#F59E0B')
    .setFontWeight('bold');
  leadsSheet.setFrozenRows(1);
  leadsSheet.autoResizeColumns(1, leadHeaders.length);

  // 2. Dispatch Ledger Sheet (50/50 Split Tracking)
  let dispatchSheet = ss.getSheetByName(BUSINESS_CONFIG.dispatchSheetName);
  if (!dispatchSheet) {
    dispatchSheet = ss.insertSheet(BUSINESS_CONFIG.dispatchSheetName);
  }
  const dispatchHeaders = [
    'Work Order #',
    'Date',
    'Property & Address',
    'Assigned Subcontractor',
    'Gross Quote ($)',
    'Sub Payout 50% ($)',
    'Material Cost ($)',
    'Material % (Target 8-14%)',
    'Net Owner Profit ($)',
    'Before/After Photos Verified',
    'Paid Status'
  ];
  dispatchSheet.getRange(1, 1, 1, dispatchHeaders.length).setValues([dispatchHeaders]);
  dispatchSheet
    .getRange(1, 1, 1, dispatchHeaders.length)
    .setBackground('#121417')
    .setFontColor('#10B981')
    .setFontWeight('bold');
  dispatchSheet.setFrozenRows(1);
  dispatchSheet.autoResizeColumns(1, dispatchHeaders.length);
}

/**
 * Server-side pricing engine — matches index.html calculator rules exactly.
 */
function calculatePricing(surfaceType, widthFt, heightFt, includeShield) {
  const rate = SURFACE_RATES[surfaceType] || { low: 2.5, high: 4.5 };
  const w = Math.max(1, Number(widthFt) || 1);
  const h = Math.max(1, Number(heightFt) || 1);
  const sqft = Math.round(w * h * 10) / 10;

  const baseLow = Math.max(BUSINESS_CONFIG.minServiceCall, sqft * rate.low);
  const baseHigh = Math.max(BUSINESS_CONFIG.minServiceCall, sqft * rate.high);

  const shieldBool =
    includeShield === true ||
    String(includeShield).toLowerCase() === 'true' ||
    String(includeShield).toLowerCase() === 'yes';

  const shieldCost = shieldBool
    ? Math.max(BUSINESS_CONFIG.shieldMinimum, sqft * BUSINESS_CONFIG.shieldRatePerSqFt)
    : 0;

  const totalLow = baseLow + shieldCost;
  const totalHigh = baseHigh + shieldCost;
  const midQuote = (totalLow + totalHigh) / 2;
  const estSubPayout = midQuote * BUSINESS_CONFIG.subSplitPercent;

  return {
    sqft: sqft,
    baseLow: Math.round(baseLow),
    baseHigh: Math.round(baseHigh),
    shieldBool: shieldBool,
    shieldCost: Math.round(shieldCost),
    totalLow: Math.round(totalLow),
    totalHigh: Math.round(totalHigh),
    estSubPayout: Math.round(estSubPayout),
    baseRangeStr: '$' + Math.round(baseLow) + ' - $' + Math.round(baseHigh),
    totalRangeStr: '$' + Math.round(totalLow) + ' - $' + Math.round(totalHigh)
  };
}

/**
 * Web App POST Webhook — receives submissions from index.html Quote Calculator.
 */
function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(rawBody);

    const lead = {
      source: 'Website Calculator',
      name: String(data.name || '').trim(),
      phone: String(data.phone || '').trim(),
      email: String(data.email || '').trim(),
      address: String(data.address || '').trim(),
      surfaceType: String(data.surfaceType || 'Painted Cinderblock').trim(),
      widthFt: Number(data.widthFt) || 10,
      heightFt: Number(data.heightFt) || 6,
      includeShield: Boolean(data.includeShield),
      notes: String(data.notes || '').trim()
    };

    const pricing = calculatePricing(
      lead.surfaceType,
      lead.widthFt,
      lead.heightFt,
      lead.includeShield
    );

    appendLeadRow(lead, pricing);
    createQuoteGmailDraft(lead, pricing);

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        estimateRange: pricing.totalRangeStr,
        sqft: pricing.sqft
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Optional Installable Trigger for Google Forms submissions.
 * Attach via Triggers -> Add Trigger -> onFormSubmitTrigger -> On form submit.
 */
function onFormSubmitTrigger(e) {
  if (!e || !e.namedValues) return;
  const nv = e.namedValues;
  const pick = function (keys, fallback) {
    for (var i = 0; i < keys.length; i++) {
      if (nv[keys[i]] && nv[keys[i]][0]) return String(nv[keys[i]][0]).trim();
    }
    return fallback || '';
  };

  const lead = {
    source: 'Google Form',
    name: pick(['Name', 'Client Name', 'Your Name / Company'], 'Commercial Client'),
    phone: pick(['Phone', 'Mobile Phone'], ''),
    email: pick(['Email', 'Email Address'], ''),
    address: pick(['Property Address', 'Address'], ''),
    surfaceType: pick(['Surface Type', 'Surface'], 'Painted Cinderblock'),
    widthFt: Number(pick(['Width (ft)', 'Width'], '10')) || 10,
    heightFt: Number(pick(['Height (ft)', 'Height'], '6')) || 6,
    includeShield: pick(['Anti-Graffiti Shield', 'Include Shield'], 'No'),
    notes: pick(['Notes', 'Details'], '')
  };

  const pricing = calculatePricing(
    lead.surfaceType,
    lead.widthFt,
    lead.heightFt,
    lead.includeShield
  );

  appendLeadRow(lead, pricing);
  createQuoteGmailDraft(lead, pricing);
}

/**
 * Logs a formatted row to the "Leads & Quotes" sheet.
 */
function appendLeadRow(lead, pricing) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(BUSINESS_CONFIG.leadsSheetName);
  if (!sheet) {
    setupTrackerHeaders();
    sheet = ss.getSheetByName(BUSINESS_CONFIG.leadsSheetName);
  }

  sheet.appendRow([
    new Date(),
    lead.source,
    lead.name,
    lead.phone,
    lead.email,
    lead.address,
    lead.surfaceType,
    lead.widthFt,
    lead.heightFt,
    pricing.sqft,
    pricing.shieldBool ? 'YES' : 'No',
    pricing.baseRangeStr,
    pricing.shieldBool ? '$' + pricing.shieldCost : '$0',
    pricing.totalRangeStr,
    '$' + pricing.estSubPayout,
    'NEW — Awaiting Photo / Dispatch',
    lead.notes
  ]);
}

/**
 * Creates a ready-to-send Gmail draft replying to the lead with their itemized quote.
 */
function createQuoteGmailDraft(lead, pricing) {
  if (!lead.email) return;

  const subject =
    '24-Hour Graffiti Removal Quote — ' + (lead.address || 'Your Suffolk County Property');

  const waiverUrl = BUSINESS_CONFIG.domain.replace(/\/+$/, '') + '/waiver.html';

  const body = [
    'Hi ' + (lead.name || 'there') + ',',
    '',
    'Thank you for contacting ' + BUSINESS_CONFIG.companyName + '. We received your request for ' + (lead.address || 'your property') + ' and can dispatch a vetted commercial crew within 24 hours.',
    '',
    '--- ITEMIZED COMMERCIAL ESTIMATE ---',
    'Surface: ' + lead.surfaceType,
    'Dimensions: ' + lead.widthFt + ' ft x ' + lead.heightFt + ' ft (' + pricing.sqft + ' sq ft)',
    'Base Removal & Exact Color-Matched Paint-Out: ' + pricing.baseRangeStr + ' ($150 minimum service call)',
    'Sacrificial Anti-Graffiti Protective Shield: ' + (pricing.shieldBool ? '+$' + pricing.shieldCost + ' (Included — future tags wash off with warm water)' : 'Not selected (Available as +$2.25/sq ft or $95 min add-on)'),
    'Estimated Total Range: ' + pricing.totalRangeStr,
    '',
    'NEXT STEP FOR EXACT FLAT PRICE & DISPATCH:',
    'Reply to this email or text a quick photo of the affected area to ' + BUSINESS_CONFIG.phone + ' so we can lock in your exact flat rate and color-match plan.',
    '',
    'Once confirmed, you can sign our 30-second mobile property authorization here:',
    waiverUrl,
    '',
    'Every job includes strict 20-ft overspray masking and same-angle Before & After verification photos.',
    '',
    'Best regards,',
    BUSINESS_CONFIG.ownerName,
    BUSINESS_CONFIG.companyName,
    'Centereach, NY • Serving All of Suffolk County',
    BUSINESS_CONFIG.phone + ' | ' + BUSINESS_CONFIG.email
  ].join('\n');

  GmailApp.createDraft(lead.email, subject, body);
}
