import type { Prisma } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

export const userRepository = {
  async upsertVerifiedPhone(phoneNumber: string) {
    return prisma.user.upsert({
      where: { phone_number: phoneNumber },
      create: {
        name: phoneNumber,
        phone_number: phoneNumber,
        phone_number_verified: true,
      },
      update: { phone_number_verified: true },
      select: { id: true, name: true, onboarded: true, role: true },
    });
  },

  async lockById(tx: Prisma.TransactionClient, userId: number) {
    await tx.$queryRaw`
      SELECT "id"
      FROM "users"
      WHERE "id" = ${userId}
      FOR UPDATE
    `;
  },

  async completeOnboarding(
    tx: Prisma.TransactionClient,
    userId: number,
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

  async findById(userId: number, db: Prisma.TransactionClient = prisma) {
    return db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        phone_number: true,
        phone_number_verified: true,
        onboarded: true,
        role: true,
      },
    });
  },

  async findByIdWithPinHash(tx: Prisma.TransactionClient, userId: number) {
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
