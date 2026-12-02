import { expect, test } from "@playwright/test";

test("VAEL storefront renders and the entrance transition completes", async ({ page }, testInfo) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle(/VAEL/i);

  const canvas = page.locator("canvas").first();
  await expect(canvas).toBeVisible({ timeout: 90_000 });
  await expect
    .poll(async () => canvas.evaluate((element: HTMLCanvasElement) => element.width), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
  await expect
    .poll(async () => canvas.evaluate((element: HTMLCanvasElement) => element.height), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);

  await expect(page.getByRole("button", { name: /ENTER VAEL/i })).toBeVisible({
    timeout: 90_000,
  });

  await page.screenshot({
    path: testInfo.outputPath("vael-exterior.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: /ENTER VAEL/i }).click();
  await expect(page.getByRole("button", { name: "Exterior" })).toBeVisible({
    timeout: 20_000,
  });

  await page.screenshot({
    path: testInfo.outputPath("vael-interior.png"),
    fullPage: true,
  });

  expect(pageErrors, "Uncaught browser errors").toEqual([]);
});
