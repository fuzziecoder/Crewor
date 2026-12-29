import { expect, test } from "@playwright/test";

test("landing shell renders mobile-first with Crewor logo and no horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /event crews/i })).toBeVisible();
  await expect(page.getByAltText("crewor")).toBeVisible();

  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  expect(overflow).toBe(false);
});
