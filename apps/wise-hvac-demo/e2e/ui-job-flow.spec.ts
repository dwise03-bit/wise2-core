import { expect, test, type Page } from '@playwright/test';
import { execSync } from 'node:child_process';
import { mkdir } from 'fs/promises';
import path from 'path';

const DEMO_BASE = '/wise-hvac-demo';
const ARTIFACTS = process.env.HVAC_UI_ARTIFACTS || '/opt/cursor/artifacts/hvac-ui-proof';
const stamp = Date.now();

function databaseUrlForSeed(): string {
  const current = process.env.DATABASE_URL?.trim();
  if (current && !current.includes('hvac-migrate-proof')) {
    return current;
  }
  try {
    const pid = execSync('lsof -t -i :3010 -sTCP:LISTEN 2>/dev/null | head -1', {
      encoding: 'utf8',
    }).trim();
    if (!pid) throw new Error('no API on :3010');
    const line = execSync(`tr '\\0' '\\n' < /proc/${pid}/environ | rg '^DATABASE_URL='`, {
      encoding: 'utf8',
    }).trim();
    const url = line.slice('DATABASE_URL='.length);
    if (!url) throw new Error('API process missing DATABASE_URL');
    return url;
  } catch {
    throw new Error(
      'Set DATABASE_URL for HVAC UI E2E, or start the API on port 3010 with DATABASE_URL in its environment.',
    );
  }
}

test.beforeAll(() => {
  const repoRoot = path.resolve(__dirname, '../../..');
  execSync('pnpm dlx tsx prisma/seed-hvac-suite-demo.ts', {
    cwd: path.join(repoRoot, 'packages/db'),
    env: {
      ...process.env,
      DATABASE_URL: databaseUrlForSeed(),
      HVAC_SUITE_DEMO_SEED: 'true',
      HVAC_SUITE_UI_E2E: 'true',
    },
    stdio: 'inherit',
  });
});

async function demoLogin(page: Page, persona: 'owner' | 'tech', redirect: string) {
  await page.goto(
    `${DEMO_BASE}/api/dev/demo-auth?persona=${persona}&redirect=${encodeURIComponent(redirect)}`,
  );
  await page.waitForURL((url) => url.pathname.includes(redirect.split('?')[0] ?? redirect), {
    timeout: 30_000,
  });
}

async function shot(page: Page, name: string, viewport?: { width: number; height: number }) {
  if (viewport) await page.setViewportSize(viewport);
  await mkdir(ARTIFACTS, { recursive: true });
  await page.screenshot({ path: path.join(ARTIFACTS, `${name}.png`), fullPage: true });
}

async function saveManualReading(page: Page, label: string, value: string) {
  await page.locator('select.wise-input').first().selectOption({ label });
  await page.getByPlaceholder('Verified reading').fill(value);
  await page.getByRole('button', { name: 'SAVE MANUAL READING' }).click();
}

async function fillQuoteOption(
  page: Page,
  position: 1 | 2 | 3,
  lines: { desc: string; dollars: string }[],
) {
  const section = page.locator('section', { has: page.getByLabel(`Option ${position} name`) });
  for (let i = 0; i < lines.length; i += 1) {
    const row = section.locator('tbody tr').nth(i);
    await row.locator('td').nth(0).locator('input').last().fill(lines[i].desc);
    await row.locator('td').nth(2).locator('input[type="number"]').fill(lines[i].dollars);
    if (i < lines.length - 1) {
      await section.getByRole('button', { name: 'Add line item' }).click();
    }
  }
  await section.getByRole('button', { name: /Save option|Update option/ }).click();
  await expect(section.getByRole('button', { name: 'Update option' })).toBeVisible({
    timeout: 30_000,
  });
}

