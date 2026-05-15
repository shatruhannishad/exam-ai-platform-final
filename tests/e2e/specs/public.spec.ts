import { test, expect } from "@playwright/test";

test.describe("Public Pages", () => {
  test("homepage loads with hero and navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("nav-logo")).toBeVisible();
    await expect(page.getByTestId("btn-nav-signup")).toBeVisible();
    await expect(page.getByTestId("btn-start-mock-test")).toBeVisible();
  });

  test("mock tests page renders search and filter UI", async ({ page }) => {
    await page.goto("/mock-tests");
    await expect(page.getByTestId("input-search-tests")).toBeVisible();
    await expect(page.getByTestId("select-category")).toBeVisible();
    const testCards = page.locator('[data-testid^="card-test-"]');
    await expect(testCards.first()).toBeVisible({ timeout: 10_000 });
  });

  test("mock tests search hides non-matching results", async ({ page }) => {
    await page.goto("/mock-tests");
    await expect(page.getByTestId("input-search-tests")).toBeVisible();
    await page.getByTestId("input-search-tests").fill("zzz_no_match_xyz_9999");
    await expect(
      page.locator('[data-testid^="card-test-"]')
    ).toHaveCount(0, { timeout: 5_000 });
  });

  test("leaderboard page renders period and category tabs", async ({ page }) => {
    await page.goto("/leaderboard");
    await expect(page.getByTestId("tabs-leaderboard")).toBeVisible();
    await expect(page.getByTestId("btn-period-all")).toBeVisible();
    await expect(page.getByTestId("btn-period-weekly")).toBeVisible();
    await expect(page.getByTestId("btn-period-monthly")).toBeVisible();
  });

  test("leaderboard period tabs switch correctly", async ({ page }) => {
    await page.goto("/leaderboard");
    await page.getByTestId("btn-period-weekly").click();
    await expect(page.getByTestId("btn-period-weekly")).toHaveClass(/bg-primary/);
    await page.getByTestId("btn-period-monthly").click();
    await expect(page.getByTestId("btn-period-monthly")).toHaveClass(/bg-primary/);
  });

  test("pricing page shows plan cards with upgrade buttons", async ({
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

  test("exams page renders search input", async ({ page }) => {
    await page.goto("/exams");
    await expect(page.getByTestId("input-search-exams")).toBeVisible();
  });

  test("login page has all required form fields", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByTestId("input-email")).toBeVisible();
    await expect(page.getByTestId("input-password")).toBeVisible();
    await expect(page.getByTestId("button-submit")).toBeVisible();
    await expect(page.getByTestId("button-google-login")).toBeVisible();
    await expect(page.getByTestId("link-register")).toBeVisible();
  });

  test("register page has all required form fields", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByTestId("input-email")).toBeVisible();
    await expect(page.getByTestId("input-password")).toBeVisible();
    await expect(page.getByTestId("input-confirm-password")).toBeVisible();
    await expect(page.getByTestId("button-submit")).toBeVisible();
    await expect(page.getByTestId("link-login")).toBeVisible();
  });

  test("desktop nav links navigate to correct pages", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("nav-mock-tests").click();
    await expect(page).toHaveURL(/\/mock-tests/);

    await page.getByTestId("nav-leaderboard").click();
    await expect(page).toHaveURL(/\/leaderboard/);

    await page.getByTestId("nav-exams").click();
    await expect(page).toHaveURL(/\/exams/);

    await page.getByTestId("nav-logo").click();
    await expect(page).toHaveURL("/");
  });
});
