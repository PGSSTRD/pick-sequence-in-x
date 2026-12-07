import { expect, test } from "@playwright/test";

async function demonstrate(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "Physical sequence lever" }).click();
  await expect(page.locator(".machine-display-readout")).toContainText("Touch the squares", {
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
  test.setTimeout(180_000);
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith("http://127.0.0.1:4173")) {
      externalRequests.push(request.url());
    }
  });
  await page.goto("/?cr_lang=english");
  await expect(page.getByRole("heading", { name: "Pick Sequence in X" })).toBeVisible();
  await expect(page.locator("[data-square]")).toHaveCount(9);
  const trials = [
    { word: "dip", sequence: [1, 2, 5] },
    { word: "cab", sequence: [1, 8, 5] },
    { word: "flag", sequence: [3, 7, 8, 5] },
    { word: "bat", sequence: [2, 6, 9] },
    { word: "can", sequence: [4, 1, 7] },
    { word: "cap", sequence: [8, 3, 5] },
    { word: "cat", sequence: [2, 9, 4] },
    { word: "man", sequence: [6, 1, 8] },
    { word: "map", sequence: [3, 7, 2] },
    { word: "mat", sequence: [9, 4, 1] },
    { word: "pan", sequence: [5, 2, 9] },
  ];
  for (const [index, trial] of trials.entries()) {
    await demonstrate(page);
    await selectSequence(page, trial.sequence);
    await expect(page.getByAltText(`You spelled ${trial.word}`)).toBeVisible();
    if (index < trials.length - 1) {
      await expect(page.getByText(`Trial ${index + 2} of ${trials.length}`)).toBeVisible({
        timeout: 10_000,
      });
    }
  }
  await expect(page.getByRole("heading", { name: "You completed all the activities!" })).toBeVisible({
    timeout: 10_000,
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "You completed all the activities!" })).toBeVisible();
  expect(externalRequests).toEqual([]);
  await context.close();
});
