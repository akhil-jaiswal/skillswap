import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

test.describe('SkillSwap GitHub Pages Static Mode E2E Verification', () => {
  test.skip(
    process.env.PLAYWRIGHT_STATIC_MODE !== '1',
    'Runs specifically under PLAYWRIGHT_STATIC_MODE=1 against built frontend/dist.'
  );

  let server: Server;
  let baseUrl = '';

  test.beforeAll(async () => {
    server = createServer((req, res) => {
      const requestUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(requestUrl.pathname);

      if (!pathname.startsWith('/skillswap')) {
        res.statusCode = 404;
        res.end('Not found outside /skillswap');
        return;
      }

      const relPath = pathname.slice('/skillswap'.length) || '/';
      const safeRel = relPath === '/' ? 'index.html' : relPath.replace(/^\/+/, '');
      const candidate = path.resolve(DIST_DIR, safeRel);

      if (candidate.startsWith(DIST_DIR) && existsSync(candidate) && statSync(candidate).isFile()) {
        const ext = path.extname(candidate);
        res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
        res.statusCode = 200;
        res.end(readFileSync(candidate));
        return;
      }

      // Mimic GitHub Pages serving custom 404.html for unmatched SPA subpaths
      const fallback404 = path.join(DIST_DIR, '404.html');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.statusCode = 404;
      res.end(readFileSync(fallback404));
    });

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}/skillswap/`;
        }
        resolve();
      });
    });
  });

  test.afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  test('runs complete offline SkillSwap lifecycle under /skillswap/ without Express/PostgreSQL', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    const failedAssetUrls: string[] = [];
    const forbiddenApiCalls: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore browser-logged 404 solely during explicit 404.html subpath redirect check if logged
        if (!text.includes('404 (Not Found)')) {
          consoleErrors.push(text);
        }
      }
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('request', (req) => {
      const url = req.url();
      if (url.includes('localhost:4000') || url.includes('/api/')) {
        forbiddenApiCalls.push(url);
      }
    });
    page.on('response', (res) => {
      const url = res.url();
      if (url.startsWith('http://127.0.0.1:') && !url.endsWith('/skillswap/marketplace')) {
        if (res.status() >= 400) {
          failedAssetUrls.push(`${res.status()} ${url}`);
        }
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(baseUrl, { waitUntil: 'networkidle' });

    // 1. Identity, Aurora visuals, 3 KPIs & SwapBot visible on first screen
    const rollBadge = page.getByTestId('roll-no-badge');
    await expect(rollBadge).toBeVisible();
    await expect(rollBadge).toHaveText(/Roll No:\s*2601010023/);
    await expect(page.getByTestId('ambient-scene')).toBeVisible();
    await expect(page.getByTestId('knowledge-universe')).toBeVisible();
    await expect(page.getByTestId('dash-metric-offers')).toHaveText('18');
    await expect(page.getByTestId('swapbot-launcher')).toBeVisible();

    // Verify SwapBot interactive cursor tracking and manual response
    await page.mouse.move(140, 140);
    await page.waitForTimeout(160);
    const pupilTransform = await page
      .getByTestId('swapbot-left-pupil')
      .evaluate((el) => el.style.transform);
    expect(pupilTransform).toContain('translate(');

    await page.getByTestId('swapbot-launcher').click();
    const panel = page.getByTestId('swapbot-panel');
    await expect(panel).toBeVisible();
    await panel.getByRole('button', { name: 'Show my current balance.' }).click();
    await expect(panel).toContainText('Maya Lin currently has 3 available credits');
    await page.getByRole('button', { name: 'Close SwapBot assistant' }).click();

    // 2. Marketplace & Session Booking -> Wallet Deduction -> Refresh Persistence
    await page.getByTestId('member-switcher-select').selectOption('member-sana');
    await page.getByTestId('nav-marketplace').click();
    expect(page.url()).toContain('/skillswap/#/marketplace');

    await page
      .getByTestId('offer-card-offer-frontend-web')
      .getByRole('button', { name: 'Book Session' })
      .click();
    await page.getByRole('button', { name: /Confirm & Escrow Credits/i }).click();
    await expect(page.getByTestId('confirmed-booking-id')).toBeVisible();
    await page.getByRole('button', { name: /View My Sessions/i }).click();

    await page.getByTestId('nav-wallet').click();
    expect(page.url()).toContain('/skillswap/#/wallet');
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('3');
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');

    // Reload browser at subpath hash URL -> state & active tab persist cleanly
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('3');

    // 3. Cancellation & Full Refund in My Sessions
    await page.getByTestId('nav-sessions').click();
    await page.getByRole('button', { name: /Cancel \(Refund 3 cr\)/i }).click();
    await page.getByRole('button', { name: 'Confirm Cancellation' }).click();
    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('10');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('0');

    // 4. Mentor Completion & Rating
    await page.getByTestId('member-switcher-select').selectOption('member-devon');
    await page.getByTestId('nav-mentor').click();
    const startedRow = page.getByTestId('mentor-booking-booking-started-recently');
    await startedRow.getByRole('button', { name: /Complete & Earn 2 cr/i }).click();
    await expect(page.getByTestId('leaderboard-row-member-devon')).toContainText('+2 cr');

    await page.getByTestId('member-switcher-select').selectOption('member-elena');
    await page.getByTestId('nav-sessions').click();
    const elenaCompleted = page.getByTestId('session-card-booking-started-recently');
    await elenaCompleted.getByRole('button', { name: 'Rate Mentor' }).click();
    await elenaCompleted.getByRole('radio', { name: 'Rate 5 out of 5' }).click();
    await elenaCompleted.getByLabel(/Review Comment/i).fill('Clear pivot table walkthrough!');
    await elenaCompleted.getByRole('button', { name: 'Submit Rating' }).click();
    await expect(page.getByText(/Mentor rating published/i)).toBeVisible();

    // 5. GitHub Pages 404.html direct subpath navigation recovery (/skillswap/marketplace)
    await page.goto(`${baseUrl}marketplace`, { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/skillswap\/#\/marketplace$/);
    await expect(page.getByTestId('offer-card-offer-frontend-web')).toBeVisible();

    // 6. Mobile responsiveness & top Roll No visibility
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(rollBadge).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);

    expect(forbiddenApiCalls).toEqual([]);
    expect(failedAssetUrls).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
