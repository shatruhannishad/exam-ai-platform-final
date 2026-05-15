import { test, expect } from "@playwright/test";
import { hasTestCredentials, loginAsTestUser } from "../helpers/auth";

test.describe("AI Doubt Solver", () => {
  test.beforeEach(() => {
    test.skip(
      !hasTestCredentials(),
      "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run AI doubt tests"
    );
  });

  async function openExam(page: import("@playwright/test").Page) {
    await loginAsTestUser(page);
    await page.goto("/mock-tests");
    const startButtons = page.locator('[data-testid^="btn-start-test-"]');
    await expect(startButtons.first()).toBeVisible({ timeout: 10_000 });
    await startButtons.first().click();
    await expect(page).toHaveURL(/\/exam\//, { timeout: 10_000 });
    await expect(page.getByTestId("btn-ai-doubt-toggle")).toBeVisible({
      timeout: 15_000,
    });
  }

  test("AI doubt toggle button is visible during exam", async ({ page }) => {
    await openExam(page);
    await expect(page.getByTestId("btn-ai-doubt-toggle")).toBeVisible();
  });

  test("chat panel opens when toggle is clicked", async ({ page }) => {
    await openExam(page);
    await page.getByTestId("btn-ai-doubt-toggle").click();
    await expect(page.getByTestId("input-ai-doubt")).toBeVisible({
      timeout: 5_000,
    });
    await expect(page.getByTestId("btn-ai-doubt-send")).toBeVisible();
  });

  test("send button is disabled when input is empty", async ({ page }) => {
    await openExam(page);
    await page.getByTestId("btn-ai-doubt-toggle").click();
    await expect(page.getByTestId("input-ai-doubt")).toBeVisible({
      timeout: 5_000,
    });
    await expect(page.getByTestId("btn-ai-doubt-send")).toBeDisabled();
  });

  test("send button enables when text is typed", async ({ page }) => {
    await openExam(page);
    await page.getByTestId("btn-ai-doubt-toggle").click();
    await expect(page.getByTestId("input-ai-doubt")).toBeVisible({
      timeout: 5_000,
    });
    await page.getByTestId("input-ai-doubt").fill("What is the capital of India?");
    await expect(page.getByTestId("btn-ai-doubt-send")).toBeEnabled();
  });

  test("sending a message clears the input field", async ({ page }) => {
    await openExam(page);
    await page.getByTestId("btn-ai-doubt-toggle").click();
    await expect(page.getByTestId("input-ai-doubt")).toBeVisible({
      timeout: 5_000,
    });
    await page.getByTestId("input-ai-doubt").fill("What is the capital of India?");
    await page.getByTestId("btn-ai-doubt-send").click();
    await expect(page.getByTestId("input-ai-doubt")).toHaveValue("", {
      timeout: 5_000,
    });
  });

  test("chat panel can be closed by clicking toggle again", async ({
    page,
  }) => {
    await openExam(page);
    await page.getByTestId("btn-ai-doubt-toggle").click();
    await expect(page.getByTestId("input-ai-doubt")).toBeVisible({
      timeout: 5_000,
    });
    await page.getByTestId("btn-ai-doubt-toggle").click();
    await expect(page.getByTestId("input-ai-doubt")).not.toBeVisible({
      timeout: 3_000,
    });
  });
});
