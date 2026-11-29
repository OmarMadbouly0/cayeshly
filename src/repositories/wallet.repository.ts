import type { Prisma } from "@/generated/prisma/client";
import { Decimal } from "@/generated/prisma/internal/prismaNamespace";
import prisma from "@/lib/prisma";
import { pageArgs } from "@/shared/pagination";
import type { PaginationInput } from "@/shared/validation/pagination.schema";
import { WalletTransactionType } from "@/generated/prisma/enums";
import { WalletTransactionStatus } from "@/generated/prisma/enums";

export const walletRepository = {
  async create(tx: Prisma.TransactionClient, userId: string) {
    return tx.wallet.create({
      data: { user_id: userId },
      select: {
        id: true,
        balance: true,
      },
    });
  },
  async lockTransactionById(tx: Prisma.TransactionClient, id: number) {
    await tx.$queryRaw`
    SELECT "id"
    FROM "wallet_transactions"
    WHERE "id" = ${id}
    FOR UPDATE
  `;
  },

  async lockWalletById(tx: Prisma.TransactionClient, id: number) {
    await tx.$queryRaw`
    SELECT "id"
    FROM "wallets"
    WHERE "id" = ${id}
    FOR UPDATE
  `;
  },
  async getWalletByUserId(
    userId: string,
    tx: Prisma.TransactionClient = prisma,
  ) {
    return tx.wallet.findUnique({
      where: { user_id: userId },
      select: {
        id: true,
        balance: true,
      },
    });
  },
  async getTransactionsByWalletId(
    walletId: number,
    { page, pageSize }: PaginationInput,
  ) {
    const where = { OR: [{ wallet_id: walletId }, { to_wallet_id: walletId }] };
    const { skip, take } = pageArgs(page, pageSize);

    const [items, total] = await Promise.all([
      prisma.walletTransaction.findMany({
        where,
        skip,
        take,
        select: {
          id: true,
          wallet_id: true,
          to_wallet_id: true,
          amount: true,
          type: true,
          status: true,
          created_at: true,
        },
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
      }),
      prisma.walletTransaction.count({ where }),
    ]);

    return { items, total };
  },
  async createTransactionRequest(
    walletId: number,
    to_walletId: number | null,
    amount: Decimal,
    type: WalletTransactionType,
    status: WalletTransactionStatus = "pending",
    tx: Prisma.TransactionClient,
  ) {
    return tx.walletTransaction.create({
      data: {
        wallet_id: walletId,
        to_wallet_id: to_walletId,
        amount,
        type,
        status,
      },
      select: {
        id: true,
        amount: true,
        type: true,
        status: true,
        created_at: true,
      },
    });
  },
  async getFrozenBalance(tx: Prisma.TransactionClient, walletId: number) {
    const result = await tx.walletTransaction.aggregate({
      where: { wallet_id: walletId, type: "withdrawal", status: "pending" },
      _sum: { amount: true },
    });
    return result._sum.amount ?? new Decimal(0);
  },
  async getTransactionById(
    transactionId: number,
    tx: Prisma.TransactionClient = prisma,
  ) {
    return tx.walletTransaction.findUnique({
      where: { id: transactionId },
      select: {
        id: true,
        wallet_id: true,
        amount: true,
        type: true,
        status: true,
        created_at: true,
      },
    });
  },

  async creditBalance(
    tx: Prisma.TransactionClient,
    walletId: number,
    amount: Decimal,
  ) {
    return tx.wallet.update({
      where: { id: walletId },
      data: { balance: { increment: amount } },
    });
  },

  async debitBalance(
    tx: Prisma.TransactionClient,
    walletId: number,
    amount: Decimal,
  ) {
    return tx.wallet.update({
      where: {
        id: walletId,
        balance: { gte: amount },
      },
      data: { balance: { decrement: amount } },
    });
  },
  async cancelTransaction(
    tx: Prisma.TransactionClient,
    userId: string,
    transactionId: number,
  ) {
    return tx.walletTransaction.update({
      where: {
        id: transactionId,
        status: "pending",
        wallet: { user_id: userId },
      },
      data: { status: "canceled" },
    });
  },

  async getWalletById(walletId: number, tx: Prisma.TransactionClient) {
    return tx.wallet.findUnique({
      where: { id: walletId },
      select: {
        id: true,
        balance: true,
      },
    });
  },
};
