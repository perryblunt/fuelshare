import * as Crypto from "expo-crypto";

function b64ToBytes(base64url) {
  const b64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const binary = global.atob(b64);
  return Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
}

function bytesToB64(bytes) {
  const binary = String.fromCharCode(...bytes);
  return global.btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function encryptLocationPayload({ sessionKeyB64Url, payload }) {
  const keyBytes = b64ToBytes(sessionKeyB64Url);
  const iv = Crypto.getRandomBytes(12);
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  const cipher = new Uint8Array(encrypted);
  return {
    encryptedBlob: bytesToB64(cipher),
    iv: bytesToB64(iv),
    tag: "gcm"
  };
}

