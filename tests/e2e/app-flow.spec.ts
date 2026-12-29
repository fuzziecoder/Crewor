import { expect, test } from "@playwright/test";

test.describe("Crewor mobile app flow (390x844)", () => {
  test("1. Intro slides -> single-screen login without marketing chrome", async ({ page }) => {
    await page.goto("/intro");
    await expect(page.getByRole("heading", { name: "Find verified shifts" })).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("heading", { name: "Join your crew" })).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("heading", { name: "Get tracked pay" })).toBeVisible();
    await page.getByRole("button", { name: "Get started" }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with email" })).toBeVisible();
    await expect(page.getByText("18+ only. Free to apply.")).toBeVisible();
  });

  test("2. First sign-in -> worker home (TripGlide theme, top-right profile, pill dock)", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    await page.getByRole("button", { name: /Find work/i }).click();
    await page.getByPlaceholder("Full name").fill("Meera Krishnan");
    await page.getByPlaceholder("Search or select city").fill("Chennai");
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page).toHaveURL(/\/events$/);
    // Profile icon is in top-right header
    await expect(page.locator("header").getByRole("link", { name: "Profile" })).toBeVisible();
    // Floating pill bottom dock: Home, Map, Chat, Saved
    const nav = page.getByRole("navigation", { name: "App navigation" });
    await expect(nav.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Map" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Chat" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Saved" })).toBeVisible();

    // Returning user goes straight to Home
    await page.goto("/");
    await expect(page).toHaveURL(/\/events$/);
  });

  test("3. Shared event link while signed out -> login -> returns to event", async ({ page }) => {
    await page.goto("/events/evt-wedding-chennai");
    await expect(page).toHaveURL(/\/login\?next=%2Fevents%2Fevt-wedding-chennai/);
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await page.getByRole("button", { name: /Find work/i }).click();
    await page.getByPlaceholder("Full name").fill("Arjun Nair");
    await page.getByPlaceholder("Search or select city").fill("Chennai");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/events\/evt-wedding-chennai$/);
  });
});
