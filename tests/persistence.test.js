import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "../server/app.js";
import { openLocalDatabase } from "../server/localDatabase.js";

test("local inventory survives stopping and restarting MongoDB", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "chillist-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  async function withDatabase(check) {
    const db = await openLocalDatabase(directory);
    try {
      await mongoose.connect(db.getUri("chillist"));
      await check();
    } finally {
      await mongoose.disconnect();
      await db.stop({ doCleanup: false });
    }
  }
  let saved;
  await withDatabase(async () => {
    const result = await request(app)
      .post("/api/items")
      .send({
        name: "Mango",
        quantity: 2,
        category: "Produce",
        unit: "pcs",
        expiry: "2030-01-01",
      })
      .expect(201);
    saved = result.body;
  });
  await withDatabase(async () => {
    const result = await request(app).get("/api/items").expect(200);
    assert.deepEqual(result.body, [saved]);
  });
});
