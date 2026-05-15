import { test, expect } from "@playwright/test";
import { hasAdminCredentials, loginAsAdmin } from "../helpers/auth";

test.describe("Admin Panel", () => {
  test.beforeEach(() => {
    test.skip(
      !hasAdminCredentials(),
      "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run admin tests"
    );
  });

  test("admin panel loads with quick-link tiles", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin");
    await expect(page.getByTestId("link-admin-questions")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByTestId("link-admin-tests")).toBeVisible();
  });

  test("admin questions page has add button and search", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/questions");
    await expect(page.getByTestId("btn-add-question")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByTestId("input-search-questions")).toBeVisible();
    await expect(page.getByTestId("select-filter-category")).toBeVisible();
    await expect(page.getByTestId("select-filter-difficulty")).toBeVisible();
  });

  test("admin mock tests page has add button and search", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/mock-tests");
    await expect(page.getByTestId("btn-add-test")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByTestId("input-search-tests-admin")).toBeVisible();
  });

  test("bulk import page renders JSON textarea and preview button", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/bulk-import");
    await expect(page.getByTestId("textarea-json-input")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByTestId("btn-preview-import")).toBeVisible();
    await expect(page.getByTestId("btn-preview-import")).toBeDisabled();
  });

  test("bulk import preview validates JSON and shows results", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/bulk-import");

    const validJson = JSON.stringify(
      [
        {
          question: "What is the capital of India?",
          options: ["Mumbai", "Delhi", "Kolkata", "Chennai"],
          correctAnswer: 1,
          category: "ssc-cgl",
          explanation: "New Delhi is the capital of India.",
        },
      ],
      null,
      2
    );

    const textarea = page.getByTestId("textarea-json-input");
    await expect(textarea).toBeVisible({ timeout: 10_000 });
    await textarea.clear();
    await textarea.fill(validJson);
    await expect(page.getByTestId("btn-preview-import")).toBeEnabled();

    await page.getByTestId("btn-preview-import").click();
    await expect(page.getByTestId("preview-results")).toBeVisible({
      timeout: 15_000,
    });
  });

  test("admin notes page has add note button and search", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/notes");
    await expect(page.getByTestId("btn-add-note")).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByTestId("input-search-notes-admin")).toBeVisible();
  });
});
