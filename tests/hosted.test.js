import { test } from "node:test";
import express from "express";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import request from "supertest";
import hosted from "../api/items.js";
test("Vercel API isolates demo visitors and protects edits", async (t) => {
  const db = await MongoMemoryServer.create();
  process.env.MONGODB_URI = db.getUri();
  t.after(async () => {
    await mongoose.disconnect();
    await db.stop();
  });
  const server = express();
  server.use(hosted);
  const api = request(server);
  const path = "/api/items";
  const session = async () => {
    const r = await api.get(path).expect(200);
    assert.equal(r.body.length, 10);
    assert.equal(r.body[0].owner, undefined);
    return r.headers["set-cookie"][0].split(";")[0];
  };
  const a = await session(),
    b = await session();
  const data = {
    name: "Melon",
    category: "Produce",
    quantity: 1,
    unit: "pcs",
    expiry: "2030-01-01",
  };
  await api.post(path).send(data).expect(403);
  const { body: item } = await api
    .post(path)
    .set("Cookie", a)
    .send(data)
    .expect(201);
  assert.equal(item.owner, undefined);
  const url = path + "/" + item._id;
  await api.put(url).set("Cookie", b).send(data).expect(404);
  await api.delete(url).set("Cookie", b).expect(404);
  await api
    .put(url)
    .set("Cookie", a)
    .send({ ...data, quantity: 2 })
    .expect(200);
  await api.delete(url).set("Cookie", a).expect(204);
});
