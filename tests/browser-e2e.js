import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import axe from 'axe-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const artifactDir =
  'C:/Users/ezhaa/.gemini/antigravity/brain/1b016509-5972-439d-988b-1e756cf2d5ae/scratch';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glsl': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(distDir, reqPath === '/' ? 'index.html' : reqPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function findBrowserExecutable() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome or Edge executable found for Playwright.');
}

async function run() {
  fs.mkdirSync(artifactDir, { recursive: true });
  const { server, url } = await startServer();
  const browser = await chromium.launch({
    executablePath: findBrowserExecutable(),
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });

  const viewports = [
    { name: 'mobile-360', width: 360, height: 800 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'laptop-1024', width: 1024, height: 768 },
    { name: 'desktop-1440', width: 1440, height: 900 },
    { name: 'wide-1920', width: 1920, height: 1080 }
  ];

  const consoleErrors = [];
  const failedRequests = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
      if (msg.type() === 'warning') console.log('[BROWSER WARN]', msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('requestfailed', (req) => failedRequests.push(`${req.url()} (${req.failure()?.errorText})`));

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('#webglStage canvas', { timeout: 8000 });
    await page.waitForTimeout(1600);

    // Ensure loader dismissed & hero visible
    const h1Visible = await page.locator('h1.hero__headline').isVisible();
    assert.ok(h1Visible, 'Hero H1 should be visible');

    // Check WebGL canvas mounted and separated Skills, Internship + Education sections exist
    const canvasCount = await page.locator('#webglStage canvas').count();
    assert.equal(canvasCount, 1, 'Expected persistent WebGL canvas to mount');
    assert.equal(await page.locator('#skills').count(), 1, 'Expected dedicated #skills section');
    assert.equal(await page.locator('#internship').count(), 1, 'Expected dedicated #internship section');
    assert.equal(await page.locator('#education').count(), 1, 'Expected dedicated #education section');

    // Verify all 41 skills rendered and interactive Skills filter works
    assert.equal(await page.locator('.skill-crystal-tile').count(), 41, 'Expected 41 skills in dedicated Skills grid');
    await page.locator('[data-skill-filter="data"]').click();
    const visibleDataSkills = await page.locator('.skill-crystal-tile:not(.is-hidden)').count();
    assert.equal(visibleDataSkills, 12, `Expected 12 Data & BI skills, got ${visibleDataSkills}`);
    await page.locator('[data-skill-filter="all"]').click();

    // Simulate cursor hover sweep over hero granular sand portrait
    const heroBox = await page.locator('#heroPortraitAnchor').boundingBox();
    if (heroBox) {
      await page.mouse.move(heroBox.x + heroBox.width * 0.35, heroBox.y + heroBox.height * 0.55);
      await page.waitForTimeout(120);
      await page.mouse.move(heroBox.x + heroBox.width * 0.65, heroBox.y + heroBox.height * 0.45);
      await page.waitForTimeout(150);
    }

    // Test Certifications Grid filter interaction
    await page.locator('[data-cert-filter="data"]').click();
    const visibleDataCerts = await page.locator('.cert-grid-item:not(.is-hidden)').count();
    assert.equal(visibleDataCerts, 3, `Expected 3 Data & BI certifications, got ${visibleDataCerts}`);
    await page.locator('[data-cert-filter="all"]').click();
    const visibleAllCerts = await page.locator('.cert-grid-item:not(.is-hidden)').count();
    assert.equal(visibleAllCerts, 11, `Expected 11 total certifications, got ${visibleAllCerts}`);

    // Test copy email button
    await page.locator('#copyEmailBtn').click();
    await page.waitForTimeout(800);
    const toastVisible = await page.locator('#copyToast').evaluate((el) => el.classList.contains('is-visible'));
    assert.ok(toastVisible, 'Copy email toast did not appear');

    // Run axe-core accessibility audit on desktop after motion settles
    await page.waitForTimeout(600);
    await page.addScriptTag({ content: axe.source });
    const axeResults = await page.evaluate(async () => {
      return window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }
      });
    });

    const criticalViolations = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    if (criticalViolations.length > 0) {
      console.error('Accessibility violations:', JSON.stringify(criticalViolations, null, 2));
    }
    assert.equal(criticalViolations.length, 0, 'Critical/serious axe-core violations detected');

    // Scroll down to Contact, then scroll UP back to Hero to verify bidirectional mesh travel
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await page.waitForTimeout(550);
    await page.screenshot({
      path: path.join(artifactDir, 'contact-mesh-1440.png'),
      fullPage: false
    });

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1000);

    // Test all viewports for horizontal overflow & capture representative screenshots
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      assert.equal(overflow, false, `Horizontal overflow detected at viewport ${vp.name}`);

      if (vp.name === 'desktop-1440' || vp.name === 'mobile-390') {
        await page.screenshot({
          path: path.join(artifactDir, `hero-${vp.name}.png`),
          fullPage: false
        });
      }
    }

    // Scroll to Skills Grid & Certifications Grid at 1440px and capture screenshots
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#skills').scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.screenshot({
      path: path.join(artifactDir, 'skills-grid-1440.png'),
      fullPage: false
    });

    await page.evaluate(() => {
      const edu = document.getElementById('education');
      if (edu) window.scrollTo({ top: Math.max(0, edu.offsetTop - 90), behavior: 'instant' });
    });
    await page.waitForTimeout(550);
    await page.screenshot({
      path: path.join(artifactDir, 'education-1440.png'),
      fullPage: false
    });

    await page.locator('#certifications').scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.screenshot({
      path: path.join(artifactDir, 'certifications-grid-1440.png'),
      fullPage: false
    });

    // Test mobile crystal hamburger menu morph open, Escape close, & section navigation at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(250);
    await page.locator('#navToggle').click();
    await page.waitForFunction(() => document.getElementById('mobileDrawer')?.classList.contains('is-open'), null, { timeout: 2500 });
    await page.waitForTimeout(350);
    const drawerOpen = await page.locator('#mobileDrawer').evaluate((el) => el.classList.contains('is-open'));
    assert.ok(drawerOpen, 'Mobile crystal drawer should open on hamburger tap');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('mobileDrawer')?.classList.contains('is-open'), null, { timeout: 2500 });
    const drawerClosed = await page.locator('#mobileDrawer').evaluate((el) => !el.classList.contains('is-open'));
    assert.ok(drawerClosed, 'Mobile crystal drawer should close on Escape');

    await page.locator('#navToggle').click();
    await page.waitForFunction(() => document.getElementById('mobileDrawer')?.classList.contains('is-open'), null, { timeout: 2500 });
    await page.waitForTimeout(350);
    await page.locator('#mobileDrawer a[href="#education"]').click();
    await page.waitForFunction(() => !document.getElementById('mobileDrawer')?.classList.contains('is-open'), null, { timeout: 2500 });
    await page.waitForFunction(() => window.scrollY > 500, null, { timeout: 3000 });
    const drawerClosedAfterLink = await page.locator('#mobileDrawer').evaluate((el) => !el.classList.contains('is-open'));
    assert.ok(drawerClosedAfterLink, 'Mobile crystal drawer should close after selecting a section link');
    const scrolledY = await page.evaluate(() => window.scrollY);
    assert.ok(scrolledY > 500, `Expected mobile hamburger link to scroll to #education, got scrollY=${scrolledY}`);

    // Test navigating to a static project case study page (via link to trigger GLSL transition!)
    await page.locator('.project-band a[href*="crm-donor-analytics-dashboard.html"]').first().click();
    await page.waitForURL('**/projects/crm-donor-analytics-dashboard.html', { timeout: 5000 });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);
    const caseTitle = await page.locator('h1').textContent();
    assert.ok(caseTitle?.includes('CRM Donor Analytics Dashboard'), 'Case study page did not render');
    const subpageCanvasCount = await page.locator('#webglStage canvas').count();
    assert.equal(subpageCanvasCount, 1, 'Expected computational WebGL background on subpage');

    assert.equal(consoleErrors.length, 0, `Console errors detected: ${consoleErrors.join('; ')}`);
    assert.equal(failedRequests.length, 0, `Failed requests detected: ${failedRequests.join('; ')}`);

    console.log(
      `Browser E2E & axe-core verification passed across ${viewports.length} viewports (0 console errors, 0 failed requests, 0 serious/critical a11y issues).`
    );
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
