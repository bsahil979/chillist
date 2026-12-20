import { MongoMemoryServer } from "mongodb-memory-server-core";
import { start } from "./app.js";
import { dateKey } from "../shared/inventory.js";
const db = await MongoMemoryServer.create();
const seed = [
  ["Strawberries", 250, "g", "Produce", 0],
  ["Whole milk", 1, "L", "Dairy", 1],
  ["Avocados", 3, "pcs", "Produce", 2],
  ["Sourdough", 1, "pcs", "Bakery", 3],
  ["Greek yogurt", 400, "g", "Dairy", 5],
  ["Carrots", 500, "g", "Produce", 6],
  ["Eggs", 12, "pcs", "Protein", 9],
  ["Orange juice", 750, "ml", "Drinks", 12],
  ["Cheddar", 200, "g", "Dairy", 16],
  ["Baby spinach", 150, "g", "Produce", -1],
].map(([name, quantity, unit, category, offset]) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return { name, quantity, unit, category, expiry: dateKey(d) };
});
await start(db.getUri(), seed);
