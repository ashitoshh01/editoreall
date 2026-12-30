import { expect, test } from '@playwright/test';

test.describe('Editoreall public website', () => {
  test('renders approved hero, 3-column featured work, timeline, and opens enquiry drawer', async ({
    page,
  }) => {
    await page.goto('/');

    // Header & Hero text matching approved reference
    await expect(page.getByText('editoreall').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('A song. A photo. An idea.');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('We put it in motion.');
    await expect(page.getByRole('button', { name: /Play Studio reel/i })).toBeVisible();

    // No admin link in public navigation
    await expect(page.getByRole('link', { name: /admin/i })).toHaveCount(0);

    // Three featured categories
    await expect(page.getByRole('heading', { name: '3D Environments' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Lyric Videos' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Papercraft Portraits' })).toBeVisible();

    // Interactive timeline slider semantics
    const slider = page.getByRole('slider', { name: /timeline scrubber/i });
    await expect(slider).toBeVisible();
    await slider.focus();
    await page.keyboard.press('ArrowRight');

    // Popular Reels & Services & About
    await expect(page.getByRole('heading', { name: 'Popular reels.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What we do.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Behind Editoreall.' })).toBeVisible();

    // Open enquiry drawer from header CTA
    await page.locator('header').getByRole('button', { name: /Start a project/i }).first().click();
    await expect(page.getByRole('dialog', { name: /Start a project enquiry/i })).toBeVisible();
    await expect(page.getByText("Let's create something.")).toBeVisible();

    // Close via Escape
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: /Start a project enquiry/i })).toHaveCount(0);

    // No horizontal page overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);
  });

  test('opens and closes studio reel modal with honest fallback', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Play Studio reel/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
