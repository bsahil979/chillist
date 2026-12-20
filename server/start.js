import { start } from "./app.js";
start(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/chillist").catch(
  (error) => {
    console.error(
      "Unable to start. Check MongoDB and MONGODB_URI.",
      error.name,
    );
    process.exit(1);
  },
);
