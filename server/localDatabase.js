import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

// Keep personal inventory outside the checkout and separate from demo data.
export async function openLocalDatabase(
  dbPath = join(homedir(), ".chillist", "data"),
) {
  await mkdir(dbPath, { recursive: true });
  return MongoMemoryServer.create({
    instance: { dbPath, storageEngine: "wiredTiger", ip: "127.0.0.1" },
  });
}
