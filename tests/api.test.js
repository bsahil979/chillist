import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { app } from "../server/app.js";
import { daysLeft, status } from "../shared/inventory.js";
const api = request(app);
const path = "/api/items";
const milk = {
  name: " Milk ",
  quantity: 1,
  unit: "L",
  category: "Dairy",
  expiry: "2028-02-29",
};
let db;
before(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
test("local calendar boundaries and leap year", () => {
  assert.equal(daysLeft("2028-03-01", "2028-02-28"), 2);
  assert.equal(daysLeft("2026-03-09", "2026-03-08"), 1);
  assert.deepEqual([-1, 0, 3, 4].map(status), [
    "Expired",
    "Use soon",
    "Use soon",
    "Fresh",
  ]);
});
test("create, list by expiry, edit and remove", async () => {
  await api.get(path).expect(200, []);
  const { body: item } = await api.post(path).send(milk).expect(201);
  assert.equal(item.name, "Milk");
  const url = path + "/" + item._id;
  const { body: other } = await api
    .post(path)
    .send({ ...milk, expiry: "2027-01-01" })
    .expect(201);
  await api.get(path).expect(200, [other, item]);
  await api
    .put(url)
    .send({ ...milk, quantity: 0.5 })
    .expect(200, { ...item, quantity: 0.5 });
  await api
    .put(url)
    .send({ ...milk, quantity: -1 })
    .expect(400);
  await api.get(path).expect(200, [other, { ...item, quantity: 0.5 }]);
  await api.delete(url).expect(204);
  await api.delete(url).expect(404);
  await api.put(url).send(milk).expect(404);
  await api.get(path).expect(200, [other]);
});
test("reject malformed requests", async () => {
  for (const invalid of [
    { quantity: 0 },
    { quantity: 0.0001 },
    { quantity: "1" },
    { name: " " },
    { unit: "unknown" },
    { category: "invalid" },
    { expiry: "2027-02-29" },
    { extra: 1 },
  ]) {
    await api
      .post(path)
      .send({ ...milk, ...invalid })
      .expect(400);
  }
  await api.post(path).type("json").send("{").expect(400);
  await api.delete(path + "/bad").expect(400);
});
