import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createSkillSwapServer } from '../server.mjs';

const args = process.argv.slice(2);
const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const require = createRequire(option('--deps') ? resolve(option('--deps'), '__browser_loader.cjs') : import.meta.url);
const { chromium } = require('playwright');
const out = resolve(option('--output') || fileURLToPath(new URL('../data/browser-check/', import.meta.url))) + '/';
mkdirSync(out, { recursive: true });
const app = createSkillSwapServer({});
app.listen(0, '127.0.0.1');
await once(app, 'listening');
const base = `http://127.0.0.1:${app.address().port}`;
let browser;
try {
  browser = await chromium.launch({ executablePath: option('--chrome') || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 940 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.getByText('Get started with JavaScript', { exact: true }).waitFor();
  assert.equal(await page.locator('.offer-card').count(), 4);
  await page.screenshot({ path: `${out}explore.png`, fullPage: true });
  await page.getByRole('searchbox').fill('javascript');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByText('1 offer', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Request a session' }).click();
  const [start, end] = await page.evaluate(() => {
    const formatLocal = ms => {
      const date = new Date(ms);
      return new Date(ms - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    };
    return [formatLocal(Date.now() + 172800000), formatLocal(Date.now() + 176400000)];
  });
  await page.getByLabel('Start', { exact: true }).fill(start);
  await page.getByLabel('End', { exact: true }).fill(end);
  await page.getByLabel('Meeting place').fill('Campus library');
  await page.getByRole('button', { name: 'Send request' }).click();
  await page.getByText('Request sent to Dren.').waitFor();
  await page.locator('#sessions').getByText('Pending', { exact: true }).waitFor();
  assert.deepEqual(await page.locator('#session-summary strong').allTextContents(), ['1', '0', '0']);
  assert.equal(await page.getByRole('button', { name: 'Accept', exact: true }).count(), 0);

  await page.getByLabel('Demo student').selectOption({ label: 'Dren' });
  await page.getByRole('button', { name: 'Accept', exact: true }).waitFor();
  assert.equal(await page.locator('#inbox-badge').textContent(), '1');
  await page.getByRole('button', { name: 'Accept', exact: true }).click();
  await page.locator('#sessions').getByText('Accepted', { exact: true }).waitFor();
  assert.deepEqual(await page.locator('#session-summary strong').allTextContents(), ['0', '1', '0']);
  assert.equal(await page.locator('#inbox-badge').isHidden(), true);
  await page.screenshot({ path: `${out}dashboard.png`, fullPage: true });

  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Learning interests', { exact: true }).fill('SQL and public speaking');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await page.getByText('Learning interests: SQL and public speaking', { exact: true }).waitFor();

  await page.getByRole('button', { name: '+ New offer', exact: true }).click();
  await page.getByLabel('Skill title').fill('Practice SQL with Dren');
  await page.getByRole('dialog').getByLabel('Category').selectOption('Technology');
  await page.getByLabel('What can you teach?').fill('Learn more about joins.');
  await page.getByRole('button', { name: 'Publish offer' }).click();
  await page.locator('#my-offers').getByText('Practice SQL with Dren', { exact: true }).waitFor();
  await page.locator('#my-offers article').filter({ hasText: 'Practice SQL with Dren' }).getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('What can you teach?').fill('Practice SQL joins and grouping together.');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await page.getByText('Offer updated.', { exact: true }).waitFor();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#my-offers article').filter({ hasText: 'Practice SQL with Dren' }).getByRole('button', { name: 'Archive' }).click();
  await page.locator('#my-offers article').filter({ hasText: 'Practice SQL with Dren' }).getByText('Archived').waitFor();

  await page.reload();
  await page.getByRole('button', { name: 'My dashboard' }).click();
  await page.locator('#sessions').getByText('Accepted', { exact: true }).waitFor();

  // Another tab can see the same persisted sessions under a different selected student.
  const nora = await browser.newPage();
  await nora.goto(base);
  await nora.getByLabel('Demo student').selectOption({ label: 'Nora' });
  await nora.getByRole('button', { name: 'My dashboard' }).click();
  await nora.getByText('No sessions yet.', { exact: false }).waitFor();
  assert.deepEqual(await nora.locator('#session-summary strong').allTextContents(), ['0', '0', '0']);

  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Cancel session', exact: true }).click();
  await page.locator('#sessions').getByText('Cancelled', { exact: true }).waitFor();
  assert.deepEqual(await page.locator('#session-summary strong').allTextContents(), ['0', '0', '0']);

  const summaryOnly = await browser.newPage();
  await summaryOnly.goto(base);
  await summaryOnly.getByRole('heading', { name: 'Get started with JavaScript' }).waitFor();
  await summaryOnly.evaluate(async () => {
    const { SkillSwapView } = await import('/SkillSwapView.js');
    new SkillSwapView().renderSessionSummary({ summary: { pending: 4, accepted: 2, completed: 1, incomingPending: 3 } });
  });
  assert.deepEqual(await summaryOnly.locator('#session-summary strong').allTextContents(), ['4', '2', '1']);
  assert.equal(await summaryOnly.locator('#inbox-badge').textContent(), '3');
  await page.getByLabel('Demo student').selectOption({ label: 'Arta' });
  await page.getByRole('heading', { name: 'Arta’s dashboard' }).waitFor();
  await page.locator('#sessions').getByText('Cancelled', { exact: true }).waitFor();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto(base);
  await mobile.getByRole('heading', { name: 'Get started with JavaScript' }).waitFor();
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await mobile.screenshot({ path: `${out}mobile.png`, fullPage: true });
  const wrongServer = await browser.newPage();
  await wrongServer.route('**/api/demo', route => route.fulfill({
    status: 404, contentType: 'text/html', body: '<p>Cannot GET /api/demo</p>',
  }));
  await wrongServer.goto(base);
  await wrongServer.locator('#notice').getByText(/Live Server can show this page/).waitFor();
  assert.equal(await wrongServer.getByLabel('Demo student').isDisabled(), true);

  const storageBlocked = await browser.newPage();
  await storageBlocked.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', { configurable: true, get() {
      throw new DOMException('Storage is blocked', 'SecurityError');
    } });
  });
  await storageBlocked.goto(base);
  await storageBlocked.getByRole('heading', { name: 'Get started with JavaScript' }).waitFor();
  await storageBlocked.getByLabel('Demo student').selectOption({ label: 'Dren' });
  await storageBlocked.locator('article').filter({ hasText: 'Get started with JavaScript' }).getByText('Your offer').waitFor();
  assert.deepEqual(errors, []);
  console.log('Browser passed: booking workflow, mobile layout, wrong-server guidance, and blocked browser storage.');
} finally {
  await browser?.close();
  await new Promise(resolve => app.close(resolve));
}
