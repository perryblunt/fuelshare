import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    phone: String,
    email: String,
    name: { type: String, required: true },
    photo: String,
    role: { type: String, enum: ["rider", "driver", "admin"], default: "rider" },
    vehicleModel: String,
    vehicleMpg: Number,
    vehicleSeats: Number,
    stripeAccountId: String,
    rating: { type: Number, default: 5 },
    verified: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const poolSchema = new mongoose.Schema(
  {
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    routeStart: String,
    routeEnd: String,
    startGeo: { lat: Number, lng: Number },
    endGeo: { lat: Number, lng: Number },
    departureTime: Date,
    frequency: { type: String, enum: ["daily", "weekly"], default: "daily" },
    seatsAvailable: Number,
    pricePerSeat: Number,
    estFuelCost: Number,
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const rideSchema = new mongoose.Schema(
  {
    poolId: { type: mongoose.Schema.Types.ObjectId, ref: "Pool", required: true },
    riderIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    status: {
      type: String,
      enum: ["scheduled", "active", "completed", "cancelled"],
      default: "scheduled"
    },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
    startedAt: Date,
    endedAt: Date
  },
  { timestamps: true }
);

const paymentSchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: "Ride", required: true },
    amount: Number,
    stripePaymentIntentId: String,
    platformFeePct: { type: Number, default: 12 },
    splits: [{ userId: String, amount: Number }],
    status: { type: String, default: "requires_payment_method" }
  },
  { timestamps: true }
);

const chatSchema = new mongoose.Schema(
  {
    poolId: { type: mongoose.Schema.Types.ObjectId, ref: "Pool", required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, maxlength: 500 },
    timestamp: { type: Date, default: Date.now }
  },
  { timestamps: false }
);

const tripShareSchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: "Ride", required: true },
    sharerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    sharees: [
      {
        type: { type: String, enum: ["sms", "email"], required: true },
        valueMasked: { type: String, required: true }
      }
    ],
    tokenHash: { type: String, required: true, index: true },
    tokenPreview: { type: String, required: true },
    active: { type: Boolean, default: true, index: true },
    expiresAt: { type: Date, required: true, index: true },
    revokedAt: Date
  },
  { timestamps: true }
);

const tripShareEventSchema = new mongoose.Schema(
  {
    tripShareId: { type: mongoose.Schema.Types.ObjectId, ref: "TripShare", required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    action: {
      type: String,
      enum: ["created", "sent", "opened", "location-relayed", "revoked", "expired", "blocked"],
      required: true
    },
    metadata: { type: Object, default: {} }
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
export const Pool = mongoose.model("Pool", poolSchema);
export const Ride = mongoose.model("Ride", rideSchema);
export const Payment = mongoose.model("Payment", paymentSchema);
export const Chat = mongoose.model("Chat", chatSchema);
export const TripShare = mongoose.model("TripShare", tripShareSchema);
export const TripShareEvent = mongoose.model("TripShareEvent", tripShareEventSchema);
