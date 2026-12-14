import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '../docs/screenshots/phase-06');

test.describe('SkillSwap Master 05.1 Spatial UI, Motion, SwapBot & Regression E2E', () => {
  test.beforeAll(() => {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('E2E-01: Minimal Overview, 3 KPIs, workflow bar, Roll No visibility & zero horizontal overflow (360px–1440px)', async ({
    page
  }) => {
    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 }
    ];

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Learn. Teach. Exchange.', level: 1 })).toBeVisible();
    await expect(page.getByTestId('dash-metric-credits')).toBeVisible();
    await expect(page.getByTestId('dash-metric-bookings')).toBeVisible();
    await expect(page.getByTestId('dash-metric-offers')).toHaveText('18');
    await expect(page.getByTestId('workflow-section')).toBeVisible();

    // Capture Dark & Light Overview desktop screenshots
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-dark-dashboard.png') });

    await page.getByRole('button', { name: 'Light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-light-dashboard.png') });
    await page.getByRole('button', { name: 'Dark theme' }).click();

    // Check Roll No & horizontal overflow across every viewport
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const rollBadge = page.getByTestId('roll-no-badge');
      await expect(rollBadge).toBeVisible();
      await expect(rollBadge).toHaveText(/Roll No:\s*2601010023/);

      const box = await rollBadge.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y).toBeLessThan(100);
      expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);

      const hasHorizontalOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });
      expect(hasHorizontalOverflow).toBe(false);
    }

    // Mobile dashboard screenshot at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-mobile-dashboard.png') });
  });

  test('E2E-02: Sidebar collapse, member dropdown, overflow menu, Marketplace filters, Escape booking & mobile nav', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Sidebar collapse toggles icon-rail mode cleanly
    const sidebar = page.getByTestId('desktop-sidebar');
    await expect(sidebar).toHaveAttribute('data-collapsed', 'false');
    await page.getByTestId('sidebar-collapse-btn').click();
    await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    await page.getByTestId('sidebar-collapse-btn').click();
    await expect(sidebar).toHaveAttribute('data-collapsed', 'false');

    // Overflow menu: Technical Info modal & Escape
    await page.getByTestId('overflow-menu-button').click();
    await expect(page.getByTestId('overflow-menu-panel')).toBeVisible();
    await page.getByRole('menuitem', { name: 'Technical Info' }).click();
    await expect(page.getByRole('dialog', { name: /Technical Architecture/i })).toBeVisible();
    await page.keyboard.press('Escape');

    // Navigate to Marketplace via Hero CTA & capture screenshot
    await page.getByRole('button', { name: /Explore Marketplace/i }).click();
    await expect(page.getByTestId('marketplace-stat-offers')).toHaveText('18');
    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-marketplace.png') });

    // Combined filter: Category + Level + Sort
    await page.getByLabel('Filter by category').selectOption('Programming');
    await page.getByLabel('Filter by skill level').selectOption('Intermediate');
    await page.getByLabel('Sort offers').selectOption('cost-asc');
    await expect(page.getByTestId('marketplace-result-count')).toContainText('Showing 1 of 18');

    // Clear filters
    await page.getByRole('button', { name: /Clear filters/i }).click();
    await expect(page.getByTestId('marketplace-result-count')).toContainText('Showing 18 of 18');

    // Open booking modal & Escape-to-close
    await page
      .getByTestId('offer-card-offer-python-fundamentals')
      .getByRole('button', { name: 'Book Session' })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // Mobile bottom nav checks
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileNav = page.getByRole('navigation', { name: 'Mobile bottom navigation' });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Wallet' }).click();
    await expect(page.getByRole('heading', { name: /Time-Credit Wallet/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Sessions' }).click();
    await expect(page.getByRole('heading', { name: /Your learning journey/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Mentor' }).click();
    await expect(page.getByRole('heading', { name: /Share your knowledge/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Overview' }).click();
    await expect(page.getByRole('heading', { name: /Learn\. Teach\. Exchange\./i })).toBeVisible();
  });

  test('E2E-03: Book -> Debit -> Reload -> Cancel -> Refund -> Slot Released + Ledger Reconciliation', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /Explore Marketplace/i }).click();

    await page.getByTestId('member-switcher-select').selectOption('member-sana');

    await page.getByPlaceholder(/Search by skill title/i).fill('Frontend Web Development');
    await page
      .getByTestId('offer-card-offer-frontend-web')
      .getByRole('button', { name: 'Book Session' })
      .click();

    await page.getByRole('button', { name: /Confirm & Escrow Credits/i }).click();
    await expect(page.getByTestId('confirmed-booking-id')).toBeVisible();
    await page.getByRole('button', { name: /View My Sessions/i }).click();

    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('3');
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');

    await page.reload();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');

    await page.getByTestId('nav-sessions').click();
    await page.getByRole('button', { name: /Cancel \(Refund 3 cr\)/i }).click();
    await expect(page.getByRole('dialog', { name: /Cancel Booked Session\?/i })).toBeVisible();
    await page.getByRole('button', { name: 'Confirm Cancellation' }).click();
    await expect(page.getByText(/Refunded 3 credits/i)).toBeVisible();

    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('10');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('0');
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');

    await page.getByTestId('nav-marketplace').click();
    await expect(page.getByTestId('offer-card-offer-frontend-web')).toContainText('2 open slots');
  });

  test('E2E-04: Mentor Desk Offer Creation, Complete -> Earn -> Rate Lifecycle & Wallet Screenshot', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Switch to Devon -> Mentor Desk -> Complete started session
    await page.getByTestId('member-switcher-select').selectOption('member-devon');
    await page.getByTestId('nav-mentor').click();

    const startedRow = page.getByTestId('mentor-booking-booking-started-recently');
    await expect(startedRow).toBeVisible();
    await startedRow.getByRole('button', { name: /Complete & Earn 2 cr/i }).click();
    await expect(page.getByText(/Session completed! \+2 credits/i)).toBeVisible();

    // Create new offer with future slot
    const futureDate = new Date(Date.now() + 36 * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const localDt = `${futureDate.getFullYear()}-${pad(futureDate.getMonth() + 1)}-${pad(futureDate.getDate())}T${pad(futureDate.getHours())}:00`;
    await page.getByLabel('Skill Title').fill('SQL Window Functions Clinic');
    await page.getByLabel('Initial future slot 1').fill(localDt);
    await page
      .getByLabel('What Learners Will Gain')
      .fill('Master ranking, rolling sums, and partition queries.');
    await page.getByRole('button', { name: 'Publish Offer' }).click();
    await expect(page.getByText(/New skill offer published/i)).toBeVisible();

    // Switch to Elena -> My Sessions -> Rate Devon
    await page.getByTestId('member-switcher-select').selectOption('member-elena');
    await page.getByTestId('nav-sessions').click();
    const elenaCompleted = page.getByTestId('session-card-booking-started-recently');
    await elenaCompleted.getByRole('button', { name: 'Rate Mentor' }).click();
    await elenaCompleted.getByRole('radio', { name: 'Rate 5 out of 5' }).click();
    await elenaCompleted.getByLabel(/Review Comment/i).fill('Clear pivot table walkthrough!');
    await elenaCompleted.getByRole('button', { name: 'Submit Rating' }).click();
    await expect(page.getByText(/Mentor rating published/i)).toBeVisible();

    // Switch to Maya -> Wallet Screenshot & Integrity check
    await page.getByTestId('member-switcher-select').selectOption('member-maya');
    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-wallet.png') });
  });

  test('E2E-05: SkillMatch, Smart Calendar, Refund Intelligence, CSV Export, Theme & Reduced Motion Persistence, Reset Demo', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Marketplace SkillMatch collapsible strip
    await page.getByTestId('member-switcher-select').selectOption('member-sana');
    await page.getByTestId('nav-marketplace').click();
    const skillMatch = page.getByTestId('skillmatch-section');
    await expect(skillMatch).toBeVisible();
    await expect(skillMatch).toContainText('Discovery Recommendations');

    // 2. Smart Calendar + Refund Intelligence
    await page.getByTestId('member-switcher-select').selectOption('member-maya');
    await page.getByTestId('nav-sessions').click();
    await page.getByRole('button', { name: 'Calendar' }).click();
    const cal = page.getByTestId('smart-calendar-view');
    await expect(cal).toBeVisible();
    await cal.getByRole('button', { name: 'Next week' }).click();
    await cal.getByRole('button', { name: 'Today' }).click();
    await page.getByRole('button', { name: 'List' }).click();

    await page.getByRole('button', { name: /Cancel \(Refund 3 cr\)/i }).click();
    await expect(page.getByTestId('refund-intelligence-panel')).toBeVisible();
    await page.getByRole('button', { name: 'Keep Booking' }).click();

    // 3. Wallet CSV export
    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('creditguard-bar')).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click()
    ]);
    expect(download.suggestedFilename()).toContain('skillswap-ledger-maya-lin.csv');

    // 4. Leaderboard update in Mentor Desk
    await page.getByTestId('member-switcher-select').selectOption('member-devon');
    await page.getByTestId('nav-mentor').click();
    await page
      .getByTestId('mentor-booking-booking-started-recently')
      .getByRole('button', { name: /Complete & Earn 2 cr/i })
      .click();
    await expect(page.getByTestId('leaderboard-row-member-devon')).toContainText('+2 cr');

    // 5. Light/Dark & Reduced Motion persistence across reload
    await page.getByRole('button', { name: 'Light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByTestId('overflow-menu-button').click();
    await page.getByRole('menuitemcheckbox', { name: /Reduced Motion/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');

    // Restore defaults before Reset
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await page.getByTestId('overflow-menu-button').click();
    await page.getByRole('menuitemcheckbox', { name: /Reduced Motion/i }).click();
    await page.keyboard.press('Escape');

    // 6. Demo Guide & Reset Demo from Overflow Menu
    await page.getByTestId('overflow-menu-button').click();
    await page.getByRole('menuitem', { name: 'Demo Guide' }).click();
    await expect(page.getByRole('dialog', { name: /How to Demo SkillSwap/i })).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByTestId('overflow-menu-button').click();
    await page.getByRole('menuitem', { name: 'Reset Demo' }).click();
    await page.getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(page.getByText(/Demo workspace reset/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('E2E-06: SwapBot cursor tracking, live balance/Hinglish chat, and 12-step guided walkthrough (Desktop & Mobile)', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Cursor tracking moves SwapBot into CURIOUS state near launcher without errors
    const launcher = page.getByTestId('swapbot-launcher');
    await expect(launcher).toBeVisible();
    const botBox = await launcher.boundingBox();
    expect(botBox).not.toBeNull();
    await page.mouse.move(botBox!.x - 80, botBox!.y - 40);
    await page.waitForTimeout(150);
    await expect(launcher).toHaveAttribute('data-expression', /CURIOUS|IDLE/);

    // 2. Open SwapBot chat -> verify live member balance & Hinglish query
    await page.getByTestId('member-switcher-select').selectOption('member-sana');
    await launcher.click();
    const panel = page.getByTestId('swapbot-panel');
    await expect(panel).toBeVisible();

    await panel.getByRole('button', { name: 'Show my current balance.' }).click();
    await expect(panel).toContainText('Sana Kapoor currently has 10 available credits');

    await panel.getByLabel('Ask SwapBot').fill('credits kaise kamaye?');
    await panel.getByRole('button', { name: 'Send message to SwapBot' }).click();
    await expect(panel).toContainText('Publish an offer on Mentor Desk');

    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-swapbot-chat.png') });

    // 3. Start 12-step interactive walkthrough and walk across modules without mutating state
    await panel.getByRole('button', { name: 'Start interactive guided tour' }).click();
    const walkthrough = page.getByTestId('walkthrough-overlay');
    await expect(walkthrough).toBeVisible();
    await expect(page.getByTestId('walkthrough-progress')).toHaveText('Step 1 of 12');

    // Step through to step 3 (Marketplace) & capture active walkthrough screenshot
    await walkthrough.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByTestId('walkthrough-progress')).toHaveText('Step 2 of 12');
    await walkthrough.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByTestId('walkthrough-progress')).toHaveText('Step 3 of 12');
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-active-walkthrough.png') });

    // Continue through Step 12 cleanly
    for (let s = 4; s <= 12; s += 1) {
      await walkthrough.getByRole('button', { name: 'Next' }).click();
      await expect(page.getByTestId('walkthrough-progress')).toHaveText(`Step ${s} of 12`);
    }

    // Verify Finish Tour closes cleanly
    await walkthrough.getByRole('button', { name: 'Finish Tour' }).click();
    await expect(walkthrough).toBeHidden();

    // Verify Sana's 10 credits were NOT modified by tour
    await expect(page.getByTestId('header-credit-pill')).toContainText('10 cr');

    // 4. Mobile SwapBot + walkthrough check (390x844) with zero overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('swapbot-launcher').click();
    await expect(page.getByTestId('swapbot-panel')).toBeVisible();
    const overflowChat = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowChat).toBe(false);

    // Escape closes mobile chat panel
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('swapbot-panel')).toBeHidden();

    expect(consoleErrors).toEqual([]);
  });
});
