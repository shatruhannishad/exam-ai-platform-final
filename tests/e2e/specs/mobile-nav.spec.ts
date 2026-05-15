import { test, expect } from "@playwright/test";

test.describe("Mobile Navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("bottom tab bar shows all five tabs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("tab-home")).toBeVisible();
    await expect(page.getByTestId("tab-exams")).toBeVisible();
    await expect(page.getByTestId("tab-tests")).toBeVisible();
    await expect(page.getByTestId("tab-ranks")).toBeVisible();
  });

  test("desktop nav links are hidden on mobile", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("nav-mock-tests")).not.toBeVisible();
    await expect(page.getByTestId("nav-exams")).not.toBeVisible();
  });

  test("tab-home navigates to homepage", async ({ page }) => {
    await page.goto("/mock-tests");
    await page.getByTestId("tab-home").click();
    await expect(page).toHaveURL("/");
  });

  test("tab-tests navigates to mock tests", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("tab-tests").click();
    await expect(page).toHaveURL(/\/mock-tests/);
  });

  test("tab-ranks navigates to leaderboard", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("tab-ranks").click();
    await expect(page).toHaveURL(/\/leaderboard/);
  });

  test("tab-exams navigates to exams", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("tab-exams").click();
    await expect(page).toHaveURL(/\/exams/);
  });

  test("hamburger menu opens mobile nav drawer", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("btn-mobile-menu")).toBeVisible();
    await page.getByTestId("btn-mobile-menu").click();
    await expect(
      page.locator('[data-testid="nav-mobile-mock-tests"]')
    ).toBeVisible({ timeout: 3_000 });
    await expect(
      page.locator('[data-testid="nav-mobile-leaderboard"]')
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="nav-mobile-exams"]')
    ).toBeVisible();
  });

  test("mobile menu navigates to mock tests", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("btn-mobile-menu").click();
    await expect(
      page.locator('[data-testid="nav-mobile-mock-tests"]')
    ).toBeVisible({ timeout: 3_000 });
    await page.locator('[data-testid="nav-mobile-mock-tests"]').click();
    await expect(page).toHaveURL(/\/mock-tests/);
  });

  test("mobile menu shows login and signup buttons when not authenticated", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByTestId("btn-mobile-menu").click();
    await expect(page.getByTestId("btn-nav-login-mobile")).toBeVisible({
      timeout: 3_000,
    });
    await expect(page.getByTestId("btn-nav-signup-mobile")).toBeVisible();
  });

  test("bottom tab bar is hidden on exam pages", async ({ page }) => {
    await page.goto("/exam/test-id-nonexistent");
    await expect(page.getByTestId("tab-home")).not.toBeVisible();
    await expect(page.getByTestId("tab-tests")).not.toBeVisible();
  });
});
