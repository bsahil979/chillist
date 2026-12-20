import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { categories, units } from "../shared/inventory.js";

const fields = z.strictObject({
  name: z.string().trim().min(1).max(60),
  quantity: z.number().min(0.001).max(99999),
  unit: z.enum(units),
  category: z.enum(categories),
  expiry: z.iso.date().refine((value) => value >= "0001-01-01"),
});
export const Item = mongoose.model(
  "Item",
  new mongoose.Schema(
    {
      name: { type: String, required: true },
      quantity: { type: Number, required: true },
      unit: { type: String, enum: units, required: true },
      category: { type: String, enum: categories, required: true },
      expiry: { type: String, required: true, index: true },
    },
    { versionKey: false },
  ),
);
export const app = express();
app.use(express.json({ limit: "8kb" }));
const route = "/api/items";
app.get(route, async (req, res) =>
  res.json(await Item.find().sort({ expiry: 1, name: 1 })),
);
function validate(req, res, next) {
  const result = fields.safeParse(req.body);
  if (!result.success)
    return res
      .status(400)
      .json({
        error:
          "Invalid " +
          (result.error.issues[0].path[0] || "item") +
          ". Check your details.",
      });
  req.item = result.data;
  next();
}
app.post(route, validate, async (req, res) =>
  res.status(201).json(await Item.create(req.item)),
);
app.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id))
    return res.status(400).json({ error: "Invalid item ID." });
  next();
});
app.put(route + "/:id", validate, async (req, res) => {
  const item = await Item.findByIdAndUpdate(req.params.id, req.item, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!item)
    return res
      .status(404)
      .json({ error: "Item no longer exists. Refresh the list." });
  res.json(item);
});
app.delete(route + "/:id", async (req, res) => {
  if (!(await Item.findByIdAndDelete(req.params.id)))
    return res
      .status(404)
      .json({ error: "Item already removed. Refresh the list." });
  res.sendStatus(204);
});
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Unknown endpoint." }),
);
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "Invalid JSON." });
  if (err.status === 413)
    return res.status(413).json({ error: "Request too large." });
  console.error(err.name);
  res
    .status(500)
    .json({ error: "Could not access inventory. Please try again." });
});
export async function start(uri, seed = []) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  if (seed.length)
    await Item.insertMany(seed.map((item) => fields.parse(item)));
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, "127.0.0.1", () =>
    console.log("Chillist running at http://127.0.0.1:" + server.address().port),
  );
  return server;
}
