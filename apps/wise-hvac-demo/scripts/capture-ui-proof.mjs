import { chromium } from 'playwright';
import { createHmac } from 'crypto';
import { mkdir } from 'fs/promises';

const base = 'http://127.0.0.1:3024/wise-hvac-demo';
const apiBase = 'http://127.0.0.1:3010/api/hvac-suite';
const outDir = process.env.HVAC_UI_PROOF_DIR || '/opt/cursor/artifacts/hvac-ui-proof';
const jobId = process.env.HVAC_DEMO_JOB_ID || 'cmy1qimhz000du0wi2c2x3jv7';
const tenantId = process.env.HVAC_DEMO_TENANT_ID || 'cmy1qimhg0000u0wia0f5qiie';
const jwtSecret = process.env.JWT_SECRET || 'e2e-test-secret';
const tinyPng =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function mintJwt() {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ sub: 'hvac-suite-demo-owner', email: 'demo-owner@example.invalid' }),
  ).toString('base64url');
  const data = `${header}.${payload}`;
  const sig = createHmac('sha256', jwtSecret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

async function api(method, path, body) {
  const token = mintJwt();
  const res = await fetch(`${apiBase}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'x-tenant-id': tenantId,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json)}`);
  return json;
}

await mkdir(outDir, { recursive: true });

const job = await api('GET', `/jobs/${jobId}`);
const equipmentId = job.equipmentId;
if (equipmentId) {
  await api('POST', '/readings', {
    jobId,
    kind: 'TEST_IN',
    mode: 'COOLING',
    source: 'MANUAL',
    capturedAt: new Date().toISOString(),
    suctionPsig: 118,
    liquidPsig: 350,
    suctionLineTempF: 52,
    liquidLineTempF: 95,
    returnDbF: 75,
    supplyDbF: 58,
  });
}

await api('PATCH', `/jobs/${jobId}`, { assignedUserId: 'hvac-suite-demo-owner', status: 'DISPATCHED' });

const quote = await api('POST', '/quotes', { jobId });
const line = { description: 'DEMO capacitor', quantity: 1, unitPriceCents: 15000, taxable: true };
const opt2 = await api('POST', `/quotes/${quote.id}/options`, {
  position: 1,
  name: 'Good',
  lines: [line],
});
await api('POST', `/quotes/${quote.id}/options`, {
  position: 2,
  name: 'Better',
  lines: [{ ...line, description: 'DEMO upgrade', unitPriceCents: 22000 }],
});
await api('POST', `/quotes/${quote.id}/options`, {
  position: 3,
  name: 'Best',
  lines: [{ ...line, description: 'DEMO full repair', unitPriceCents: 45000 }],
});

const link = await api('POST', `/quotes/${quote.id}/approval-links`, {
  expiresAt: new Date(Date.now() + 86400000).toISOString(),
});

await api('POST', `/quotes/${quote.id}/approve`, {
  optionId: opt2.id,
  decision: 'APPROVED',
  signerName: 'Alex Sampleton (DEMO)',
  signaturePng: `data:image/png;base64,${tinyPng}`,
});

const invoice = await api('POST', '/invoices', {
  jobId,
  quoteId: quote.id,
  issuedAt: new Date().toISOString(),
});

const total = invoice.totalCents;
const partial = Math.floor(total / 2);
await api('POST', `/invoices/${invoice.id}/payments`, {
  amountCents: partial,
  method: 'CHECK',
  receivedAt: new Date().toISOString(),
});
await api('POST', `/invoices/${invoice.id}/payments`, {
  amountCents: total - partial,
  method: 'CARD_EXTERNAL',
  receivedAt: new Date().toISOString(),
});

await api('PUT', `/jobs/${jobId}/report`, {
  customerSummary: 'DEMO — cooling restored after capacitor replacement (fiction).',
  recommendations: 'DEMO — schedule annual maintenance.',
  finalize: true,
});
const reportShare = await api('POST', `/jobs/${jobId}/report/share-link`, {
  expiresAt: new Date(Date.now() + 86400000).toISOString(),
});

const browser = await chromium.launch();
const office = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const officePage = await office.newPage();

await officePage.goto(`${base}/api/dev/demo-auth?redirect=/office`, { waitUntil: 'networkidle' });
await officePage.goto(`${base}/office`, { waitUntil: 'networkidle' });
await officePage.screenshot({ path: `${outDir}/office-dashboard-1280x720.png`, fullPage: true });

await officePage.goto(`${base}/office/calendar`, { waitUntil: 'networkidle' });
await officePage.screenshot({ path: `${outDir}/office-schedule-1280x720.png`, fullPage: true });

await officePage.goto(`${base}/office/customers`, { waitUntil: 'networkidle' });
await officePage.screenshot({ path: `${outDir}/office-customers-1280x720.png`, fullPage: true });

await officePage.goto(`${base}/office/estimates`, { waitUntil: 'networkidle' });
await officePage.screenshot({ path: `${outDir}/office-estimates-1280x720.png`, fullPage: true });

await officePage.goto(`${base}/office/invoices`, { waitUntil: 'networkidle' });
await officePage.screenshot({ path: `${outDir}/office-invoices-1280x720.png`, fullPage: true });

const jobsLink = officePage.getByRole('link', { name: /jobs/i }).first();
if (await jobsLink.isVisible().catch(() => false)) {
  await jobsLink.click();
  await officePage.waitForLoadState('networkidle');
}
await officePage.goto(`${base}/office/jobs`, { waitUntil: 'networkidle' });
const firstJob = officePage.locator('a[href*="/office/jobs/"]').first();
let jobHref = null;
if (await firstJob.isVisible().catch(() => false)) {
  jobHref = await firstJob.getAttribute('href');
  await firstJob.click();
  await officePage.waitForLoadState('networkidle');
  await officePage.screenshot({ path: `${outDir}/office-job-detail-1280x720.png`, fullPage: true });
  await officePage.goto(`${base}/office/jobs/${jobId}`, { waitUntil: 'networkidle' });
  const quoteTab = officePage.getByRole('button', { name: /^Quote$/i });
  if (await quoteTab.isVisible().catch(() => false)) {
    await quoteTab.click();
    await officePage.waitForTimeout(400);
    await officePage.screenshot({ path: `${outDir}/office-quote-builder-1280x720.png`, fullPage: true });
  }
}

const pub = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const pubPage = await pub.newPage();
await pubPage.goto(`${base}/approve/${link.token}`, { waitUntil: 'networkidle' });
await pubPage.screenshot({ path: `${outDir}/customer-approval-1280.png`, fullPage: true });
await pubPage.goto(`${base}/report/${reportShare.token}`, { waitUntil: 'networkidle' });
await pubPage.screenshot({ path: `${outDir}/customer-report-1280.png`, fullPage: true });
await pub.close();

await office.close();

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mobilePage = await mobile.newPage();
await mobilePage.goto(`${base}/api/dev/demo-auth?redirect=/field-tech`, { waitUntil: 'networkidle' });
await mobilePage.goto(`${base}/field-tech`, { waitUntil: 'networkidle' });
await mobilePage.screenshot({ path: `${outDir}/field-tech-jobs-390.png`, fullPage: true });

await mobilePage.goto(`${base}/office/jobs/${jobId}`, { waitUntil: 'networkidle' }).catch(() => {});

const readingTab = mobilePage.getByRole('button', { name: /readings/i });
if (await readingTab.isVisible().catch(() => false)) {
  await readingTab.click();
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({ path: `${outDir}/field-tech-readings-390.png`, fullPage: true });
}

const quoteTab = mobilePage.getByRole('button', { name: /quote/i });
if (await quoteTab.isVisible().catch(() => false)) {
  await quoteTab.click();
  await mobilePage.waitForTimeout(500);
  await mobilePage.screenshot({ path: `${outDir}/field-tech-quote-signature-390.png`, fullPage: true });
}

await mobile.close();
await browser.close();

console.log(JSON.stringify({ outDir, jobHref }, null, 2));