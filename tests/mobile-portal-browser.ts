import { mkdir } from "node:fs/promises";
import { chromium, expect, type Page } from "@playwright/test";

const base = process.env.PLATFORM_TEST_URL || "http://127.0.0.1:5187";
const output = "test-results/mobile-portal";
await mkdir(output, { recursive: true });

async function checkPageWidth(page: Page, width: number) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE });
try {
  for (const [width, height] of [[320, 568], [360, 740], [390, 844], [430, 932], [844, 390], [1440, 900]]) {
    const phone = width < 1000;
    const narrow = width <= 640;
    const page = await browser.newPage({
      viewport: { width, height }, isMobile: phone, hasTouch: phone,
      deviceScaleFactor: phone ? 2 : 1, reducedMotion: "reduce",
    });
    await page.goto(base + "/#/");
    await expect(page.getByRole("heading", { name: "Csatatér.", exact: true })).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
      const images = [...document.querySelectorAll<HTMLImageElement>(".club-home img")];
      for (const image of images) image.loading = "eager";
      await Promise.all(images.map(image => image.decode()));
    });
    await checkPageWidth(page, width);
    if (phone) {
      const links = page.locator(".club-header a, .club-footer nav a");
      for (const link of await links.all()) {
        const bounds = await link.boundingBox();
        expect(bounds?.width, await link.innerText()).toBeGreaterThanOrEqual(44);
        expect(bounds?.height, await link.innerText()).toBeGreaterThanOrEqual(44);
      }
    }
    const launch = page.getByRole("link", { name: /Játék indítása/ });
    if (narrow) await expect(launch).toBeInViewport({ ratio: 1 });
    for (const image of await page.locator(".club-home picture img").all()) {
      expect(await image.evaluate(image => (image as HTMLImageElement).currentSrc.endsWith("-mobile.webp"))).toBe(narrow);
    }
    const cards = page.locator(".cast-line article");
    const first = (await cards.nth(0).boundingBox())!;
    const second = (await cards.nth(1).boundingBox())!;
    if (narrow) {
      expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
      const portrait = (await cards.first().locator("img").boundingBox())!;
      expect(portrait.width).toBeGreaterThan(100);
      for (const card of await cards.all()) {
        const name = await card.getByRole("heading").innerText();
        const button = card.getByRole("button", { name: name + " kisfilmje" });
        const bounds = (await button.boundingBox())!;
        await button.tap({ position: { x: bounds.width * 0.75, y: bounds.height / 2 } });
        const dialog = page.getByRole("dialog", { name: name + " hősválasztása" });
        await expect(dialog.getByRole("button", { name: "Bezárás" })).toBeInViewport({ ratio: 1 });
        await dialog.getByRole("button", { name: "Bezárás" }).tap();
        await expect(dialog).toHaveCount(0);
      }
    } else {
      expect(second.y).toBe(first.y);
    }
    if (width === 390) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.screenshot({ path: output + "/after.png", fullPage: true, scale: "css" });
    }
    if (phone) {
      for (const name of ["Hősök", "Arénák", "Ranglista", "Belépés", "Regisztráció"]) {
        const link = page.locator(".club-header").getByRole("link", { name, exact: true });
        const href = await link.getAttribute("href");
        await link.tap();
        await expect(page).toHaveURL(url => url.hash === href);
        await expect(page.locator("main h1")).toBeVisible();
        await checkPageWidth(page, width);
      }
    }
    console.log(width + " × " + height + " OK");
    await page.close();
  }
} finally {
  await browser.close();
}
