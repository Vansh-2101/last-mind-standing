import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("docs", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER || "msedge",
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", console.error);
  await page.clock.install();
  await page.goto("http://localhost:5173");
  await page.waitForSelector("h1");
  await page.evaluate(() => document.fonts.ready);
  const shot = async (name) =>
    page.screenshot({ animations: "disabled", path: "docs/" + name + ".png" });
  await shot("lobby");
  await page.click(".cta");
  await page.click(".overlay button");
  await page.clock.fastForward(4200);
  await page.waitForSelector(".answers button");
  await shot("round");
  await page.locator(".answers button").first().click();
  await page.waitForSelector(".chosen");
  await page.clock.fastForward(90000);
  await shot("watch");
  await page.clock.fastForward(240000);
  await page.waitForSelector(".you");
  assert.equal(await page.locator("aside div").count(), 100);
  console.log(await page.evaluate(() => localStorage.profile));
  await shot("final");
} finally {
  await browser.close();
}
