import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { generateToken } from "@/lib/jwt";
import { applyRateLimiter, resetRateLimit } from "@/lib/rate-limiter";
import { userRepository } from "@/repositories/user.repository";
import { UnauthorizedError } from "@/shared/errors/application-error";

const otpLifetimeMs = 120_000;
const resendDelayMs = 40_000;
const maxVerificationAttempts = 3;

type PhoneOtp = {
  digest: Buffer | null;
  expiresAt: number;
};

const globalForOtp = globalThis as typeof globalThis & {
  phoneOtps?: Map<string, PhoneOtp>;
};
const phoneOtps = (globalForOtp.phoneOtps ??= new Map<string, PhoneOtp>());

function hashCode(phoneNumber: string, code: string): Buffer {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is required.");
  }

  return createHmac("sha256", secret)
    .update(`phone-otp:${phoneNumber}:${code}`)
    .digest();
}

export const authService = {
  sendOtp(phoneNumber: string) {
    const now = Date.now();
    applyRateLimiter({
      key: `otp:send:${phoneNumber}`,
      maxTries: 1,
      expiresAt: now + resendDelayMs,
      message: "Wait before requesting another code.",
    });

    const code = String(randomInt(1_000_000)).padStart(6, "0");
    const otp = {
      digest: hashCode(phoneNumber, code),
      expiresAt: now + otpLifetimeMs,
    };

    phoneOtps.set(phoneNumber, otp);
    resetRateLimit(`otp:verify:${phoneNumber}`);
    setTimeout(() => {
      if (phoneOtps.get(phoneNumber) === otp) {
        phoneOtps.delete(phoneNumber);
      }
    }, otpLifetimeMs).unref();

    console.log(`[auth] OTP for ${phoneNumber}: ${code}`);
  },

  async verifyOtp(phoneNumber: string, code: string) {
    const otp = phoneOtps.get(phoneNumber);
    if (!otp?.digest || Date.now() >= otp.expiresAt) {
      throw new UnauthorizedError("Invalid or expired verification code.");
    }

    const releaseAttempt = applyRateLimiter({
      key: `otp:verify:${phoneNumber}`,
      maxTries: maxVerificationAttempts,
      expiresAt: otp.expiresAt,
      message: "Too many attempts for this verification code.",
    });
    const digest = otp.digest;
    if (!timingSafeEqual(digest, hashCode(phoneNumber, code))) {
      throw new UnauthorizedError("Invalid or expired verification code.");
    }

    // Consume the code before waiting for the database, so it can't be reused.
    otp.digest = null;
    const user = await userRepository
      .upsertVerifiedPhone(phoneNumber)
      .catch((error) => {
        releaseAttempt();
        otp.digest = digest;
        throw error;
      });

    const token = generateToken(user.id);
    return { user: { ...user, phoneNumber }, token };
  },
};
