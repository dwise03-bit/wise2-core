/**
 * PR #325 layout verification: scrollWidth, tile text bounds, WiseSpec interaction.
 * Usage: WEBSITE_URL=http://127.0.0.1:3001 WISESPEC_URL=http://127.0.0.1:8765/hvac/ node scripts/hvac-pr325-layout-verify.mjs
 * (Playwright must be installed in the environment; e.g. run from /tmp after copying this file.)
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'fs';

const ART = process.env.ARTIFACT_DIR || '/opt/cursor/artifacts';
mkdirSync(ART, { recursive: true });

const WEBSITE = process.env.WEBSITE_URL || 'http://127.0.0.1:3001';
const WISESPEC = process.env.WISESPEC_URL || 'http://127.0.0.1:8765/hvac/';
const SCROLL_WIDTHS = [320, 375, 390, 430, 1024, 1280, 1440];
const TILE_WIDTHS = [320, 390, 768, 1024, 1280, 1440];
const CONTRACTOR_SHOT_WIDTHS = [390, 768, 1024, 1280];

const report = {
  ok: true,
  scrollChecks: [],
  tileChecks: [],
  wisespecInteraction: null,
  menuFocusRgb: null,
  screenshots: [],
  errors: [],
};

function fail(msg) {
  report.errors.push(msg);
  report.ok = false;
}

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

/** @param {import('playwright').Page} page */
async function assertTileLayouts(page, pagePath, width) {
  await page.setViewportSize({ width, height: 1200 });
  await page.goto(`${WEBSITE}${pagePath}`, { waitUntil: 'networkidle' });

  const grids = [
    { selector: '[data-layout-check="contractor-replaces-grid"]', page: '/contractor' },
    { selector: '[data-layout-check="contractor-integrations-grid"]', page: '/contractor' },
    { selector: '[data-layout-check="hvac-overview-metrics"]', page: '/hvac/overview' },
  ].filter((g) => g.page === pagePath);

  for (const { selector } of grids) {
    const result = await page.evaluate((gridSel) => {
      const pad = 2;
      const issues = [];
      const grid = document.querySelector(gridSel);
      if (!grid) {
        return { pass: false, issues: [{ type: 'missing-grid', gridSel }] };
      }

      const tiles = [...grid.querySelectorAll('[data-layout-tile]')];
      if (!tiles.length) {
        return { pass: false, issues: [{ type: 'no-tiles', gridSel }] };
      }

      const entries = tiles.map((tile) => {
        const texts = [...tile.querySelectorAll('p, span')].filter(
          (el) => el.textContent && el.textContent.trim().length > 0,
        );
        const labels = texts.length ? texts : [tile];
        const rects = labels.map((el) => {
          const tr = el.getBoundingClientRect();
          const gr = tile.getBoundingClientRect();
          if (el.scrollWidth > el.clientWidth + 1) {
            issues.push({
              type: 'text-scroll-overflow',
              text: el.textContent?.trim().slice(0, 40),
            });
          }
          if (
            tr.left < gr.left - pad ||
            tr.right > gr.right + pad ||
            tr.top < gr.top - pad ||
            tr.bottom > gr.bottom + pad
          ) {
            issues.push({
              type: 'outside-tile',
              text: el.textContent?.trim().slice(0, 40),
            });
          }
          return tr;
        });
        return { rects, tileRect: tile.getBoundingClientRect() };
      });

      for (let i = 0; i < entries.length - 1; i++) {
        const aRects = entries[i].rects;
        const bRects = entries[i + 1].rects;
        for (const a of aRects) {
          for (const b of bRects) {
            if (Math.abs(a.top - b.top) > 20) continue;
            const overlap = a.right > b.left + pad && a.left < b.right - pad;
            const verticalOverlap = a.bottom > b.top + pad && a.top < b.bottom - pad;
            if (overlap && verticalOverlap) {
              issues.push({ type: 'neighbor-label-overlap', index: i });
            }
          }
        }
      }

      return { pass: issues.length === 0, issues };
    }, selector);

    report.tileChecks.push({
      page: pagePath,
      width,
      grid: selector,
      pass: result.pass,
      issues: result.issues,
    });
    if (!result.pass) report.ok = false;
  }
}

const browser = await chromium.launch();

try {
  const page = await browser.newPage();

  for (const width of SCROLL_WIDTHS) {
    await assertNoHorizontalOverflow(page, '/hvac/overview', width);
    await assertNoHorizontalOverflow(page, '/contractor', width);
    await assertWiseSpecScroll(page, width);
  }

  for (const width of TILE_WIDTHS) {
    await assertTileLayouts(page, '/contractor', width);
    await assertTileLayouts(page, '/hvac/overview', width);
  }

  for (const width of CONTRACTOR_SHOT_WIDTHS) {
    await page.setViewportSize({ width, height: 1200 });
    await page.goto(`${WEBSITE}/contractor`, { waitUntil: 'networkidle' });
    const shot = `${ART}/contractor-full-${width}-final.png`;
    await page.screenshot({ path: shot, fullPage: true });
    report.screenshots.push(shot);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${WEBSITE}/hvac/overview`, { waitUntil: 'networkidle' });
  const overviewShot = `${ART}/hvac-overview-full-390-final.png`;
  await page.screenshot({ path: overviewShot, fullPage: true });
  report.screenshots.push(overviewShot);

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
      fail(`enter workspace click: ${e.message}`);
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
    fail(`3d control click: ${e.message}`);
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
  if (!focusOk) fail(`menu focus not platform cyan: ${report.menuFocusRgb}`);

  await wsPage.close();
  await page.close();
} finally {
  await browser.close();
}

const outPath = `${ART}/playwright-verify-final.json`;
writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);