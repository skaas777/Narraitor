import { test, expect } from '@playwright/test';
import { waitForContentStable, hideDynamicContent } from './utils/wait-helpers';
import { seedTestData } from './utils/seedTestData';

/**
 * Generate-world modal content states — single-theme (default DS1).
 *
 * DS coverage (#1264): this spec covers the modal's content states (default,
 * inspired-by, set-within). The modal surface across DS1/DS2/DS3 is covered by
 * tests/visual/worlds-generate-modal-themes.spec.ts.
 */

test.describe('Worlds Generate Modal - Visual', () => {
  test.beforeEach(async ({ page }) => {
    await seedTestData(page);
  });

  test('default state', async ({ page }) => {
    await page.goto('/worlds');
    await waitForContentStable(page);
    await hideDynamicContent(page);
    await page.getByRole('button', { name: '生成世界', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveScreenshot('worlds-generate-modal-default.png');
  });

  test('Inspired By state', async ({ page }) => {
    await page.goto('/worlds');
    await waitForContentStable(page);
    await hideDynamicContent(page);
    await page.getByRole('button', { name: '生成世界', exact: true }).click();
    const inspiredOption = page.locator('label', { hasText: '灵感来源' }).first();
    await inspiredOption.click();
    await waitForContentStable(page);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveScreenshot('worlds-generate-modal-inspired.png');
  });

  test('Set Within state', async ({ page }) => {
    await page.goto('/worlds');
    await waitForContentStable(page);
    await hideDynamicContent(page);
    await page.getByRole('button', { name: '生成世界', exact: true }).click();
    const setWithinOption = page.locator('label', { hasText: '衍生世界' }).first();
    await setWithinOption.click();
    await waitForContentStable(page);
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveScreenshot('worlds-generate-modal-set-within.png');
  });
});
