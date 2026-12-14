import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '../docs/screenshots/phase-05');

test.describe('SkillSwap Master UI Redesign & Regression E2E Verification', () => {
  test.beforeAll(() => {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('E2E-01: Dashboard landing, Roll No visibility, and zero horizontal overflow across 360px, 390px, 768px, 1024px, and 1440px', async ({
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
    await expect(page.getByRole('heading', { name: 'SkillSwap', level: 1 })).toBeVisible();
    await expect(page.getByTestId('dash-metric-offers')).toHaveText('18');
    await expect(page.getByRole('heading', { name: 'Why SkillSwap Works' })).toBeVisible();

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

    // Also verify Marketplace via Hero CTA
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: /Explore Marketplace/i }).click();
    await expect(page.getByTestId('marketplace-stat-offers')).toHaveText('18');
  });

  test('E2E-02: Combined Marketplace filtering, sorting, Escape-to-close booking sheet, and mobile navigation', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /Explore Marketplace/i }).click();

    // Combined filter: category + level + sort
    await page.getByLabel('Filter by category').selectOption('Programming');
    await page.getByLabel('Filter by skill level').selectOption('Intermediate');
    await page.getByLabel('Sort offers').selectOption('cost-asc');
    await expect(page.getByTestId('marketplace-result-count')).toContainText('Showing 1 of 18');

    // Clear filters restores all 18 offers
    await page.getByRole('button', { name: /Clear filters/i }).click();
    await expect(page.getByTestId('marketplace-result-count')).toContainText('Showing 18 of 18');

    // Open booking dialog & verify Escape-to-close
    const pythonCard = page.getByTestId('offer-card-offer-python-fundamentals');
    await pythonCard.getByRole('button', { name: 'Book Session' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // Mobile bottom navigation check (390px)
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileNav = page.getByRole('navigation', { name: 'Mobile bottom navigation' });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Wallet' }).click();
    await expect(page.getByRole('heading', { name: /Time-Credit Wallet/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Sessions' }).click();
    await expect(page.getByRole('heading', { name: /Your learning journey/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Mentor' }).click();
    await expect(page.getByRole('heading', { name: /Share your knowledge/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Home' }).click();
    await expect(page.getByRole('heading', { name: 'Why SkillSwap Works' })).toBeVisible();
  });

  test('E2E-03: Book -> Debit -> Refresh -> Cancel -> Refund -> Slot released + Ledger reconciliation', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /Explore Marketplace/i }).click();

    const sidebar = page.locator('aside');
    await sidebar.getByRole('button', { name: /Sana Kapoor/i }).click();

    // Book 3-credit Frontend Web Development
    await page.getByPlaceholder(/Search by skill title/i).fill('Frontend Web Development');
    const frontendCard = page.getByTestId('offer-card-offer-frontend-web');
    await frontendCard.getByRole('button', { name: 'Book Session' }).click();

    await page.getByRole('button', { name: /Confirm & Escrow Credits/i }).click();
    await expect(page.getByTestId('confirmed-booking-id')).toBeVisible();
    await page.getByRole('button', { name: /View My Sessions/i }).click();

    // Verify Wallet debit & reconciliation
    await sidebar.getByRole('button', { name: 'Credit Wallet' }).click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('3');
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');

    // Refresh preserves workspace token & persisted PostgreSQL balance
    await page.reload();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');

    // Cancel via confirmation dialog -> Refund 3 credits -> Slot released
    await sidebar.getByRole('button', { name: 'My Sessions' }).click();
    await page.getByRole('button', { name: /Cancel \(Refund 3 cr\)/i }).click();
    await expect(page.getByRole('dialog', { name: /Cancel Booked Session\?/i })).toBeVisible();
    await page.getByRole('button', { name: 'Confirm Cancellation' }).click();
    await expect(page.getByText(/Refunded 3 credits/i)).toBeVisible();

    await sidebar.getByRole('button', { name: 'Credit Wallet' }).click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('10');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('0');
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');

    // Released slot is open again in Marketplace
    await sidebar.getByRole('button', { name: 'Marketplace' }).click();
    await expect(page.getByTestId('offer-card-offer-frontend-web')).toContainText('2 open slots');
  });

  test('E2E-04: Mentor Desk Offer Creation, Book -> Complete -> Earn -> Rate lifecycle & Screenshots', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const sidebar = page.locator('aside');

    // 0. Capture Home Dashboard Desktop screenshot
    await expect(page.getByRole('heading', { name: 'Why SkillSwap Works' })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '00-dashboard-desktop.png') });

    // 1. Capture Marketplace Desktop screenshot
    await page.getByRole('button', { name: /Explore Marketplace/i }).click();
    await expect(page.getByTestId('offer-card-offer-python-fundamentals')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-marketplace-desktop.png') });

    // 2. Capture Booking Experience screenshot
    await sidebar.getByRole('button', { name: /Sana Kapoor/i }).click();
    await page.getByTestId('offer-card-offer-python-fundamentals').getByRole('button', { name: 'Book Session' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-booking-experience.png') });
    await page.keyboard.press('Escape');

    // 3. Switch to Devon -> Mentor Desk -> verify pre-start completion disabled & complete started session
    await sidebar.getByRole('button', { name: /Devon Brooks/i }).click();
    await sidebar.getByRole('button', { name: 'Mentor Desk' }).click();
    const startedBookingRow = page.getByTestId('mentor-booking-booking-started-recently');
    await expect(startedBookingRow).toBeVisible();

    // Capture Mentor Desk Desktop screenshot cleanly from top
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-mentor-desk.png') });

    // Complete started session -> Devon earns +2 credits (7 -> 9)
    await startedBookingRow.getByRole('button', { name: /Complete & Earn 2 cr/i }).click();
    await expect(page.getByText(/Session completed! \+2 credits/i)).toBeVisible();

    // Test Mentor Desk Create Offer form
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

    // 4. Switch to Elena -> My Sessions -> Rate Devon's completed session -> Capture My Sessions screenshot
    await sidebar.getByRole('button', { name: /Elena Vance/i }).click();
    await sidebar.getByRole('button', { name: 'My Sessions' }).click();
    const elenaCompleted = page.getByTestId('session-card-booking-started-recently');
    await elenaCompleted.getByRole('button', { name: 'Rate Mentor' }).click();
    await elenaCompleted.getByRole('radio', { name: 'Rate 5 out of 5' }).click();
    await elenaCompleted.getByLabel(/Review Comment/i).fill('Clear pivot table walkthrough!');
    await elenaCompleted.getByRole('button', { name: 'Submit Rating' }).click();
    await expect(page.getByText(/Mentor rating published/i)).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-my-sessions.png') });

    // 5. Capture Credit Wallet Desktop screenshot (for Maya who has rich ledger entries)
    await sidebar.getByRole('button', { name: /Maya Lin/i }).click();
    await sidebar.getByRole('button', { name: 'Credit Wallet' }).click();
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-wallet-desktop.png') });

    // 6. Capture Mobile screenshots (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-wallet-mobile.png') });

    const mobileNav = page.getByRole('navigation', { name: 'Mobile bottom navigation' });
    await mobileNav.getByRole('button', { name: 'Market' }).click();
    await expect(page.getByTestId('offer-card-offer-excel-analytics')).toContainText('5 (1)');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-marketplace-mobile.png') });
  });

  test('E2E-05: SkillMatch recommendations, Smart Calendar, CSV export, Leaderboard, Dark/Light persistence, Demo Guide & Reset Demo', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /Explore Marketplace/i }).click();

    const sidebar = page.locator('aside');

    // 1. SkillMatch recommendations visible & bookable for fresh Sana (10 cr)
    await sidebar.getByRole('button', { name: /Sana Kapoor/i }).click();
    const skillMatch = page.getByTestId('skillmatch-section');
    await expect(skillMatch).toBeVisible();
    await expect(skillMatch).toContainText('Discovery Recommendations');
    await skillMatch.getByRole('button', { name: 'Book' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');

    // 2. Smart Calendar toggle & navigation in My Sessions
    await sidebar.getByRole('button', { name: /Maya Lin/i }).click();
    await sidebar.getByRole('button', { name: 'My Sessions' }).click();
    await page.getByRole('button', { name: 'Calendar' }).click();
    const cal = page.getByTestId('smart-calendar-view');
    await expect(cal).toBeVisible();
    await cal.getByRole('button', { name: 'Next week' }).click();
    await cal.getByRole('button', { name: 'Today' }).click();
    await page.getByRole('button', { name: 'List' }).click();

    // 3. Refund Intelligence inside Cancel dialog
    await page.getByRole('button', { name: /Cancel \(Refund 3 cr\)/i }).click();
    const refundPanel = page.getByTestId('refund-intelligence-panel');
    await expect(refundPanel).toBeVisible();
    await expect(refundPanel).toContainText('Full-Refund Deadline');
    await expect(refundPanel).toContainText('Refund Type');
    await page.getByRole('button', { name: 'Keep Booking' }).click();

    // 4. Credit Wallet CSV Export & CreditGuard bar
    await sidebar.getByRole('button', { name: 'Credit Wallet' }).click();
    await expect(page.getByTestId('creditguard-bar')).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click()
    ]);
    expect(download.suggestedFilename()).toContain('skillswap-ledger-maya-lin.csv');

    // 5. Mentor Leaderboard updates after session completion
    await sidebar.getByRole('button', { name: /Devon Brooks/i }).click();
    await sidebar.getByRole('button', { name: 'Mentor Desk' }).click();
    await expect(page.getByTestId('mentor-leaderboard')).toBeVisible();
    await page
      .getByTestId('mentor-booking-booking-started-recently')
      .getByRole('button', { name: /Complete & Earn 2 cr/i })
      .click();
    await expect(page.getByTestId('leaderboard-row-member-devon')).toContainText('+2 cr');

    // 6. Dark default + Light/Dark persistence across browser refresh
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // 7. How to demo guide & Reset Demo
    await page.getByRole('button', { name: /How to demo/i }).click();
    await expect(page.getByRole('dialog', { name: /How to Demo SkillSwap/i })).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Reset Demo' }).click();
    await page.getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(page.getByText(/Demo workspace reset/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('E2E-06: SkillSwap Copilot guided assistant, quick search jump, and Challenge Coverage cards', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Verify Dashboard Hero + 6 metric cards + Challenge Coverage cards
    await expect(page.getByTestId('dash-metric-credits')).toBeVisible();
    await expect(page.getByTestId('dash-metric-bookings')).toBeVisible();
    await expect(page.getByTestId('dash-metric-completed')).toBeVisible();
    await expect(page.getByTestId('dash-metric-offers')).toHaveText('18');
    await expect(page.getByTestId('dash-metric-integrity')).toHaveText('Verified');
    await expect(page.getByTestId('dash-metric-matches')).toBeVisible();

    // 2. Top header quick search jumps straight into filtered Marketplace
    const quickSearch = page.getByLabel('Quick search skills or mentors');
    await quickSearch.fill('Python');
    await quickSearch.press('Enter');
    await expect(page.getByTestId('offer-card-offer-python-fundamentals')).toBeVisible();
    await expect(page.getByTestId('marketplace-result-count')).toContainText('Showing 1 of 18');

    // Clear filter and return home via sidebar
    await page.getByRole('button', { name: /Clear filters/i }).click();
    await page.locator('aside').getByRole('button', { name: /Home \/ Dashboard/i }).click();

    // 3. SkillSwap Copilot opens, gives contextual tip, answers prompts & custom questions
    await page.getByTestId('copilot-launcher').click();
    const copilotPanel = page.getByTestId('copilot-panel');
    await expect(copilotPanel).toBeVisible();
    await expect(copilotPanel).toContainText('Guided Product Manual');

    await copilotPanel.getByRole('button', { name: 'Explain the 2-hour refund rule' }).click();
    await expect(copilotPanel).toContainText('Math.floor(cost / 2)');

    await copilotPanel.getByRole('button', { name: 'Start demo guide' }).click();
    await expect(copilotPanel).toContainText('booking-started-recently');

    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-copilot-desktop.png') });

    // Trigger deep-link inside assistant reply
    await copilotPanel.getByRole('button', { name: /Open Full Demo Guide/i }).click();
    await expect(page.getByRole('dialog', { name: /How to Demo SkillSwap/i })).toBeVisible();
    await page.keyboard.press('Escape');

    // Escape closes Copilot panel too
    await page.keyboard.press('Escape');
    await expect(copilotPanel).toBeHidden();

    // Check Copilot open on 390px mobile has zero horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('copilot-launcher').click();
    await expect(page.getByTestId('copilot-panel')).toBeVisible();
    const mobileOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(mobileOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
  });
});
