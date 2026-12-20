import { start } from "./app.js";
import { openLocalDatabase } from "./localDatabase.js";
import mongoose from "mongoose";
import { once } from "node:events";

const database = await openLocalDatabase();
async function shutdown() {
  await mongoose.disconnect();
  await database.stop({ doCleanup: false });
}

try {
  const server = await start(database.getUri("chillist"));
  if (!server.listening) await once(server, "listening");
  const stop = () => server.close(shutdown);
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch (error) {
  await shutdown();
  console.error("Local startup failed.", error.code || error.name);
  process.exitCode = 1;
}
