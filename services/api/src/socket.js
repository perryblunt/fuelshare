import { Server } from "socket.io";
import { TripShare, TripShareEvent, Ride } from "./models.js";
import { hashToken, timingSafeHashMatch } from "./security.js";
import { config } from "./config.js";

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: config.socketCorsOrigin.length ? config.socketCorsOrigin : true
    }
  });

  io.on("connection", (socket) => {
    socket.on("ride:join", ({ rideId }) => {
      socket.join(`ride:${rideId}`);
    });

    socket.on("tripshare:watch", async ({ tripShareId, token }) => {
      const share = await TripShare.findById(tripShareId).lean();
      if (!share || !share.active || share.expiresAt < new Date()) {
        return socket.emit("tripshare:error", { message: "Share unavailable" });
      }
      const tokenHash = hashToken(token || "");
      const valid = timingSafeHashMatch(tokenHash, share.tokenHash);
      if (!valid) {
        return socket.emit("tripshare:error", { message: "Unauthorized share access" });
      }
      socket.join(`tripshare:${tripShareId}`);
    });

    socket.on("tripshare:location", async (payload) => {
      const { tripShareId, token, encryptedBlob, iv, tag, timestamp } = payload || {};
      const share = await TripShare.findById(tripShareId).lean();
      if (!share || !share.active || share.expiresAt < new Date()) {
        return;
      }
      const ride = await Ride.findById(share.rideId).lean();
      if (!ride || !["scheduled", "active"].includes(ride.status)) return;

      const tokenHash = hashToken(token || "");
      if (!timingSafeHashMatch(tokenHash, share.tokenHash)) return;

      io.to(`tripshare:${tripShareId}`).emit("tripshare:location", {
        tripShareId,
        encryptedBlob,
        iv,
        tag,
        timestamp
      });

      await TripShareEvent.create({
        tripShareId,
        action: "location-relayed",
        metadata: { ts: timestamp || Date.now() }
      });
    });
  });

  return io;
}
