import twilio from "twilio";
import { config } from "./config.js";

const hasTwilio = Boolean(config.twilioSid && config.twilioToken && config.twilioPhoneNumber);
const client = hasTwilio ? twilio(config.twilioSid, config.twilioToken) : null;

export async function notifyShareRecipients(sharees, shareUrl) {
  if (!client) return;
  const tasks = sharees.map((s) => {
    if (s.type !== "sms") return Promise.resolve();
    return client.messages.create({
      from: config.twilioPhoneNumber,
      to: s.value,
      body: `FuelShare TripShare link (view-only, expiring): ${shareUrl}`
    });
  });
  await Promise.allSettled(tasks);
}
