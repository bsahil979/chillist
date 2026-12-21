import { MongoMemoryServer } from "mongodb-memory-server-core";
import { start } from "./app.js";
import { sampleItems } from "../shared/sample.js";
const db = await MongoMemoryServer.create();
await start(db.getUri(), sampleItems());
