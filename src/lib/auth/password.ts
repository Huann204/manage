import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_PREFIX = "scrypt";
const KEY_LENGTH = 64;

/**
 * Băm mật khẩu bằng scrypt + salt ngẫu nhiên (hoặc salt cố định cho dữ liệu seed).
 * Định dạng lưu: scrypt$<saltHex>$<derivedKeyHex>
 */
export function hashPassword(plainPassword: string, fixedSaltHex?: string): string {
  const salt = fixedSaltHex ?? randomBytes(16).toString("hex");
  const derived = scryptSync(plainPassword, salt, KEY_LENGTH).toString("hex");
  return `${SCRYPT_PREFIX}$${salt}$${derived}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== SCRYPT_PREFIX) {
    return false;
  }

  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;

  try {
    const derived = scryptSync(plainPassword, salt, KEY_LENGTH);
    const storedBuffer = Buffer.from(hashHex, "hex");
    if (derived.length !== storedBuffer.length) return false;
    return timingSafeEqual(derived, storedBuffer);
  } catch {
    return false;
  }
}
