import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { start } from "../server/app.js";
import { once } from "node:events";
import { dateKey } from "../shared/inventory.js";
process.env.PORT = "0";
const db = await MongoMemoryServer.create();
const server = await start(db.getUri());
let browser;
try {
  if (!server.listening) await once(server, "listening");
  browser = await chromium.launch({ channel: process.env.CHANNEL || "chrome" });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  context.setDefaultTimeout(5000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const url = "http://127.0.0.1:" + server.address().port;
  await page.goto(url);
  await page.getByText(/Your fridge is empty/).waitFor();
  if (process.env.CAPTURE) await mkdir("docs", { recursive: true });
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
  const sample = async (name, offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const response = await page.request.post(url + "/api/items", {
      data: {
        name,
        quantity: 1,
        unit: "pcs",
        category: "Produce",
        expiry: dateKey(date),
      },
    });
    assert.equal(response.status(), 201);
    return response.json();
  };
  await sample("Mango", 3);
  await sample("Apple", 4);
  await sample("Tomato", 0);
  await page.reload();
  await button("Edit Mango").waitFor();
  const names = () =>
    page
      .locator(".food")
      .evaluateAll((rows) =>
        rows.map((row) => row.lastElementChild.firstChild.textContent),
      );
  assert.deepEqual(await names(), ["Tomato", "Mango", "Apple"]);
  await page.getByLabel("Sort by").selectOption("Name");
  assert.deepEqual(await names(), ["Apple", "Mango", "Tomato"]);
  await page.getByRole("button", { name: /Use soon/ }).click();
  assert.deepEqual(await names(), ["Mango", "Tomato"]);
  assert.equal(await page.locator(".badge.amber").count(), 2);
  await button("Edit Mango").click();
  await page.getByLabel("Quantity").fill("0");
  await button("Save changes").click();
  assert.ok(
    await page
      .getByLabel("Quantity")
      .evaluate((el) => el.validity.rangeUnderflow),
  );
  await page.locator("#quantity-help").waitFor();
  if (process.env.CAPTURE)
    await page.screenshot({ path: "docs/validation.png" });
  await page.getByLabel("Quantity").fill("2");
  if (process.env.CAPTURE) await page.screenshot({ path: "docs/editor.png" });
  const other = await page.context().newPage();
  await other.goto(url);
  await other.getByRole("button", { name: "Remove Mango" }).click();
  await other.getByRole("button", { name: "Remove", exact: true }).click();
  await other.getByRole("dialog").waitFor({ state: "hidden" });
  await other.close();
  await button("Save changes").click();
  await page.getByRole("status").waitFor();
  assert.deepEqual(await names(), ["Tomato"]);
  if (process.env.CAPTURE) await page.screenshot({ path: "docs/recovery.png" });
  await button("Dismiss").click();
  console.log(
    "Browser CRUD, validation, sorting, filtering and stale edit recovery passed",
  );
  if (process.env.CAPTURE) {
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
