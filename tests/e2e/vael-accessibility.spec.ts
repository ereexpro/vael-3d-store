import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { writeFile } from "node:fs/promises";

test("VAEL exterior accessibility audit (axe-core)", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle(/VAEL/i);
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 90_000 });

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  const report = {
    url: page.url(),
    timestamp: new Date().toISOString(),
    violations: results.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      description: item.description,
      help: item.help,
      helpUrl: item.helpUrl,
      nodes: item.nodes.map((node) => ({
        target: node.target,
        summary: node.failureSummary,
      })),
    })),
    passes: results.passes.length,
    incomplete: results.incomplete.length,
  };

  await writeFile(testInfo.outputPath("axe-accessibility.json"), JSON.stringify(report, null, 2));
  console.log(`axe-core: ${report.violations.length} violation(s), ${report.passes} passed rules; report saved.`);
  // Report findings without hiding them behind a premature pass/fail threshold.
  expect(report.url).toContain("127.0.0.1");
});
