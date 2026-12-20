import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { start } from "../server/app.js";
import { once } from "node:events";
process.env.PORT = "0";
const db = await MongoMemoryServer.create();
const server = await start(db.getUri());
let browser;
try {
  if (!server.listening) await once(server, "listening");
  browser = await chromium.launch({ channel: process.env.CHANNEL || "chrome" });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  page.setDefaultTimeout(5000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const url = "http://127.0.0.1:" + server.address().port;
  await page.goto(url);
  await page.getByText(/Your fridge is empty/).waitFor();
  await button("Add item").click();
  await page.getByLabel("Item name").fill("Blueberries");
  await page.getByLabel("Expiry date").fill("2035-01-01");
  await page.locator("dialog button.primary").click();
  await button("Edit Blueberries").click();
  await page.getByLabel("Quantity").fill("5");
  await button("Save changes").click();
  await page.getByText("5 pcs").waitFor();
  await page.reload();
  await page.getByText("5 pcs").waitFor();
  await page.getByRole("searchbox").fill("xyz");
  await button("Clear filters").click();
  await button("Remove Blueberries").click();
  await button("Cancel").click();
  await button("Remove Blueberries").click();
  await button("Remove").click();
  await page.getByText(/Your fridge is empty/).waitFor();
  console.log("Browser workflow passed");
  if (process.env.CAPTURE) {
    await mkdir("docs", { recursive: true });
    await page.goto("http://127.0.0.1:3000");
    await button("Edit Strawberries").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "docs/inventory.png", fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: /Use soon/ }).click();
    assert.equal(await page.locator(".food").count(), 4);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: "docs/mobile.png" });
  }
} finally {
  await browser?.close();
  server.close();
  await mongoose.disconnect();
  await db.stop();
}
