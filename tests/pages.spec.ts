import { expect, test, type Page } from "@playwright/test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fx, trackErrors } from "./helpers";

const out = join(__dirname, "..", "out");
const toolSlugs = readdirSync(join(out, "tools")).filter((f) => f.endsWith(".html")).map((f) => f.replace(".html", ""));
const blogSlugs = readdirSync(join(out, "blog")).filter((f) => f.endsWith(".html")).map((f) => f.replace(".html", ""));

const ROUTES = ["/", "/all-pages", "/about", "/contact", "/blog", "/privacy-policy", "/terms-and-conditions", "/this-page-does-not-exist", ...blogSlugs.map((s) => `/blog/${s}`), ...toolSlugs.filter((s) => s !== "edit-pdf").map((s) => `/tools/${s}`)];

const shotDir = join(__dirname, "..", "test-results", "shots");

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
}

async function noOverflow(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw, "page should not scroll horizontally").toBeLessThanOrEqual(cw + 1);
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`pages (${theme})`, () => {
    for (const route of ROUTES) {
      test(`${route}`, async ({ page }) => {
        const errors = trackErrors(page);
        await setTheme(page, theme);
        const res = await page.goto(route);
        if (route !== "/this-page-does-not-exist") expect(res?.status()).toBeLessThan(400);
        await expect(page.locator("h1").first()).toBeVisible();
        await page.waitForTimeout(400);
        await noOverflow(page);
        if (route.startsWith("/tools/") === false || ["/tools/compress-pdf", "/tools/merge-pdf", "/tools/word-to-pdf"].includes(route)) {
          await page.screenshot({ path: join(shotDir, `${theme}${route.replace(/\//g, "_") || "_home"}.png`), fullPage: route === "/" });
        }
        expect(errors).toEqual([]);
      });
    }
  });
}

test.describe("mobile", () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  for (const route of ["/", "/about", "/blog", "/contact", "/tools/compress-pdf", "/tools/merge-pdf", "/tools/pdf-forms", "/tools/excel-to-pdf"]) {
    test(`mobile ${route}`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      await page.waitForTimeout(400);
      await noOverflow(page);
      await page.screenshot({ path: join(shotDir, `mobile${route.replace(/\//g, "_") || "_home"}.png`), fullPage: true });
      expect(errors).toEqual([]);
    });
  }

  test("mobile menu opens", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: /Merge PDF/ }).first()).toBeVisible();
    await page.screenshot({ path: join(shotDir, "mobile_menu.png") });
  });
});

test("tool working states (screens)", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await setTheme(page, theme);
    await page.goto("/tools/compress-pdf");
    await page.getByTestId("file-input").setInputFiles(fx("sample.pdf"));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(shotDir, `${theme}_state_compress_loaded.png`) });
    await page.getByTestId("process-btn").click();
    await expect(page.getByTestId("result-card")).toBeVisible({ timeout: 60_000 });
    await page.screenshot({ path: join(shotDir, `${theme}_state_compress_done.png`) });
    await page.goto("/tools/pdf-forms");
    await page.getByTestId("file-input").setInputFiles(fx("form.pdf"));
    await page.waitForTimeout(2000);
    await page.screenshot({ path: join(shotDir, `${theme}_state_forms.png`) });
    await page.goto("/tools/merge-pdf");
    await page.locator('input[type="file"]').first().setInputFiles([fx("sample.pdf"), fx("form.pdf")]);
    await page.waitForTimeout(2000);
    await page.screenshot({ path: join(shotDir, `${theme}_state_merge.png`) });
    await page.goto("/tools/split-pdf");
    await page.locator('input[type="file"]').first().setInputFiles(fx("sample.pdf"));
    await page.waitForTimeout(2000);
    await page.screenshot({ path: join(shotDir, `${theme}_state_split.png`) });
  }
});
