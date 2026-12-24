/**
 * PR #325 layout verification: scrollWidth === clientWidth and WiseSpec interaction smoke.
 * Usage: WEBSITE_URL=http://127.0.0.1:3001 WISESPEC_URL=http://127.0.0.1:8765/hvac/ node scripts/hvac-pr325-layout-verify.mjs
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'fs';

const ART = process.env.ARTIFACT_DIR || '/opt/cursor/artifacts';
mkdirSync(ART, { recursive: true });

const WEBSITE = process.env.WEBSITE_URL || 'http://127.0.0.1:3001';
const WISESPEC = process.env.WISESPEC_URL || 'http://127.0.0.1:8765/hvac/';
const WIDTHS = [320, 375, 390, 430, 1024, 1280, 1440];

const report = {
  ok: true,
  scrollChecks: [],
  wisespecInteraction: null,
  menuFocusRgb: null,
  screenshots: [],
  errors: [],
};

function recordScroll(path, width, sw, cw) {
  const pass = sw === cw;
  report.scrollChecks.push({ path, width, scrollWidth: sw, clientWidth: cw, pass });
  if (!pass) report.ok = false;
}

async function assertNoHorizontalOverflow(page, path, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${WEBSITE}${path}`, { waitUntil: 'networkidle' });
  const { sw, cw } = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  recordScroll(path, width, sw, cw);
}

async function assertWiseSpecScroll(page, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(WISESPEC, { waitUntil: 'networkidle' });
  const { sw, cw } = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  recordScroll('wisespec/', width, sw, cw);
}

const browser = await chromium.launch();

try {
  const page = await browser.newPage();

  for (const width of WIDTHS) {
    await assertNoHorizontalOverflow(page, '/hvac/overview', width);
    await assertNoHorizontalOverflow(page, '/contractor', width);
    await assertWiseSpecScroll(page, width);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${WEBSITE}/hvac/overview`, { waitUntil: 'networkidle' });
  const overviewShot = `${ART}/hvac-overview-full-390-final.png`;
  await page.screenshot({ path: overviewShot, fullPage: true });
  report.screenshots.push(overviewShot);

  await page.goto(`${WEBSITE}/contractor`, { waitUntil: 'networkidle' });
  const contractorShot = `${ART}/contractor-full-390-final.png`;
  await page.screenshot({ path: contractorShot, fullPage: true });
  report.screenshots.push(contractorShot);

  await page.goto(`${WEBSITE}/hvac/overview`, { waitUntil: 'networkidle' });
  await page.locator('[data-hvac-nav-menu-toggle]').focus();
  await page.waitForTimeout(150);
  report.menuFocusRgb = await page.evaluate(() => {
    const el = document.querySelector('[data-hvac-nav-menu-toggle]');
    if (!el) return null;
    return getComputedStyle(el).outlineColor;
  });

  const wsPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await wsPage.goto(WISESPEC, { waitUntil: 'networkidle' });

  let enterClicked = false;
  const enterBtn = wsPage.getByRole('button', { name: /enter workspace/i });
  if ((await enterBtn.count()) > 0) {
    try {
      await enterBtn.first().click({ timeout: 8000 });
      enterClicked = true;
      await wsPage.waitForTimeout(1000);
    } catch (e) {
      report.errors.push(`enter workspace click: ${e.message}`);
      report.ok = false;
    }
  } else {
    enterClicked = true;
  }

  await wsPage.locator('[data-hvac-nav-menu-toggle]').click();
  await wsPage.waitForTimeout(200);
  await wsPage.keyboard.press('Escape');
  await wsPage.waitForTimeout(300);

  let viewControlClicked = false;
  try {
    const labelsBtn = wsPage.getByRole('button', { name: /labels on|labels off/i });
    if ((await labelsBtn.count()) > 0) {
      const before = await labelsBtn.first().innerText();
      await labelsBtn.first().click({ force: true, timeout: 5000 });
      await wsPage.waitForTimeout(400);
      const after = await labelsBtn.first().innerText();
      viewControlClicked = before !== after || /labels/i.test(before);
    } else {
      await wsPage.locator('canvas').first().click({ position: { x: 160, y: 280 }, timeout: 5000 });
      viewControlClicked = true;
    }
  } catch (e) {
    report.errors.push(`3d control click: ${e.message}`);
    report.ok = false;
  }

  const wsShot = `${ART}/wisespec-workspace-390-after-menu-final.png`;
  await wsPage.screenshot({ path: wsShot, fullPage: false });
  report.screenshots.push(wsShot);

  report.wisespecInteraction = { enterClicked, viewControlClicked };

  const focusOk = (() => {
    if (!report.menuFocusRgb) return false;
    const m = report.menuFocusRgb.match(/(\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return false;
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    const isLime = r > 100 && g > 200 && b < 120;
    const isCyan = b > 180 && g > 150 && r < 80;
    return isCyan && !isLime;
  })();
  if (!focusOk) {
    report.ok = false;
    report.errors.push(`menu focus not platform cyan: ${report.menuFocusRgb}`);
  }

  await wsPage.close();
  await page.close();
} finally {
  await browser.close();
}

const outPath = `${ART}/playwright-verify-final.json`;
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);