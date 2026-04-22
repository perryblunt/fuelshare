import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { config } from "./config.js";
import Stripe from "stripe";
import { Chat, Payment, Pool, Ride, TripShare, TripShareEvent } from "./models.js";
import {
  generateTripShareSecret,
  buildTripShareUrl,
  hashToken,
  redactContact,
  timingSafeHashMatch
} from "./security.js";
import { routeSimilarity } from "./match.js";
import { notifyShareRecipients } from "./notify.js";

export function createApp(io) {
  const stripe = new Stripe(config.stripeSecretKey || "sk_test_placeholder");
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  const shareViewLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 100
  });
  app.use("/api/tripshares/view", shareViewLimiter);

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.post("/api/pools", async (req, res) => {
    const schema = z.object({
      driverId: z.string(),
      routeStart: z.string(),
      routeEnd: z.string(),
      startGeo: z.object({ lat: z.number(), lng: z.number() }),
      endGeo: z.object({ lat: z.number(), lng: z.number() }),
      departureTime: z.string(),
      frequency: z.enum(["daily", "weekly"]),
      seatsAvailable: z.number().int().positive(),
      pricePerSeat: z.number().positive(),
      estFuelCost: z.number().nonnegative()
    });
    const data = schema.parse(req.body);
    const pool = await Pool.create({ ...data, departureTime: new Date(data.departureTime) });
    res.status(201).json(pool);
  });

  app.post("/api/pools/match", async (req, res) => {
    const schema = z.object({
      startGeo: z.object({ lat: z.number(), lng: z.number() }),
      endGeo: z.object({ lat: z.number(), lng: z.number() }),
      minSimilarity: z.number().min(0).max(100).default(80)
    });
    const body = schema.parse(req.body);
    const pools = await Pool.find({ active: true }).lean();
    const matches = pools
      .map((pool) => ({
        pool,
        similarity: routeSimilarity(body, pool)
      }))
      .filter((m) => m.similarity >= body.minSimilarity)
      .sort((a, b) => b.similarity - a.similarity);
    res.json({ matches });
  });

  app.post("/api/rides", async (req, res) => {
    const schema = z.object({
      poolId: z.string(),
      riderIds: z.array(z.string()).default([])
    });
    const data = schema.parse(req.body);
    const ride = await Ride.create(data);
    res.status(201).json(ride);
  });

  app.post("/api/chat", async (req, res) => {
    const schema = z.object({
      poolId: z.string(),
      senderId: z.string(),
      message: z.string().min(1).max(500)
    });
    const body = schema.parse(req.body);
    const chat = await Chat.create(body);
    io.to(`pool:${body.poolId}`).emit("chat:new", chat);
    res.status(201).json(chat);
  });

  app.post("/api/payments/intent", async (req, res) => {
    const schema = z.object({
      rideId: z.string(),
      amount: z.number().positive(),
      currency: z.string().default("usd"),
      destinationAccountId: z.string().optional()
    });
    const body = schema.parse(req.body);
    const fee = Math.round((body.amount * config.stripeFeePct) / 100);

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(body.amount * 100),
      currency: body.currency,
      application_fee_amount: fee,
      transfer_data: body.destinationAccountId ? { destination: body.destinationAccountId } : undefined
    });
    const payment = await Payment.create({
      rideId: body.rideId,
      amount: body.amount,
      stripePaymentIntentId: intent.id,
      platformFeePct: config.stripeFeePct,
      status: intent.status
    });
    res.status(201).json({ clientSecret: intent.client_secret, payment });
  });

  app.post("/api/tripshares", async (req, res) => {
    const schema = z.object({
      rideId: z.string(),
      sharerId: z.string(),
      sharees: z.array(z.object({ type: z.enum(["sms", "email"]), value: z.string().min(3) })).min(1).max(8)
    });
    const body = schema.parse(req.body);

    const ride = await Ride.findById(body.rideId);
    if (!ride || !["scheduled", "active"].includes(ride.status)) {
      return res.status(400).json({ error: "Ride must be scheduled/active for sharing." });
    }

    const activeForRide = await TripShare.countDocuments({ rideId: body.rideId, active: true });
    if (activeForRide >= config.tripshareMaxActivePerRide) {
      return res.status(429).json({ error: "Max active trip shares reached for this ride." });
    }

    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const dailyCount = await TripShare.countDocuments({ sharerId: body.sharerId, createdAt: { $gte: dayStart } });
    if (dailyCount >= config.tripshareDailyLimit) {
      return res.status(429).json({ error: "Daily share limit reached." });
    }

    const secret = generateTripShareSecret();
    const expiresAt = new Date((ride.endedAt || new Date(Date.now() + 2 * 60 * 60 * 1000)).getTime() + 60 * 60 * 1000);
    const tripShare = await TripShare.create({
      rideId: body.rideId,
      sharerId: body.sharerId,
      sharees: body.sharees.map((s) => ({ type: s.type, valueMasked: redactContact(s.value) })),
      tokenHash: secret.tokenHash,
      tokenPreview: secret.tokenPreview,
      expiresAt,
      active: true
    });

    const shareUrl = buildTripShareUrl({
      baseUrl: config.publicBaseUrl,
      shareId: tripShare._id.toString(),
      token: secret.token,
      sessionKey: secret.sessionKey
    });

    await TripShareEvent.create({
      tripShareId: tripShare._id,
      actorId: body.sharerId,
      action: "created",
      metadata: { shareCount: body.sharees.length }
    });

    io.to(`ride:${body.rideId}`).emit("tripshare:created", {
      rideId: body.rideId,
      by: body.sharerId
    });
    await notifyShareRecipients(body.sharees, shareUrl);

    res.status(201).json({
      id: tripShare._id,
      expiresAt,
      shareUrl
    });
  });

  app.post("/api/tripshares/:id/revoke", async (req, res) => {
    const schema = z.object({ actorId: z.string() });
    const { actorId } = schema.parse(req.body);
    const tripShare = await TripShare.findById(req.params.id);
    if (!tripShare) return res.status(404).json({ error: "Not found" });
    if (!tripShare.active) return res.json({ ok: true });

    tripShare.active = false;
    tripShare.revokedAt = new Date();
    await tripShare.save();
    await TripShareEvent.create({
      tripShareId: tripShare._id,
      actorId,
      action: "revoked"
    });
    io.to(`tripshare:${tripShare._id.toString()}`).emit("tripshare:revoked", { id: tripShare._id });
    res.json({ ok: true });
  });

  app.get("/api/tripshares/view/:id", async (req, res) => {
    const token = String(req.query.token || "");
    if (!token) return res.status(401).json({ error: "Missing token" });

    const tripShare = await TripShare.findById(req.params.id).lean();
    if (!tripShare) return res.status(404).json({ error: "Not found" });
    if (!tripShare.active || tripShare.expiresAt < new Date()) {
      return res.status(410).json({ error: "Share expired/inactive" });
    }

    const incomingHash = hashToken(token);
    if (incomingHash.length !== tripShare.tokenHash.length) {
      return res.status(401).json({ error: "Invalid token" });
    }

    const valid = timingSafeHashMatch(incomingHash, tripShare.tokenHash);
    if (!valid) {
      await TripShareEvent.create({
        tripShareId: tripShare._id,
        action: "blocked",
        metadata: { reason: "invalid-token", ip: req.ip }
      });
      return res.status(401).json({ error: "Invalid token" });
    }

    await TripShareEvent.create({
      tripShareId: tripShare._id,
      action: "opened",
      metadata: { ip: req.ip, ua: req.headers["user-agent"] || "" }
    });

    res.json({
      tripShareId: tripShare._id,
      rideId: tripShare.rideId,
      sharerId: tripShare.sharerId,
      expiresAt: tripShare.expiresAt
    });
  });

  return app;
}
