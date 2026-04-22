import dotenv from "dotenv";

dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 4000),
  mongodbUri: process.env.MONGODB_URI || "",
  publicBaseUrl: process.env.PUBLIC_BASE_URL || "http://localhost:4000",
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  stripeFeePct: Number(process.env.STRIPE_PLATFORM_FEE_PCT || 12),
  twilioSid: process.env.TWILIO_ACCOUNT_SID || "",
  twilioToken: process.env.TWILIO_AUTH_TOKEN || "",
  twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER || "",
  tripshareDailyLimit: Number(process.env.TRIPSHARE_DAILY_LIMIT || 20),
  tripshareMaxActivePerRide: Number(process.env.TRIPSHARE_MAX_ACTIVE_PER_RIDE || 8),
  socketCorsOrigin: (process.env.SOCKET_CORS_ORIGIN || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean)
};
