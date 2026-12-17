import type { UserRole } from "@/types/domain";

export const SESSION_COOKIE_NAME = "autocare_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 ngày

export interface SessionPayload {
  sub: string;
  username: string;
  full_name: string;
  role: UserRole;
  exp: number;
}

const VALID_ROLES: readonly UserRole[] = [
  "admin",
  "advisor",
  "technician",
  "cashier",
];

function getSessionSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET?.trim() ||
    "autocare-dms-session-secret-v1-2026"
  );
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padLen = (4 - (b64url.length % 4)) % 4;
  const base64 =
    b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  payload: Omit<SessionPayload, "exp">
): Promise<string> {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify(fullPayload))
  );
  const key = await getHmacKey();
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPayload)
  );
  const encodedSig = bytesToBase64Url(new Uint8Array(signature));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encodedPayload, encodedSig] = parts;
    if (!encodedPayload || !encodedSig) return null;

    const key = await getHmacKey();
    const sigBytes = base64UrlToBytes(encodedSig);
    const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
    new Uint8Array(sigBuffer).set(sigBytes);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      new TextEncoder().encode(encodedPayload)
    );
    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(base64UrlToBytes(encodedPayload));
    const parsed = JSON.parse(jsonStr) as Partial<SessionPayload>;

    if (
      !parsed.sub ||
      !parsed.username ||
      !parsed.full_name ||
      !parsed.role ||
      !VALID_ROLES.includes(parsed.role) ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return parsed as SessionPayload;
  } catch {
    return null;
  }
}
