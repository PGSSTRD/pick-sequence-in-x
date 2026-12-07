import { expect, test } from "@playwright/test";

async function demonstrate(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: /play the letter sequence/i }).click();
  await expect(page.getByText(/Touch the squares in the same order/)).toBeVisible({
    timeout: 5_000,
  });
}

async function selectSequence(page: import("@playwright/test").Page, sequence: number[]) {
  for (let index = 0; index < sequence.length; index += 1) {
    await page.locator(`[data-square="${sequence[index]}"]`).click();
    if (index < sequence.length - 1) {
      await expect(page.locator(`[data-square="${sequence[index + 1]}"]`)).toBeEnabled();
    }
  }
}

test("plays every supplied trial offline and preserves completion", async ({ page, context }) => {
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith("http://127.0.0.1:4173")) {
      externalRequests.push(request.url());
    }
  });
  await page.goto("/?cr_lang=english");
  await expect(page.getByRole("heading", { name: "Pick Sequence in X" })).toBeVisible();
  await expect(page.locator("[data-square]")).toHaveCount(9);
  await demonstrate(page);
  await selectSequence(page, [1, 2, 5]);
  await expect(page.getByAltText("You spelled dip")).toBeVisible();
  await expect(page.getByText("Trial 2 of 3")).toBeVisible({ timeout: 3_000 });

  await demonstrate(page);
  await selectSequence(page, [1, 8, 5]);
  await expect(page.getByAltText("You spelled cab")).toBeVisible();
  await expect(page.getByText("Trial 3 of 3")).toBeVisible({ timeout: 3_000 });

  await demonstrate(page);
  await selectSequence(page, [3, 7, 8, 5]);
  await expect(page.getByRole("heading", { name: "You completed all the activities!" })).toBeVisible({
    timeout: 3_000,
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "You completed all the activities!" })).toBeVisible();
  expect(externalRequests).toEqual([]);
  await context.close();
});
