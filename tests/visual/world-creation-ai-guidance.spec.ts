import { test, expect } from '@playwright/test';
import { waitForContentStable, hideDynamicContent } from './utils/wait-helpers';
import { seedTestData } from './utils/seedTestData';
import { mockApiEndpoints } from './utils/mockApi';

/**
 * World creation AI-guidance — single-theme (default DS1).
 *
 * DS coverage (#1264): this spec exercises AI-guidance *behaviour and content*
 * (genre-specific guidance, suggestion generation, outdated warnings), not theme
 * layout. The wizard's structural theming is covered across DS1/DS2/DS3 by
 * tests/visual/wizard-themes.spec.ts.
 */

test.describe('World Creation Wizard AI Guidance', () => {
  test.setTimeout(45000);

  test.beforeEach(async ({ page }) => {
    await seedTestData(page);
    await mockApiEndpoints(page);

    // Mock AI world analysis endpoint
    await page.route('**/api/ai/analyze-world', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        json: {
          attributes: [
            {
              name: 'Arcane Power',
              description: 'Your connection to magical forces'
            },
            {
              name: 'Tech Affinity',
              description: 'Your skill with advanced technology'
            },
            {
              name: 'Resolve',
              description: 'Your mental fortitude'
            }
          ],
          skills: [
            {
              name: 'Spellweaving',
              description: 'Blend magical and technological effects'
            },
            {
              name: 'Systems Hacking',
              description: 'Breach security systems'
            },
            {
              name: 'Combat Tactics',
              description: 'Strategic fighting ability'
            }
          ]
        }
      });
    });

    await page.goto('/worlds');
    await waitForContentStable(page);
    await page.evaluate(() => {
      try {
        window.localStorage.removeItem('world-creation-draft');
        window.sessionStorage.clear();
      } catch {
        /* ignore */
      }
    });
    await page.goto('/worlds/create');
    await waitForContentStable(page);
    await hideDynamicContent(page);
    // The wizard now opens directly on the Basic Info step (the template-choice
    // entry screen was removed in #1454), so there's no longer a "Create My Own
    // World" button to click through.
  });

  test('should display genre-specific guidance on Basic Info step', async ({ page }) => {
    // Initially shows default guidance for world name (worldData.genre is undefined)
    await expect(page.getByTestId('wizard-form-help-text').filter({ hasText: '示例：极光边境, 黑曜石盟约, 翠绿回响' })).toBeVisible();

    // Select fantasy explicitly to trigger fantasy guidance
    await page.getByTestId('world-genre-select').selectOption('fantasy');
    await expect(page.getByTestId('wizard-form-help-text').filter({ hasText: '示例：古风界域, 破碎林地, 余烬之冠' })).toBeVisible();
    await expect(page.getByTestId('wizard-form-help-text').filter({ hasText: '提及魔法如何运作、谁能使用它，以及你的英雄们面临的传奇级利害关系。' })).toBeVisible();

    // Change genre to 'sci-fi' and verify guidance updates
    await page.getByTestId('world-genre-select').selectOption('sci-fi');
    await expect(page.getByTestId('wizard-form-help-text').filter({ hasText: '示例：新星巨构, 赫利俄斯边缘, 协议地平线' })).toBeVisible();
    await expect(page.getByTestId('wizard-form-help-text').filter({ hasText: '点明科技水平、正在探索的边疆，以及任何失控的科学实验。' })).toBeVisible();
  });

  test('should display AI suggestion generation flow on Description step', async ({ page }) => {
    // Select required genre and proceed to description step
    await page.getByTestId('world-genre-select').selectOption('fantasy');
    await page.getByRole('button', { name: '下一步' }).click();
    await expect(page.getByTestId('description-step')).toBeVisible();

    // Initially the description is empty, so generate button should be disabled
    await expect(page.getByTestId('generate-ai-suggestions')).toBeDisabled();
    await expect(page.getByText('请至少添加 50 个字符，以便我们在生成建议前了解你的世界。')).toBeVisible();

    // Fill a long enough description to enable AI generation
    const longDescription = 'A world where magic and technology coexist in constant conflict. Ancient magical forces clash with futuristic tech.';
    const descriptionField = page.getByTestId('world-full-description');
    await descriptionField.fill(longDescription);
    await expect(page.getByTestId('generate-ai-suggestions')).toBeEnabled();

    // Click generate and wait for suggestions to appear (mock responds instantly)
    await page.getByTestId('generate-ai-suggestions').click();

    // Wait for suggestions to appear
    await expect(page.getByTestId('ai-suggestion-preview')).toBeVisible();
    await expect(page.getByText('可探索的属性')).toBeVisible();
    await expect(page.getByText('技能灵感')).toBeVisible();
    await expect(page.getByRole('button', { name: '重新生成建议' })).toBeVisible();
    await expect(page.getByText('根据你的描述生成')).toBeVisible();
  });

  test('should show outdated description warning after modification', async ({ page }) => {
    // Select required genre and proceed to description step
    await page.getByTestId('world-genre-select').selectOption('fantasy');
    await page.getByRole('button', { name: '下一步' }).click();
    await expect(page.getByTestId('description-step')).toBeVisible();

    // Generate suggestions
    const longDescription = 'This is a very long description that should be more than fifty characters. It describes a world where ancient dragons sleep beneath futuristic cities, and their awakening threatens to shatter the delicate balance between magic and advanced technology. Factions vie for control over scarce resources and forgotten spells.';
    const descriptionField = page.getByTestId('world-full-description');
    await descriptionField.fill(longDescription);
    await page.getByTestId('generate-ai-suggestions').click();
    await expect(page.getByTestId('ai-suggestion-preview')).toBeVisible();

    // Modify description
    await descriptionField.fill(longDescription + ' A new sentence.');

    // Verify outdated warning appears
    await expect(page.getByTestId('ai-description-outdated')).toBeVisible();
    await expect(page.getByText('自上次生成后，你的描述已发生变化。请重新生成建议以保持一致。')).toBeVisible();

    // Regenerate suggestions and verify warning disappears (mock responds instantly)
    await page.getByTestId('generate-ai-suggestions').click();
    await expect(page.getByTestId('ai-description-outdated')).not.toBeVisible();
    await expect(page.getByTestId('ai-suggestion-preview')).toBeVisible();
  });
});
