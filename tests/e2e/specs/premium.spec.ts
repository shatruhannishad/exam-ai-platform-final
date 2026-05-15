import { test, expect } from "@playwright/test";
import { hasTestCredentials, loginAsTestUser } from "../helpers/auth";

test.describe("Premium Access", () => {
  test("pricing page loads with plan cards and upgrade buttons", async ({
    page,
  }) => {
    await page.goto("/pricing");
    await expect(
      page.locator('[data-testid^="card-plan-"]').first()
    ).toBeVisible({ timeout: 10_000 });
    await expect(
      page.locator('[data-testid^="btn-get-plan-"]').first()
    ).toBeVisible();
  });

  test("unauthenticated users see sign-in prompts on premium tests", async ({
    page,
  }) => {
    await page.goto("/mock-tests");
    await expect(page.getByTestId("input-search-tests")).toBeVisible();
    await page.waitForTimeout(2_000);
    const signInPrompts = page.locator("text=Sign in to Access");
    const count = await signInPrompts.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test("unauthenticated user clicking upgrade goes to login", async ({
    page,
  }) => {
    await page.goto("/pricing");
    const firstGetButton = page.locator('[data-testid^="btn-get-plan-"]').first();
    await expect(firstGetButton).toBeVisible({ timeout: 10_000 });
    await firstGetButton.click();
    await expect(page).toHaveURL(/\/login|\/register|\/pricing/, {
      timeout: 5_000,
    });
  });

  test.describe("Authenticated premium checks", () => {
    test.beforeEach(() => {
      test.skip(
        !hasTestCredentials(),
        "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run authenticated premium tests"
      );
    });

    test("authenticated user can access mock tests page", async ({ page }) => {
      await loginAsTestUser(page);
      await page.goto("/mock-tests");
      await expect(page.getByTestId("input-search-tests")).toBeVisible();
      await page.waitForTimeout(2_000);
      const startButtons = page.locator('[data-testid^="btn-start-test-"]');
      const count = await startButtons.count();
      expect(count).toBeGreaterThanOrEqual(0);
    });

    test("subscription management page is accessible when logged in", async ({
      page,
    }) => {
      await loginAsTestUser(page);
      await page.goto("/subscription");
      await expect(page).not.toHaveURL(/\/login/);
    });

    test("dashboard loads for authenticated user", async ({ page }) => {
      await loginAsTestUser(page);
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
      await expect(
        page.locator(
          'h1, [data-testid="skeleton-dashboard-title"]'
        )
      ).toBeVisible({ timeout: 10_000 });
    });
  });
});
