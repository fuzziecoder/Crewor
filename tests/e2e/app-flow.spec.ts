import { expect, test } from "@playwright/test";

test.describe("Crewor mobile app flow (390x844)", () => {
  test("1. Signed out: splash -> single-screen login without marketing chrome", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/, { timeout: 5000 });
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with email" })).toBeVisible();
    await expect(page.getByRole("button", { name: "New here? Create account" })).toBeVisible();
    await expect(page.getByText("18+ only. Free to apply.")).toBeVisible();

    // Must not show marketing/phase/admin/community strings
    await expect(page.getByText("Phase 0")).toHaveCount(0);
    await expect(page.getByText("Team Leader")).toHaveCount(0);
    await expect(page.getByText("Admin Console")).toHaveCount(0);
    await expect(page.getByText("Community")).toHaveCount(0);
  });

  test("2. First sign-in: choose Find work -> setup -> worker home with bottom nav", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    await page.getByRole("button", { name: /Find work/i }).click();
    await page.getByPlaceholder("Full name").fill("Meera Krishnan");
    await page.getByPlaceholder("Search or select city").fill("Chennai");
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page).toHaveURL(/\/events$/);
    const nav = page.getByRole("navigation", { name: "App navigation" });
    await expect(nav.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Map" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "My Shifts" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Chats" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Profile" })).toBeVisible();
    await expect(page.getByText("Community")).toHaveCount(0);

    // 3. Returning user: opening "/" skips login and lands straight on Home
    await page.goto("/");
    await expect(page).toHaveURL(/\/events$/);

    // Sign out returns to login
    await nav.getByRole("link", { name: "Profile" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("4. Shared event link while signed out -> login -> returns to that event", async ({ page }) => {
    await page.goto("/events/evt-wedding-chennai");
    await expect(page).toHaveURL(/\/login\?next=%2Fevents%2Fevt-wedding-chennai/);

    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page).toHaveURL(/\/onboarding\?next=%2Fevents%2Fevt-wedding-chennai/);

    await page.getByRole("button", { name: /Find work/i }).click();
    await page.getByPlaceholder("Full name").fill("Arjun Nair");
    await page.getByPlaceholder("Search or select city").fill("Chennai");
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page).toHaveURL(/\/events\/evt-wedding-chennai$/);
    await expect(page.getByRole("heading", { name: /Grand South Indian Wedding Catering/i })).toBeVisible();
  });
});
