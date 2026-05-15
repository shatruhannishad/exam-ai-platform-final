import { test, expect } from "@playwright/test";
import {
  hasTestCredentials,
  TEST_EMAIL,
  TEST_PASSWORD,
} from "../helpers/auth";

test.describe("Authentication", () => {
  test("login page link navigates to register", async ({ page }) => {
    await page.goto("/login");
    await page.getByTestId("link-register").click();
    await expect(page).toHaveURL(/\/register/);
  });

  test("register page link navigates to login", async ({ page }) => {
    await page.goto("/register");
    await page.getByTestId("link-login").click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("login with invalid credentials stays on login page", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByTestId("input-email").fill("nobody@invalid-test-domain.xyz");
    await page.getByTestId("input-password").fill("wrongpassword123");
    await page.getByTestId("button-submit").click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
  });

  test("register form validation rejects mismatched passwords", async ({
    page,
  }) => {
    await page.goto("/register");
    await page.getByTestId("input-email").fill("test@example.com");
    await page.getByTestId("input-password").fill("password123");
    await page.getByTestId("input-confirm-password").fill("different999");
    await page.getByTestId("button-submit").click();
    await expect(page).toHaveURL(/\/register/, { timeout: 5_000 });
  });

  test.describe("With test credentials", () => {
    test.beforeEach(() => {
      test.skip(
        !hasTestCredentials(),
        "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run credential-based tests"
      );
    });

    test("login with valid credentials redirects to dashboard", async ({
      page,
    }) => {
      await page.goto("/login");
      await page.getByTestId("input-email").fill(TEST_EMAIL);
      await page.getByTestId("input-password").fill(TEST_PASSWORD);
      await page.getByTestId("button-submit").click();
      await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
      await expect(page.getByTestId("btn-nav-user-menu")).toBeVisible();
    });

    test("logout returns user to homepage", async ({ page }) => {
      await page.goto("/login");
      await page.getByTestId("input-email").fill(TEST_EMAIL);
      await page.getByTestId("input-password").fill(TEST_PASSWORD);
      await page.getByTestId("button-submit").click();
      await page.waitForURL("**/dashboard", { timeout: 30_000 });

      await page.getByTestId("btn-nav-user-menu").click();
      await page.getByText("Log out").click();
      await expect(page).toHaveURL("/", { timeout: 10_000 });
      await expect(page.getByTestId("btn-nav-login")).toBeVisible();
    });
  });
});
