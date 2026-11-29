import type { Prisma } from "@/generated/prisma/client";

export const userRepository = {
  async lockById(tx: Prisma.TransactionClient, userId: string) {
    await tx.$queryRaw`
      SELECT "id"
      FROM "users"
      WHERE "id" = ${userId}
      FOR UPDATE
    `;
  },

  async completeOnboarding(
    tx: Prisma.TransactionClient,
    userId: string,
    input: { name: string; pinHash: string },
  ) {
    return tx.user.update({
      where: {
        id: userId,
        onboarded: false,
      },
      data: {
        name: input.name,
        pin_hash: input.pinHash,
        onboarded: true,
        pin_failed_attempts: 0,
        pin_locked_until: null,
      },
      select: {
        id: true,
        name: true,
        phone_number: true,
        onboarded: true,
      },
    });
  },

  async findById(tx: Prisma.TransactionClient, userId: string) {
    return tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        phone_number: true,
        phone_number_verified: true,
        onboarded: true,
      },
    });
  },

  async findByIdWithPinHash(tx: Prisma.TransactionClient, userId: string) {
    return tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        phone_number: true,
        phone_number_verified: true,
        onboarded: true,
        pin_hash: true,
        pin_failed_attempts: true,
        pin_locked_until: true,
      },
    });
  },
};
