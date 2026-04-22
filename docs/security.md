# TripShare Security Implementation Notes

## TLS and Transport

- Enforce TLS 1.3 at CDN/load balancer.
- Accept only HTTPS and WSS.
- Configure certificate/public key pinning in mobile app build config.

## Token and Link Model

- Generate `token` with 256-bit randomness.
- Store only `SHA-256(token)` in database.
- Include session decryption key in URL fragment (`#k=...`) to avoid server logs.

## Server-Side Validation (Node.js)

```js
import { createHash, timingSafeEqual } from "crypto";

function hashToken(token) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function isValidToken(incomingToken, storedHashHex) {
  const a = Buffer.from(hashToken(incomingToken), "hex");
  const b = Buffer.from(storedHashHex, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
```

## Mobile Encryption (AES-256-GCM)

```js
const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plainBytes);
```

## Web Viewer Decryption

```js
const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]);
const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, encryptedBytes);
```

## Data Retention

- Live location relay payloads are not persisted by default.
- Purge any retained location logs within 24h of ride completion/revocation.

