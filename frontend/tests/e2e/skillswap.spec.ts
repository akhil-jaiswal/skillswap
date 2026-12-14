import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), '../docs/screenshots/aurora');
const RECORDING_DIR = path.resolve(process.cwd(), '../docs/recordings');

test.describe('SkillSwap Project AURORA — Cinematic Motion, SwapBot & E2E Acceptance', () => {
  test.beforeAll(() => {
    mkdirSync(SCREENSHOT_DIR, { recursive: true });
    mkdirSync(RECORDING_DIR, { recursive: true });
  });

  test('E2E-01: Aurora AmbientScene, KnowledgeUniverse interactive nodes, 3 KPIs, Roll No & zero overflow (360px–1440px)', async ({
    page
  }) => {
    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 }
    ];

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await expect(page.getByTestId('ambient-scene')).toBeVisible();
    await expect(page.getByTestId('knowledge-universe')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Learn. Teach. Exchange.', level: 1 })).toBeVisible();
    await expect(page.getByTestId('dash-metric-credits')).toBeVisible();
    await expect(page.getByTestId('dash-metric-bookings')).toBeVisible();
    await expect(page.getByTestId('dash-metric-offers')).toHaveText('18');
    await expect(page.getByTestId('workflow-section')).toBeVisible();

    // Capture Dark & Light Overview screenshots after intro settles
    await page.waitForTimeout(1050);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-aurora-dark-overview.png') });

    await page.getByRole('button', { name: 'Light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-aurora-light-overview.png') });
    await page.getByRole('button', { name: 'Dark theme' }).click();

    // KnowledgeUniverse interactive node click navigates directly to working module
    await page.getByTestId('ku-node-teach').hover();
    await page.getByTestId('ku-node-teach').click();
    await expect(page.getByRole('heading', { name: /Share your knowledge/i })).toBeVisible();
    await page.getByTestId('nav-dashboard').click();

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

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-aurora-mobile.png') });
  });

  test('E2E-02: Magnetic CTA interaction, sidebar collapse, overflow menu, Marketplace filters & mobile nav', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Magnetic Hero CTA responds smoothly to pointer proximity
    const heroCta = page.getByRole('button', { name: /Explore Marketplace/i });
    const ctaBox = await heroCta.boundingBox();
    expect(ctaBox).not.toBeNull();
    await page.mouse.move(ctaBox!.x + ctaBox!.width - 10, ctaBox!.y + 8);
    await page.waitForTimeout(120);
    const magShift = await heroCta.getByTestId('magnetic-content').evaluate((el) => el.style.transform);
    expect(magShift).toContain('translate3d');

    // Sidebar collapse toggle
    const sidebar = page.getByTestId('desktop-sidebar');
    await page.getByTestId('sidebar-collapse-btn').click();
    await expect(sidebar).toHaveAttribute('data-collapsed', 'true');
    await page.getByTestId('sidebar-collapse-btn').click();
    await expect(sidebar).toHaveAttribute('data-collapsed', 'false');

    // Overflow -> Technical Info modal & Escape
    await page.getByTestId('overflow-menu-button').click();
    await page.getByRole('menuitem', { name: 'Technical Info' }).click();
    await expect(page.getByRole('dialog', { name: /Technical Architecture/i })).toBeVisible();
    await page.keyboard.press('Escape');

    // Navigate to Marketplace via CTA
    await heroCta.click();
    await expect(page.getByTestId('marketplace-stat-offers')).toHaveText('18');
    await page.waitForTimeout(280);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-aurora-marketplace.png') });

    // Combined filter & sort
    await page.getByLabel('Filter by category').selectOption('Programming');
    await page.getByLabel('Filter by skill level').selectOption('Intermediate');
    await page.getByLabel('Sort offers').selectOption('cost-asc');
    await expect(page.getByTestId('marketplace-result-count')).toContainText('Showing 1 of 18');

    await page.getByRole('button', { name: /Clear filters/i }).click();
    await expect(page.getByTestId('marketplace-result-count')).toContainText('Showing 18 of 18');

    await page
      .getByTestId('offer-card-offer-python-fundamentals')
      .getByRole('button', { name: 'Book Session' })
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // Mobile nav check
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileNav = page.getByRole('navigation', { name: 'Mobile bottom navigation' });
    await mobileNav.getByRole('button', { name: 'Wallet' }).click();
    await expect(page.getByRole('heading', { name: /Time-Credit Wallet/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Sessions' }).click();
    await expect(page.getByRole('heading', { name: /Your learning journey/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Mentor' }).click();
    await expect(page.getByRole('heading', { name: /Share your knowledge/i })).toBeVisible();
    await mobileNav.getByRole('button', { name: 'Overview' }).click();
    await expect(page.getByRole('heading', { name: /Learn\. Teach\. Exchange\./i })).toBeVisible();
  });

  test('E2E-03: Book (CreditTransferEffect) -> Reload -> Cancel (Refund Effect) -> Slot Reopened & Integrity', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByTestId('nav-marketplace').click();

    await page.getByTestId('member-switcher-select').selectOption('member-sana');
    await expect(page.getByTestId('credit-transfer-effect')).toHaveCount(0);

    await page.getByPlaceholder(/Search by skill title/i).fill('Frontend Web Development');
    await page
      .getByTestId('offer-card-offer-frontend-web')
      .getByRole('button', { name: 'Book Session' })
      .click();

    await page.getByRole('button', { name: /Confirm & Escrow Credits/i }).click();
    await expect(page.getByTestId('confirmed-booking-id')).toBeVisible();

    const bookingTransfer = page.getByTestId('credit-transfer-effect');
    await expect(bookingTransfer).toBeVisible();
    await expect(bookingTransfer).toContainText('-3 cr');
    await page.waitForTimeout(160);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-aurora-credit-transfer.png') });

    await page.getByRole('button', { name: /View My Sessions/i }).click();
    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('3');
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');

    await page.reload();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');

    await page.getByTestId('nav-sessions').click();
    await page.getByRole('button', { name: /Cancel \(Refund 3 cr\)/i }).click();
    await page.getByRole('button', { name: 'Confirm Cancellation' }).click();

    const refundTransfer = page.getByTestId('credit-transfer-effect');
    await expect(refundTransfer).toBeVisible();
    await expect(refundTransfer).toContainText('+3 cr');
    await expect(refundTransfer).toContainText('Full Refund');

    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('10');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('0');
    await expect(page.getByTestId('wallet-integrity-status')).toContainText('All credits accounted for.');

    await page.getByTestId('nav-marketplace').click();
    await expect(page.getByTestId('offer-card-offer-frontend-web')).toContainText('2 open slots');
  });

  test('E2E-04: Mentor Completion (Earning Effect + SwapBot SUCCESS), Offer Publish & 5-Star Rating', async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByTestId('member-switcher-select').selectOption('member-devon');
    await page.getByTestId('nav-mentor').click();

    const startedRow = page.getByTestId('mentor-booking-booking-started-recently');
    await expect(startedRow).toBeVisible();
    await startedRow.getByRole('button', { name: /Complete & Earn 2 cr/i }).click();

    const earnTransfer = page.getByTestId('credit-transfer-effect');
    await expect(earnTransfer).toBeVisible();
    await expect(earnTransfer).toContainText('+2 cr');
    await expect(page.getByTestId('swapbot-launcher')).toHaveAttribute('data-expression', 'SUCCESS');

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

    await page.getByTestId('member-switcher-select').selectOption('member-elena');
    await page.getByTestId('nav-sessions').click();
    const elenaCompleted = page.getByTestId('session-card-booking-started-recently');
    await elenaCompleted.getByRole('button', { name: 'Rate Mentor' }).click();
    await elenaCompleted.getByRole('radio', { name: 'Rate 5 out of 5' }).click();
    await elenaCompleted.getByLabel(/Review Comment/i).fill('Clear pivot table walkthrough!');
    await elenaCompleted.getByRole('button', { name: 'Submit Rating' }).click();
    await expect(page.getByText(/Mentor rating published/i)).toBeVisible();
  });

  test('E2E-05: SkillMatch, Smart Calendar, Refund Intelligence, CSV, Leaderboard, Theme & 3-Mode Motion Preferences, Reset Demo', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. SkillMatch
    await page.getByTestId('member-switcher-select').selectOption('member-sana');
    await page.getByTestId('nav-marketplace').click();
    await expect(page.getByTestId('skillmatch-section')).toContainText('Discovery Recommendations');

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

    // 3. CSV export & CreditGuard
    await page.getByTestId('nav-wallet').click();
    await expect(page.getByTestId('creditguard-bar')).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click()
    ]);
    expect(download.suggestedFilename()).toContain('skillswap-ledger-maya-lin.csv');

    // 4. Leaderboard updates after completion
    await page.getByTestId('member-switcher-select').selectOption('member-devon');
    await page.getByTestId('nav-mentor').click();
    await page
      .getByTestId('mentor-booking-booking-started-recently')
      .getByRole('button', { name: /Complete & Earn 2 cr/i })
      .click();
    await expect(page.getByTestId('leaderboard-row-member-devon')).toContainText('+2 cr');

    // 5. Light/Dark & Cinematic / Balanced / Minimal Motion persistence across reload
    await page.getByRole('button', { name: 'Light theme' }).click();
    await page.getByTestId('overflow-menu-button').click();
    await page.getByTestId('motion-mode-balanced').click();
    await expect(page.locator('html')).toHaveAttribute('data-motion-mode', 'balanced');

    await page.getByTestId('motion-mode-minimal').click();
    await expect(page.locator('html')).toHaveAttribute('data-motion-mode', 'minimal');
    await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-motion-mode', 'minimal');
    await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');

    // Restore Dark + Cinematic before Reset Demo
    await page.getByRole('button', { name: 'Dark theme' }).click();
    await page.getByTestId('overflow-menu-button').click();
    await page.getByTestId('motion-mode-cinematic').click();
    await expect(page.locator('html')).toHaveAttribute('data-motion-mode', 'cinematic');

    await page.getByRole('menuitem', { name: 'Reset Demo' }).click();
    await page.getByRole('button', { name: 'Confirm Reset' }).click();
    await expect(page.getByText(/Demo workspace reset/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('E2E-06: SwapBot independent dual-eye cursor tracking, expressions, chat morph, traveling tour robot & mobile check', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // 1. Both pupils follow pointer across the viewport via rAF transforms
    const launcher = page.getByTestId('swapbot-launcher');
    await expect(launcher).toBeVisible();
    await page.waitForTimeout(300);

    await page.mouse.move(120, 120);
    await page.waitForTimeout(180);
    const leftEyeTopLeft = await page
      .getByTestId('swapbot-left-pupil')
      .evaluate((el) => el.style.transform);
    const rightEyeTopLeft = await page
      .getByTestId('swapbot-right-pupil')
      .evaluate((el) => el.style.transform);
    expect(leftEyeTopLeft).toContain('translate(');
    expect(rightEyeTopLeft).toContain('translate(');

    // Move cursor close to launcher to trigger CURIOUS expression
    const botBox = await launcher.boundingBox();
    expect(botBox).not.toBeNull();
    await page.mouse.move(botBox!.x - 40, botBox!.y - 20);
    await page.waitForTimeout(180);
    await expect(launcher).toHaveAttribute('data-expression', 'CURIOUS');

    // 2. Coordinated Chat Morph + Hinglish + live wallet inquiry
    await page.getByTestId('member-switcher-select').selectOption('member-sana');
    await launcher.click();
    const panel = page.getByTestId('swapbot-panel');
    await expect(panel).toBeVisible();

    await panel.getByRole('button', { name: 'Show my current balance.' }).click();
    await expect(panel).toContainText('Sana Kapoor currently has 10 available credits');

    await panel.getByLabel('Ask SwapBot').fill('credits kaise kamaye?');
    await panel.getByRole('button', { name: 'Send message to SwapBot' }).click();
    await expect(panel).toContainText('Publish an offer on Mentor Desk');
    await page.waitForTimeout(240);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-swapbot-chat.png') });

    // 3. Traveling Robot Guided Walkthrough across routes (0 mutations!)
    await panel.getByRole('button', { name: 'Start interactive guided tour' }).click();
    const walkthrough = page.getByTestId('walkthrough-overlay');
    await expect(walkthrough).toBeVisible();
    await expect(page.getByTestId('walkthrough-progress')).toHaveText('Step 1 of 12');

    const step1RobotPos = await page.getByTestId('walkthrough-robot').boundingBox();
    expect(step1RobotPos).not.toBeNull();

    // Advance to Step 3 (Marketplace) & verify robot travelled across screen
    await walkthrough.getByRole('button', { name: 'Next' }).click();
    await walkthrough.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByTestId('walkthrough-progress')).toHaveText('Step 3 of 12');
    await page.waitForTimeout(420);
    const step3RobotPos = await page.getByTestId('walkthrough-robot').boundingBox();
    expect(step3RobotPos).not.toBeNull();
    const movedDistance =
      Math.abs(step3RobotPos!.x - step1RobotPos!.x) +
      Math.abs(step3RobotPos!.y - step1RobotPos!.y);
    expect(movedDistance).toBeGreaterThan(40);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-aurora-traveling-tour.png') });

    // Continue through Step 12 cleanly
    for (let s = 4; s <= 12; s += 1) {
      await walkthrough.getByRole('button', { name: 'Next' }).click();
      await expect(page.getByTestId('walkthrough-progress')).toHaveText(`Step ${s} of 12`);
    }
    await walkthrough.getByRole('button', { name: 'Finish Tour' }).click();
    await expect(walkthrough).toBeHidden();
    await expect(page.getByTestId('header-credit-pill')).toContainText('10 cr');

    // Return SwapBot back to launcher cleanly
    await expect(page.getByTestId('swapbot-launcher')).toBeVisible();

    // 4. Mobile responsive assistant check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('swapbot-launcher').click();
    await expect(page.getByTestId('swapbot-panel')).toBeVisible();
    const overflowChat = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowChat).toBe(false);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('swapbot-panel')).toBeHidden();

    expect(consoleErrors).toEqual([]);
  });

  test('E2E-07: Capture 15–20s live browser recording showcasing AURORA motion, pointer tracking & credit transfer flows', async ({
    browser
  }) => {
    test.setTimeout(60_000);
    const videoFile = path.join(RECORDING_DIR, 'aurora-showcase.webm');

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: {
        dir: RECORDING_DIR,
        size: { width: 1280, height: 800 }
      }
    });
    const page = await context.newPage();

    try {
      await page.goto('/');
      // 1. Capture coordinated intro & ambient scene (~1.8s)
      await page.waitForTimeout(1600);

      // 2. Smoothly sweep pointer across AmbientScene & KnowledgeUniverse (~2.5s)
      await page.mouse.move(280, 220, { steps: 14 });
      await page.mouse.move(960, 260, { steps: 18 });
      await page.getByTestId('ku-node-book').hover();
      await page.waitForTimeout(700);
      await page.getByTestId('ku-node-teach').hover();
      await page.waitForTimeout(700);

      // 3. Magnetic button hover & workflow stage transitions (~2.2s)
      const exploreBtn = page.getByRole('button', { name: /Explore Marketplace/i });
      await exploreBtn.hover();
      await page.waitForTimeout(600);
      await page.getByTestId('workflow-step-teach').hover();
      await page.waitForTimeout(550);
      await page.getByTestId('workflow-step-earn').hover();
      await page.waitForTimeout(550);

      // 4. Switch to Sana & perform real booking transfer animation (~3.2s)
      await page.getByTestId('member-switcher-select').selectOption('member-sana');
      await exploreBtn.click();
      await page.waitForTimeout(600);
      const pythonCard = page.getByTestId('offer-card-offer-python-fundamentals');
      await pythonCard.hover();
      await page.waitForTimeout(500);
      await pythonCard.getByRole('button', { name: 'Book Session' }).click();
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: /Confirm & Escrow Credits/i }).click();
      await page.waitForTimeout(1200);
      await page.getByRole('button', { name: /View My Sessions/i }).click();

      // 5. Switch to Devon -> Mentor Desk -> Complete session -> swapbot SUCCESS (~2.8s)
      await page.getByTestId('member-switcher-select').selectOption('member-devon');
      await page.getByTestId('nav-mentor').click();
      await page.waitForTimeout(600);
      await page
        .getByTestId('mentor-booking-booking-started-recently')
        .getByRole('button', { name: /Complete & Earn 2 cr/i })
        .click();
      await page.waitForTimeout(1500);

      // 6. Open SwapBot chat morph & traveling tour (~3.0s)
      await page.getByTestId('nav-dashboard').click();
      await page.waitForTimeout(450);
      await page.getByTestId('swapbot-launcher').click();
      await page.waitForTimeout(750);
      await page.getByTestId('swapbot-panel').getByRole('button', { name: 'Start interactive guided tour' }).click();
      await page.waitForTimeout(750);
      await page.getByTestId('walkthrough-overlay').getByRole('button', { name: 'Next' }).click();
      await page.waitForTimeout(750);
      await page.getByTestId('walkthrough-overlay').getByRole('button', { name: 'Next' }).click();
      await page.waitForTimeout(800);
      await page.keyboard.press('Escape');

      // 7. Reset workspace cleanly so local DB stays fresh
      await page.getByTestId('overflow-menu-button').click();
      await page.getByRole('menuitem', { name: 'Reset Demo' }).click();
      await page.getByRole('button', { name: 'Confirm Reset' }).click();
      await page.waitForTimeout(500);
    } finally {
      const video = page.video();
      await context.close();
      if (video) {
        await video.saveAs(videoFile);
      }
    }

    expect(existsSync(videoFile)).toBe(true);
    const sizeBytes = statSync(videoFile).size;
    expect(sizeBytes).toBeGreaterThan(20_000);
  });
});
