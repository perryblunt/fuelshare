import mongoose from "mongoose";
import { config } from "./config.js";
import { MongoMemoryServer } from "mongodb-memory-server";

let memoryServer;

export async function connectDb() {
  if (config.mongodbUri) {
    await mongoose.connect(config.mongodbUri);
    return;
  }
  if (config.nodeEnv === "production") {
    throw new Error("Missing MONGODB_URI in production");
  }
  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  console.warn("Using in-memory MongoDB for local development.");
}
