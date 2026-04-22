import http from "http";
import { connectDb } from "./db.js";
import { config } from "./config.js";
import { createSocketServer } from "./socket.js";
import { createApp } from "./server.js";

async function start() {
  await connectDb();
  const httpServer = http.createServer();
  const io = createSocketServer(httpServer);
  const app = createApp(io);
  httpServer.removeAllListeners("request");
  httpServer.on("request", app);

  httpServer.listen(config.port, () => {
    console.log(`FuelShare API listening on ${config.port}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
