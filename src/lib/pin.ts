import { userRepository } from "@/repositories/user.repository";
import bcrypt from "bcryptjs";
import { applyRateLimiter } from "@/lib/rate-limiter";
import {
  ForbiddenError,
  NotFoundError,
} from "@/shared/errors/application-error";
import { Prisma } from "@/generated/prisma/browser";

const pinAttemptWindowMs = 15 * 60_000;
const maxPinAttempts = 5;

export async function hashTransactionPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 12);
}

export async function verifyTransactionPin(
  pin: string,
  storedHash: string,
): Promise<boolean> {
  return bcrypt.compare(pin, storedHash);
}

export async function requireTransactionPin(
  userId: number,
  pin: string,
  tx: Prisma.TransactionClient,
) {
  const user = await userRepository.findByIdWithPinHash(tx, userId);
  if (!user) {
    throw new NotFoundError("User not found.");
  }

  const releaseAttempt = applyRateLimiter({
    key: `transaction-pin:${userId}`,
    maxTries: maxPinAttempts,
    expiresAt: Date.now() + pinAttemptWindowMs,
    message: "Too many transaction PIN attempts. Try again later.",
  });
  const isPinValid =
    user.pin_hash &&
    (await verifyTransactionPin(pin, user.pin_hash).catch((error: unknown) => {
      releaseAttempt();
      throw error;
    }));
  if (!isPinValid) {
    throw new ForbiddenError("Invalid transaction pin.");
  }

  releaseAttempt();
}
