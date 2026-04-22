import mongoose from "mongoose";
import dotenv from "dotenv";
import { User, Pool, Ride } from "../services/api/src/models.js";

dotenv.config({ path: "../services/api/.env" });

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.deleteMany({}), Pool.deleteMany({}), Ride.deleteMany({})]);

  const driver = await User.create({
    name: "Chris",
    role: "driver",
    phone: "+12035550000",
    vehicleModel: "Toyota Prius",
    vehicleMpg: 52,
    vehicleSeats: 4,
    verified: true
  });
  const rider = await User.create({ name: "Taylor", role: "rider", phone: "+12035550001", verified: true });

  const pool = await Pool.create({
    driverId: driver._id,
    routeStart: "Stamford, CT",
    routeEnd: "Midtown Manhattan, NYC",
    startGeo: { lat: 41.0534, lng: -73.5387 },
    endGeo: { lat: 40.7549, lng: -73.984 },
    departureTime: new Date(),
    frequency: "daily",
    seatsAvailable: 3,
    pricePerSeat: 18.5,
    estFuelCost: 42
  });

  await Ride.create({
    poolId: pool._id,
    riderIds: [rider._id],
    status: "scheduled"
  });

  console.log("Seed completed");
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
