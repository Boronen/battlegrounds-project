import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { chromium, expect, type Page } from "@playwright/test";

const base = process.env.PLATFORM_TEST_URL;
if (!base || !["127.0.0.1", "localhost"].includes(new URL(base).hostname)) {
  throw Error(
    "A tesztfiókok létrehozásához adj meg elkülönített helyi PLATFORM_TEST_URL címet.",
  );
}
const output = "test-results/community";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.BROWSER_EXECUTABLE,
});
const errors: string[] = [];
const id = randomBytes(5).toString("hex");
const password = randomBytes(18).toString("hex");
const alice = "alma" + id,
  bob = "bela" + id;
async function register(page: Page, name: string) {
  await page.goto(base + "/#/regisztracio");
  await page.getByLabel("Felhasználónév", { exact: true }).fill(name);
  await page.getByLabel("E-mail", { exact: true }).fill(name + "@example.test");
  await page.getByLabel("Jelszó", { exact: true }).fill(password);
  await page.getByLabel("Jelszó ismét").fill(password);
  await page.getByRole("button", { name: "Fiók létrehozása" }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    colorScheme: "light",
  });
  const guest = await browser.newPage({
    viewport: { width: 390, height: 844 },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  for (const p of [page, guest])
    p.on("pageerror", (e) => errors.push(p.url() + "\n" + (e.stack || e.message)));
  await page.route("https://www.youtube.com/**", route => route.abort());
  for (const [name, path, title] of [
    ["kezdolap", "/", "Csatatér."],
    ["arena", "/arena", "A csatatér"],
    ["hosalbum", "/hosok", "Hősalbum"],
  ]) {
    for (const [p, screen] of [
      [page, "desktop"],
      [guest, "mobile"],
    ] as const) {
      await p.goto(base + "/#" + path);
      await expect(p.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await p.evaluate(async () => {
        await document.fonts.ready;
        const images = [...document.images].filter(img => img.getClientRects().length);
        for (const img of images) img.loading = "eager";
        await Promise.all(images.map(img => img.decode()));
      });
      await p.screenshot({
        path: output + "/" + name + "-" + screen + ".png",
        fullPage: true,
        animations: "disabled",
      });
      assert.ok(await p.locator("html").evaluate(node => node.scrollWidth <= innerWidth));
    }
  }
  await page.getByLabel("Hős kiválasztása").selectOption("original-2");
  await page.getByText("Padlógáz", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Pick előnézete" }).click();
  await expect
    .poll(() =>
      page
        .locator("dialog video")
        .evaluate((v: HTMLVideoElement) => v.currentTime),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Bezárás" }).click();
  await guest.getByLabel("Hős kiválasztása").selectOption("original-4");
  await guest.getByRole("button", { name: "Pick előnézete" }).click();
  await expect(guest.locator("dialog img")).toHaveAttribute(
    "src",
    /placeholder.webp$/,
  );
  await guest.keyboard.press("Escape");
  await page.goto(base + "/#/arena");
  await page.getByRole("button", { name: "Következő aréna" }).click();
  await page.getByRole("button", { name: "Összes aréna" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Cédrusliget/ })
    .click();
  await expect(page.locator(".arena-display figcaption")).toContainText(
    "Cédrusliget",
  );
  await register(page, alice);
  await register(guest, bob);
  const bio = "A privát meccseken új hősöket próbálok ki.";
  await page.getByLabel("Bemutatkozás").fill(bio);
  await page.getByRole("button", { name: "Profil mentése" }).click();
  await expect(page.locator(".profile-bio")).toHaveText(bio);
  await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
  await page.screenshot({ path: output + "/profil-desktop.png" });
  const bytes = Buffer.from(
    "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
    "base64",
  );
  for (const label of ["Profilkép", "Borítókép"]) {
    await page.getByLabel(label, { exact: true }).setInputFiles({
      name: "proba.gif",
      mimeType: "image/gif",
      buffer: bytes,
    });
    await page.getByRole("button", { name: label + " feltöltése" }).click();
    await expect(
      page.locator(label === "Profilkép" ? ".profile-face" : ".profile-banner"),
    ).toHaveAttribute("src", /\/api\/images\//);
  }
  await page.getByLabel("Jelszó a törlés kéréséhez").fill(password);
  await page.getByRole("button", { name: "Fióktörlés kérése" }).click();
  await page.getByRole("button", { name: "Törlés visszavonása" }).click();
  await expect(
    page.getByRole("button", { name: "Fióktörlés kérése" }),
  ).toBeVisible();
  await page.goto(base + "/#/profil/" + bob);
  await page.getByRole("button", { name: "Barátmeghívó küldése" }).click();
  await page.getByText("Függő barátkérelem.", { exact: false }).waitFor();
  await guest.goto(base + "/#/baratok");
  await guest.getByRole("button", { name: alice }).click();
  await guest.getByRole("button", { name: "Elfogadás" }).click();
  await guest.getByRole("button", { name: "Üzenet", exact: true }).click();
  await page.getByRole("button", { name: "Barátok", exact: true }).click();
  await page.getByRole("button", { name: bob }).click();
  const actions = page.getByRole("navigation", { name: "Játékosműveletek" });
  assert.deepEqual(await actions.locator("a,button").allTextContents(), [
    "Profil ↗",
    "Meghívás játékba",
    "Üzenet",
    "Törlés",
  ]);
  await actions.getByRole("button", { name: "Üzenet", exact: true }).click();
  for (const [sender, recipient, message] of [
    [page, guest, "Szia, indulhat a meccs?"],
    [guest, page, "Indulhat!"],
  ] as const) {
    await sender
      .getByRole("textbox", { name: "Üzenet", exact: true })
      .fill(message);
    await sender.getByRole("button", { name: "Küldés", exact: true }).click();
    await recipient.getByRole("log").getByText(message).waitFor();
  }
  await guest.reload();
  await guest.getByRole("button", { name: alice }).click();
  await guest.getByRole("button", { name: "Üzenet", exact: true }).click();
  await guest.getByRole("log").getByText("Indulhat!").waitFor();
  await actions.getByRole("button", { name: "Meghívás játékba" }).click();
  await expect(
    actions.getByRole("button", { name: "Játékmeghívó elküldve" }),
  ).toBeVisible();
  await page.screenshot({ path: output + "/baratpanel.png" });
  await guest.getByRole("button", { name: "Csatlakozás a játékhoz" }).click();
  await expect(guest.getByText("2 / 8 játékos")).toBeVisible();
  await guest.getByRole("button", { name: "Barátok", exact: true }).click();
  const mobilePanel = guest.getByRole("dialog");
  await mobilePanel.getByRole("button", { name: alice }).click();
  await mobilePanel.getByRole("link", { name: /Profil/ }).click();
  await expect(mobilePanel).not.toBeVisible();
  await expect(guest.getByRole("heading", { name: alice })).toBeVisible();
  await expect(
    guest.getByText("Már barátok vagytok.", { exact: false }),
  ).toBeVisible();
  await page.goto(base + "/#/gyakorlas");
  await page.getByRole("button", { name: "Mérkőzés indítása" }).click();
  await page.locator(".hero-offer").first().click();
  await page.getByRole("button", { name: "Tovább a játékhoz" }).click();
  await page.locator(".shop .unit").first().click();
  await page.locator(".hand .unit").first().click();
  await page.locator(".board .unit").first().waitFor();
  await page
    .locator(".arena")
    .screenshot({ path: output + "/jatektabla.png", animations: "disabled" });
  assert.deepEqual(errors, []);
  console.log(
    "Comet: három nézet, mobil és asztali megjelenés, pick, GIF, törlés visszavonása, meghívás és kétirányú chat rendben.",
  );
} finally {
  await browser.close();
}
