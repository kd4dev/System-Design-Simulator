import { test, expect } from '@playwright/test';
test('basic workflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=System Design Simulator')).toBeVisible();
});