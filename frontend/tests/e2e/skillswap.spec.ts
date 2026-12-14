import { expect, test } from '@playwright/test';

test.describe('SkillSwap End-to-End Smoke Suite (PostgreSQL + Express + React)', () => {
  test('E2E-01..05: Roll No visibility, Marketplace booking, reload persistence, Cancel refund, Mentor completion, and Rating', async ({
    page
  }) => {
    // Desktop check
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const rollBadge = page.getByTestId('roll-no-badge');
    await expect(rollBadge).toBeVisible();
    await expect(rollBadge).toHaveText(/Roll No:\s*2601010023/);

    // Mobile check (must remain visibly rendered without opening any menu)
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(rollBadge).toBeVisible();
    const box = await rollBadge.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeLessThan(120);

    // Back to desktop for full user flow
    await page.setViewportSize({ width: 1280, height: 800 });

    // Switch to Sana (fresh 10 credits)
    await page.getByRole('button', { name: /Sana\s+10c/i }).click();

    // Filter marketplace to Frontend Web Development and book (cost 3)
    const searchInput = page.getByPlaceholder(/Search by skill title/i);
    await searchInput.fill('Frontend Web Development');

    const frontendCard = page.getByTestId('offer-card-offer-frontend-web');
    await expect(frontendCard).toBeVisible();
    await frontendCard.getByRole('button', { name: 'Book Session' }).click();

    await page.getByRole('button', { name: /Confirm & Escrow Credits/i }).click();
    await expect(page.getByText(/Session booked!/i)).toBeVisible();

    // Verify Credit Wallet reflects 10 - 3 = 7 available, 3 held
    await page.getByRole('button', { name: 'Credit Wallet' }).click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('3');

    // Reload browser -> localStorage workspace token persists and PostgreSQL state stays 7
    await page.reload();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('7');

    // My Sessions -> Cancel booking -> Full refund back to 10
    await page.getByRole('button', { name: 'My Sessions' }).click();
    const cancelBtn = page.getByRole('button', { name: /Cancel \(Refund 3 cr\)/i });
    await expect(cancelBtn).toBeVisible();
    await cancelBtn.click();
    await expect(page.getByText(/Session cancelled\./i)).toBeVisible();

    await page.getByRole('button', { name: 'Credit Wallet' }).click();
    await expect(page.getByTestId('wallet-available-balance')).toHaveText('10');
    await expect(page.getByTestId('wallet-held-balance')).toHaveText('0');

    // Switch to Devon -> Mentor Desk -> Complete recently started session -> Earn +2 credits
    await page.getByRole('button', { name: /Devon\s+7c/i }).click();
    await page.getByRole('button', { name: 'Mentor Desk' }).click();
    await page.getByRole('button', { name: /Complete & Earn 2 cr/i }).click();
    await expect(page.getByText(/Session marked completed/i)).toBeVisible();

    // Switch to Elena -> My Sessions -> Rate Devon's completed session 5 stars
    await page.getByRole('button', { name: /Elena/i }).click();
    await page.getByRole('button', { name: 'My Sessions' }).click();
    const excelSession = page.getByTestId('session-card-booking-started-recently');
    await excelSession.getByRole('button', { name: 'Rate Mentor' }).click();
    await excelSession.getByRole('button', { name: 'Submit Rating' }).click();
    await expect(page.getByText(/Mentor rating published/i)).toBeVisible();

    // Verify Marketplace Excel offer now shows average rating 5 (1)
    await page.getByRole('button', { name: 'Skill Marketplace' }).click();
    const excelCard = page.getByTestId('offer-card-offer-excel-analytics');
    await expect(excelCard).toContainText('5 (1)');
  });
});
