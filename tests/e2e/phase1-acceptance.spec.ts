import { expect, test } from "@playwright/test";

test("full mobile wedding catering journey across screens", async ({ page }) => {
  // 1. Public event list & filter
  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "Find shifts" })).toBeVisible();
  await expect(page.getByText("Grand South Indian Wedding Catering")).toBeVisible();

  // 2. Agency WhatsApp import flags missing fields & requires approval
  await page.goto("/agency/events/new");
  await page.getByRole("button", { name: "Extract fields" }).click();
  await expect(page.getByText("Flagged missing fields")).toBeVisible();
  await page.getByRole("button", { name: "Approve & Publish Event" }).click();
  await expect(page.getByText("Approved & Published")).toBeVisible();

  // 3. Worker event detail -> apply
  await page.goto("/events/evt-wedding-chennai");
  await page.getByRole("button", { name: /Apply in one tap/i }).click();
  await expect(page.getByText(/Applied/)).toBeVisible();

  // 4. Worker accepts offer
  await page.goto("/applications");
  await page.getByRole("button", { name: "Accept offer" }).click();
  await expect(page.getByText("confirmed")).toBeVisible();

  // 5. Private event group
  await page.goto("/events/evt-wedding-chennai/group");
  await expect(page.getByRole("heading", { name: "Private event group" })).toBeVisible();

  // 6. Team leader QR check-in + duplicate scan block
  await page.goto("/leader/team");
  await page.getByPlaceholder("CRW-2027-KAV-0042").fill("CRW-2027-KAV-0042");
  await page.getByRole("button", { name: "Record check-in" }).click();
  await expect(page.getByText(/Checked in Meera Krishnan/i)).toBeVisible();
  await page.getByPlaceholder("CRW-2027-KAV-0042").fill("CRW-2027-KAV-0042");
  await page.getByRole("button", { name: "Record check-in" }).click();
  await expect(page.getByText(/Duplicate scan blocked/i)).toBeVisible();

  // 7. Report an issue
  await page.goto("/events/evt-wedding-chennai/report");
  await expect(page.getByRole("heading", { name: "Report issue" })).toBeVisible();

  // 8. Worker payments & dispute
  await page.goto("/payments");
  await expect(page.getByText("₹1,200")).toBeVisible();
});
