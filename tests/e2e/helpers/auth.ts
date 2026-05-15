import type { Page } from "@playwright/test";

export const TEST_EMAIL = process.env.E2E_TEST_EMAIL ?? "";
export const TEST_PASSWORD = process.env.E2E_TEST_PASSWORD ?? "";
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "";

export function hasTestCredentials(): boolean {
  return !!(TEST_EMAIL && TEST_PASSWORD);
}

export function hasAdminCredentials(): boolean {
  return !!(ADMIN_EMAIL && ADMIN_PASSWORD);
}

export async function loginAs(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/login");
  await page.getByTestId("input-email").fill(email);
  await page.getByTestId("input-password").fill(password);
  await page.getByTestId("button-submit").click();
  await page.waitForURL("**/dashboard", { timeout: 30_000 });
}

export async function loginAsTestUser(page: Page): Promise<void> {
  await loginAs(page, TEST_EMAIL, TEST_PASSWORD);
}

export async function loginAsAdmin(page: Page): Promise<void> {
  await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD);
}
