import { randomBytes, createHash } from "node:crypto";
import mongoose from "mongoose";
import { app, Item } from "./app.js";
import { sampleItems } from "../shared/sample.js";

let pending;
async function connect(uri) {
  if (mongoose.connection.readyState === 1) return;
  pending ??= mongoose
    .connect(uri, {
      dbName: "chillist_demo",
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 6000,
    })
    .finally(() => {
      pending = undefined;
    });
  await pending;
}

export default async function hosted(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const uri = process.env.MONGODB_URI;
  if (!uri)
    return res
      .status(503)
      .json({ error: "Hosted database is not configured." });
  const cookie = req.headers.cookie?.match(
    /(?:^|;\s*)__Host-chillist=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  if (!cookie && req.method !== "GET") {
    return res
      .status(403)
      .json({ error: "Enable cookies and refresh to start a demo." });
  }
  const key = cookie || randomBytes(32).toString("hex");
  req.inventoryOwner = createHash("sha256").update(key).digest("hex");
  try {
    await connect(uri);
    if (!cookie) {
      await Item.insertMany(
        sampleItems().map((item) => ({ ...item, owner: req.inventoryOwner })),
      );
      res.setHeader(
        "Set-Cookie",
        `__Host-chillist=${key}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`,
      );
    }
    return app(req, res);
  } catch (error) {
    console.error("Inventory unavailable", error.name);
    return res
      .status(503)
      .json({ error: "Inventory unavailable. Please try again." });
  }
}
