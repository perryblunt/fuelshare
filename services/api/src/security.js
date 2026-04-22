import crypto from "crypto";

export function generateTripShareSecret() {
  const tokenRaw = crypto.randomBytes(32);
  const sessionKeyRaw = crypto.randomBytes(32);
  return {
    token: tokenRaw.toString("base64url"),
    tokenHash: hashToken(tokenRaw.toString("base64url")),
    tokenPreview: tokenRaw.toString("hex").slice(0, 10),
    sessionKey: sessionKeyRaw.toString("base64url")
  };
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export function timingSafeHashMatch(a, b) {
  const aBuf = Buffer.from(a, "hex");
  const bBuf = Buffer.from(b, "hex");
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function buildTripShareUrl({ baseUrl, shareId, token, sessionKey }) {
  return `${baseUrl}/share/${shareId}?token=${token}#k=${sessionKey}`;
}

export function redactContact(value) {
  if (!value) return "***";
  if (value.includes("@")) {
    const [left, domain] = value.split("@");
    const local = left.length <= 2 ? `${left[0]}*` : `${left.slice(0, 2)}***`;
    return `${local}@${domain}`;
  }
  return `${value.slice(0, 2)}***${value.slice(-2)}`;
}