test('fictional job from new lead through office, field tech, and customer screens', async ({
  page,
  browser,
}) => {
  const complaint = 'No cooling, warm air from vents';
  const streetAddress = `${1420 + (stamp % 80)} Palm Harbor Way`;

  await demoLogin(page, 'owner', '/office/leads');
  await expect(page.getByRole('heading', { name: 'Leads' })).toBeVisible();
  await expect(page.getByText('Suite request failed')).not.toBeVisible();
  await page.getByTestId('create-lead-open').click();
  await expect(page.getByTestId('create-lead-form')).toBeVisible({ timeout: 30_000 });
  const leadSource = `Playwright office ${stamp}`;
  await page.getByLabel('Source').fill(leadSource);
  await page.getByLabel('First name').fill('Jordan');
  await page.getByLabel('Last name').fill('Mercer');
  await page.getByLabel('Phone').fill(`555-${String(stamp).slice(-4)}`);
  await page.getByLabel('Summary').fill(complaint);
  await page.getByRole('button', { name: 'Create lead' }).click();
  const leadCard = page.locator('li', { hasText: leadSource });
  await expect(leadCard).toBeVisible({ timeout: 30_000 });
  await leadCard.getByRole('button', { name: 'Convert to job' }).click();
  await leadCard.getByLabel('Phone (required if missing on lead)').fill(`555-${String(stamp).slice(-4)}`);
  await leadCard.getByLabel('Assigned technician').selectOption({ label: 'DEMO Technician' });
  await leadCard.getByLabel('Complaint').fill(complaint);
  await leadCard.getByLabel('Street').fill(streetAddress);
  await leadCard.getByLabel('City').fill('Sarasota');
  await leadCard.getByLabel('State').fill('FL');
  await leadCard.getByLabel('ZIP').fill('34236');
  const scheduled = new Date();
  scheduled.setDate(scheduled.getDate() + 1);
  scheduled.setHours(14, 30, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const scheduledLocal = `${scheduled.getFullYear()}-${pad(scheduled.getMonth() + 1)}-${pad(scheduled.getDate())}T${pad(scheduled.getHours())}:${pad(scheduled.getMinutes())}`;
  await leadCard.getByLabel('Scheduled start').fill(scheduledLocal);
  page.once('dialog', (dialog) => dialog.accept());
  await leadCard.getByRole('button', { name: 'Create customer & job' }).click();
  await page.waitForURL(/\/office\/jobs\//, { timeout: 30_000 });
  const jobUrl = page.url();
  const jobId = jobUrl.split('/').pop()!;

  await page.getByRole('button', { name: 'Status', exact: true }).click();
  await page.getByRole('button', { name: 'Add equipment & attach to job' }).click();
  await expect(page.getByText('Assigned technician')).toBeVisible();
  await page.getByLabel('Assigned technician').selectOption({ label: 'DEMO Technician' });
  await page.getByRole('button', { name: 'Save assignment' }).click();
  const dispatched = page.getByRole('button', { name: '→ Dispatched' });
  if (await dispatched.isVisible()) await dispatched.click();

  await page.goto(`${DEMO_BASE}/office`);
  await shot(page, 'office-dashboard', { width: 1280, height: 720 });
  const dashboardText = await page.locator('body').innerText();
  expect(dashboardText).toMatch(/New leads/i);
  expect(dashboardText).toMatch(/Open estimates, up to/i);

  await page.goto(`${DEMO_BASE}/office/calendar`);
  await shot(page, 'office-calendar', { width: 1280, height: 720 });

  await page.goto(jobUrl);
  await shot(page, 'office-job', { width: 1280, height: 720 });

  await page.getByRole('button', { name: 'Quote', exact: true }).click();
  await page.getByRole('button', { name: 'New quote' }).click();
  await expect(page.getByText('Quote #')).toBeVisible({ timeout: 30_000 });

  await page.getByLabel('Option 1 name').fill('Good');
  await fillQuoteOption(page, 1, [
    { desc: 'DEMO capacitor', dollars: '150' },
    { desc: 'DEMO labor', dollars: '89' },
  ]);
  await page.getByLabel('Option 2 name').fill('Better');
  await fillQuoteOption(page, 2, [
    { desc: 'DEMO upgrade board', dollars: '220' },
    { desc: 'DEMO labor', dollars: '120' },
  ]);
  await page.getByLabel('Option 3 name').fill('Best');
  await fillQuoteOption(page, 3, [
    { desc: 'DEMO full compressor', dollars: '450' },
    { desc: 'DEMO labor', dollars: '200' },
    { desc: 'DEMO refrigerant', dollars: '75' },
  ]);
  await page.getByRole('button', { name: 'Mark presented to customer' }).click();
  await shot(page, 'office-quote-form', { width: 1280, height: 720 });

  await page.getByRole('button', { name: 'Customer approval link' }).click();
  const approvalCopy = await page
    .getByText(/Copied approval URL:/)
    .textContent({ timeout: 15_000 });
  const approvalUrl = approvalCopy?.match(/https?:\/\/[^\s]+/)?.[0];
  expect(approvalUrl).toBeTruthy();

  const ownerPage = page;
  const techContext = await browser.newContext();
  const techPage = await techContext.newPage();
  await demoLogin(techPage, 'tech', '/field-tech');
  const techJobBtn = techPage.locator('button.imp-job-btn', { hasText: 'Jordan Mercer' }).filter({
    hasText: complaint,
  });
  await expect(techJobBtn).toBeVisible({ timeout: 30_000 });
  await techJobBtn.click();
  await shot(techPage, 'fieldtech-job', { width: 390, height: 844 });

  await techPage.getByRole('button', { name: 'TOOLS', exact: true }).click();
  await saveManualReading(techPage, 'Suction pressure', '95');
  await saveManualReading(techPage, 'Liquid pressure', '310');
  await saveManualReading(techPage, 'Suction line temp', '45');
  await saveManualReading(techPage, 'Liquid line temp', '98');
  await saveManualReading(techPage, 'Return dry bulb', '78');
  await saveManualReading(techPage, 'Supply dry bulb', '72');
  await techPage.getByRole('button', { name: 'MORE', exact: true }).click();
  await techPage.getByRole('button', { name: 'REPAIR', exact: true }).click();
  await shot(techPage, 'fieldtech-readings', { width: 390, height: 844 });
  await techPage.getByRole('button', { name: /Capture before repair/i }).click();
  await expect(techPage.getByText(/Before-repair readings synced/i)).toBeVisible({
    timeout: 30_000,
  });

  const customerContext = await browser.newContext();
  const customerPage = await customerContext.newPage();
  await customerPage.goto(approvalUrl!);
  await expect(customerPage.getByText('Quote #')).toBeVisible();
  await shot(customerPage, 'customer-approval-390', { width: 390, height: 844 });
  await shot(customerPage, 'customer-approval-1280', { width: 1280, height: 720 });
  await customerPage.getByRole('radio').first().check();
  await customerPage.getByLabel('Printed name').fill('E2E Customer Signer');
  const canvas = customerPage.locator('canvas');
  const box = await canvas.boundingBox();
  if (box) {
    await customerPage.mouse.move(box.x + 20, box.y + 40);
    await customerPage.mouse.down();
    await customerPage.mouse.move(box.x + 120, box.y + 80);
    await customerPage.mouse.up();
  }
  await customerPage.getByRole('button', { name: 'Approve selected option' }).click();
  await expect(customerPage.getByText('Thank you')).toBeVisible({ timeout: 30_000 });

  await techPage.getByRole('button', { name: 'MORE', exact: true }).click();
  await techPage.getByRole('button', { name: 'QUOTE', exact: true }).click();
  await expect(techPage.getByText('Loading quote…')).not.toBeVisible({ timeout: 60_000 });
  await expect(techPage.getByText('E2E Customer Signer')).toBeVisible({ timeout: 60_000 });
  await shot(techPage, 'fieldtech-quote-signature', { width: 390, height: 844 });

  await techPage.getByRole('button', { name: 'TOOLS', exact: true }).click();
  await saveManualReading(techPage, 'Suction pressure', '118');
  await saveManualReading(techPage, 'Liquid pressure', '350');
  await saveManualReading(techPage, 'Suction line temp', '50');
  await saveManualReading(techPage, 'Liquid line temp', '96');
  await saveManualReading(techPage, 'Return dry bulb', '78');
  await saveManualReading(techPage, 'Supply dry bulb', '61');
  await techPage.getByRole('button', { name: 'MORE', exact: true }).click();
  await techPage.getByRole('button', { name: 'REPAIR', exact: true }).click();
  await techPage.getByRole('button', { name: /Capture after repair/i }).click();
  await techPage.getByRole('heading', { name: 'BEFORE / AFTER REPAIR' }).scrollIntoViewIfNeeded();
  await expect(techPage.locator('.imp-compare tbody tr').first()).toBeVisible({ timeout: 15_000 });
  const compareTable = techPage.locator('.imp-compare');
  await compareTable.scrollIntoViewIfNeeded();
  await expect(compareTable.getByText('Superheat')).toBeVisible();
  await shot(techPage, 'fieldtech-before-after-table', { width: 390, height: 844 });
  await expect(techPage.getByText(/After-repair readings synced/i)).toBeVisible({
    timeout: 30_000,
  });
  await techPage.getByRole('button', { name: 'SAVE REPAIR' }).click();
  await techPage.locator('.imp-subnav').getByRole('button', { name: 'REPORT', exact: true }).click();
  await techPage.getByRole('button', { name: 'GENERATE SERVICE REPORT' }).click();
  await expect(techPage.locator('#closeout pre')).not.toContainText(
    'Generate a report from finalized information.',
    { timeout: 30_000 },
  );
  await expect(techPage.getByRole('button', { name: 'REVIEW REPORT' })).toBeEnabled({
    timeout: 30_000,
  });
  await techPage.getByRole('button', { name: 'REVIEW REPORT' }).click();
  await expect(techPage.getByText('Reviewed by technician.')).toBeVisible();
  const closeoutChecks = techPage.locator('#closeout input[type=checkbox]');
  await expect(closeoutChecks).toHaveCount(4);
  for (let i = 0; i < 4; i += 1) {
    await closeoutChecks.nth(i).check({ force: true });
  }
  await expect(techPage.getByRole('button', { name: 'COMPLETE JOB' })).toBeEnabled({
    timeout: 30_000,
  });
  await techPage.getByRole('button', { name: 'COMPLETE JOB' }).click();
  await expect(techPage.getByText('Report finalized and job completed.')).toBeVisible({
    timeout: 30_000,
  });

  await demoLogin(ownerPage, 'owner', `/office/jobs/${jobId}`);
  await ownerPage.getByRole('button', { name: 'Quote', exact: true }).click();
  await expect(ownerPage.getByText('finalized')).toBeVisible();
  await expect(ownerPage.getByLabel('Option 1 name')).toBeDisabled();
  await ownerPage.getByRole('button', { name: 'Create invoice' }).click();
  await expect(ownerPage.getByText('Invoice not created yet')).not.toBeVisible({ timeout: 30_000 });
  await expect(ownerPage.getByText(/Total:/)).toBeVisible({ timeout: 30_000 });
  await shot(ownerPage, 'office-invoice', { width: 1280, height: 720 });

  const invoiceBody = await ownerPage.locator('body').innerText();
  expect(invoiceBody).toMatch(/Total:\s*\$[\d,]+\.\d{2}/);

  await ownerPage.getByRole('button', { name: 'Mark as sent' }).click();
  await expect(ownerPage.getByText('Mark the invoice as sent before recording payment.')).not.toBeVisible({
    timeout: 30_000,
  });

  const tzContext = await browser.newContext({ timezoneId: 'America/Los_Angeles' });
  const tzPage = await tzContext.newPage();
  await demoLogin(tzPage, 'owner', `/office/jobs/${jobId}`);
  await tzPage.getByRole('button', { name: 'Readings', exact: true }).click();
  await expect(tzPage.getByText(/Refrigerant R-410A/i).first()).toBeVisible({ timeout: 30_000 });
  const readingsText = await tzPage.locator('body').innerText();
  const wall = (tz: string) =>
    new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  const easternWall = wall('America/New_York');
  const laWall = wall('America/Los_Angeles');
  expect(readingsText).toContain(easternWall);
  if (easternWall !== laWall) {
    expect(readingsText).not.toContain(laWall);
  }
  await shot(tzPage, 'office-job-readings', { width: 1280, height: 720 });
  await tzContext.close();

  await ownerPage.getByRole('button', { name: 'Readings', exact: true }).click();
  await expect(ownerPage.getByText('95', { exact: false }).first()).toBeVisible({ timeout: 30_000 });

  await ownerPage.getByRole('button', { name: 'Invoice', exact: true }).click();

  await ownerPage.getByLabel('Amount (USD)').fill('50.00');
  await ownerPage.getByRole('button', { name: 'Record payment' }).click();
  await expect(ownerPage.locator('body')).toContainText('Paid: $50.00', { timeout: 30_000 });
  let invoiceBodyAfterPartial = await ownerPage.locator('body').innerText();
  expect(invoiceBodyAfterPartial).toMatch(/Paid: \$50\.00/);
  expect(invoiceBodyAfterPartial).toMatch(/Balance due on invoice #/i);

  const balanceAfterPartial = invoiceBodyAfterPartial.match(
    /Balance due on invoice[^\n]*—\s*(\$[\d,]+\.\d{2})/,
  )?.[1];
  expect(balanceAfterPartial).toBeTruthy();
  await ownerPage.getByRole('button', { name: 'Record payment' }).click();
  await expect(ownerPage.locator('body')).not.toContainText(balanceAfterPartial!, {
    timeout: 30_000,
  });
  invoiceBodyAfterPartial = await ownerPage.locator('body').innerText();
  expect(invoiceBodyAfterPartial).toMatch(/Paid: \$255\.73/);
  await shot(ownerPage, 'office-invoice-paid', { width: 1280, height: 720 });

  await ownerPage.getByRole('button', { name: 'Report', exact: true }).click();
  await ownerPage.locator('#report-summary').fill('DEMO — system cooling restored after fictional repair.');
  await ownerPage.getByRole('button', { name: 'Finalize' }).click();
  await ownerPage.getByRole('button', { name: 'Share link' }).click();
  const reportCopy = await ownerPage.getByText(/Copied:/).textContent({ timeout: 15_000 });
  const reportUrl = reportCopy?.match(/https?:\/\/[^\s]+/)?.[0];
  expect(reportUrl).toBeTruthy();

  const reportPage = await customerContext.newPage();
  await reportPage.goto(reportUrl!);
  await expect(reportPage.getByText(/Loading report/i)).not.toBeVisible({ timeout: 60_000 });
  await expect(reportPage.getByText(/Before repair/i)).toBeVisible({ timeout: 60_000 });
  await shot(reportPage, 'customer-report-390', { width: 390, height: 844 });
  await shot(reportPage, 'customer-report-1280', { width: 1280, height: 720 });
  const reportText = await reportPage.locator('body').innerText();
  expect(reportText).toMatch(/Before repair|Before-repair/i);
  expect(reportText).toMatch(/After repair|After-repair/i);
  expect(reportText).toMatch(/95\s*psig/i);
  expect(reportText).toMatch(/118\s*psig/i);
  expect(reportText).toMatch(/350\s*psig/i);
  expect(reportText).toMatch(/96\s*°F|96\s*F/i);
  const afterRepairSection = reportText.split(/After repair/i)[1] ?? '';
  expect(afterRepairSection).toMatch(/Subcooling/i);
  expect(afterRepairSection).toMatch(/\bOK\b/);
  expect(afterRepairSection).not.toMatch(/Subcooling[\s\S]{0,120}\bHigh\b/i);
  expect(reportText).not.toMatch(/calc coolprop/i);

  await techContext.close();
  await customerContext.close();

  expect(jobId.length).toBeGreaterThan(4);
});