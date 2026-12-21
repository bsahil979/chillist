import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { categories, limits, units } from "../shared/inventory.js";

const fields = z.strictObject({
  name: z.string().trim().min(1).max(limits.nameLength),
  quantity: z.number().min(limits.minQuantity).max(limits.maxQuantity),
  unit: z.enum(units),
  category: z.enum(categories),
  expiry: z.iso.date().refine((value) => value >= "0001-01-01"),
});
const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    unit: { type: String, enum: units, required: true },
    category: { type: String, enum: categories, required: true },
    expiry: { type: String, required: true, index: true },
    owner: { type: String, select: false },
    createdAt: { type: Date, default: Date.now, select: false },
  },
  // Wait for the on-disk journal before acknowledging inventory changes.
  { versionKey: false, writeConcern: { w: 1, j: true } },
);
itemSchema.index(
  { createdAt: 1 },
  {
    expireAfterSeconds: 604800,
    partialFilterExpression: { owner: { $exists: true } },
  },
);
export const Item = mongoose.model("Item", itemSchema);
export const app = express();
app.use(express.json({ limit: "8kb" }));
const route = "/api/items";
function scope(req) {
  return { owner: req.inventoryOwner ?? { $exists: false } };
}
app.get(route, async (req, res) =>
  res.json(await Item.find(scope(req)).sort({ expiry: 1, name: 1 })),
);
const messages = {
  name: `Enter an item name of 1 to ${limits.nameLength} characters.`,
  quantity: `Enter a quantity between ${limits.minQuantity} and ${limits.maxQuantity}.`,
  category: "Choose a category from the list.",
  unit: "Choose a unit from the list.",
  expiry: "Enter a valid expiry date.",
};
function validate(req, res, next) {
  const result = fields.safeParse(req.body);
  if (!result.success) {
    const field = result.error.issues[0].path[0];
    return res
      .status(400)
      .json({ error: messages[field] || "Invalid item fields." });
  }
  req.item = result.data;
  next();
}
app.post(route, validate, async (req, res) => {
  const item = await Item.create({ ...req.item, owner: req.inventoryOwner });
  res.status(201).json({ ...req.item, _id: item._id });
});
app.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id))
    return res.status(400).json({ error: "Invalid item ID." });
  next();
});
app.put(route + "/:id", validate, async (req, res) => {
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, ...scope(req) },
    req.item,
    {
      returnDocument: "after",
      runValidators: true,
    },
  );
  if (!item)
    return res
      .status(404)
      .json({ error: "Item no longer exists. Refresh the list." });
  res.json(item);
});
app.delete(route + "/:id", async (req, res) => {
  if (!(await Item.findOneAndDelete({ _id: req.params.id, ...scope(req) })))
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
    console.log(
      "Chillist running at http://127.0.0.1:" + server.address().port,
    ),
  );
  return server;
}
