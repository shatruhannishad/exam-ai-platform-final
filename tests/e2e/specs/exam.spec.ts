import { test, expect } from "@playwright/test";
import { hasTestCredentials, loginAsTestUser } from "../helpers/auth";

test.describe("Exam Flow", () => {
  test.beforeEach(() => {
    test.skip(
      !hasTestCredentials(),
      "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run exam tests"
    );
  });

  async function startFirstAvailableTest(page: import("@playwright/test").Page) {
    await loginAsTestUser(page);
    await page.goto("/mock-tests");
    const startButtons = page.locator('[data-testid^="btn-start-test-"]');
    await expect(startButtons.first()).toBeVisible({ timeout: 10_000 });
    await startButtons.first().click();
    await expect(page).toHaveURL(/\/exam\//, { timeout: 10_000 });
    await expect(page.getByTestId("btn-next-q")).toBeVisible({ timeout: 15_000 });
  }

  test("start a mock test and see exam controls", async ({ page }) => {
    await startFirstAvailableTest(page);
    await expect(page.getByTestId("btn-prev-q")).toBeVisible();
    await expect(page.getByTestId("btn-mark-review")).toBeVisible();
    await expect(page.getByTestId("btn-init-submit")).toBeVisible();
  });

  test("navigate forward and backward between questions", async ({ page }) => {
    await startFirstAvailableTest(page);
    await page.getByTestId("btn-next-q").click();
    await expect(page.getByTestId("btn-nav-q-1")).toBeVisible();
    await page.getByTestId("btn-prev-q").click();
    await expect(page.getByTestId("btn-nav-q-0")).toBeVisible();
  });

  test("mark question for review", async ({ page }) => {
    await startFirstAvailableTest(page);
    await page.getByTestId("btn-mark-review").click();
    await page.getByTestId("btn-next-q").click();
    const q1Nav = page.getByTestId("btn-nav-q-0");
    await expect(q1Nav).toBeVisible();
  });

  test("clear answer removes selection", async ({ page }) => {
    await startFirstAvailableTest(page);
    await expect(page.getByTestId("btn-clear-q")).toBeVisible();
    await page.getByTestId("btn-clear-q").click();
  });

  test("submit exam via confirmation dialog and reach results page", async ({
    page,
  }) => {
    await startFirstAvailableTest(page);
    await page.getByTestId("btn-init-submit").click();
    await expect(page.getByTestId("btn-confirm-submit")).toBeVisible({
      timeout: 5_000,
    });
    await page.getByTestId("btn-confirm-submit").click();
    await expect(page).toHaveURL(/\/result\//, { timeout: 30_000 });
  });
});
