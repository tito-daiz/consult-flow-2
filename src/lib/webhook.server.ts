// Server-only webhook helpers. Shared by all webhook routes (onboarding,
// recording) so every secret/signature check uses the same constant-time path.
import { timingSafeEqual } from "node:crypto";

/**
 * Constant-time comparison of two string secrets. Returns false when the
 * lengths differ (so timing does not leak the length). Use this for any
 * shared-secret or signature comparison so a timing attack can't recover the
 * secret byte-by-byte over many requests.
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
