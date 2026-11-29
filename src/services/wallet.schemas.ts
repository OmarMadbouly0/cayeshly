import z from "zod";
import {
  requiredAmount,
  requiredId,
  transactionPin,
} from "@/shared/validation/field";
export const walletTransactionSchema = z
  .object({
    amount: requiredAmount("Amount", 100, 100000),
    pin: transactionPin("Transaction PIN"),
  })
  .strict();

export type WalletTransactionInput = z.infer<typeof walletTransactionSchema>;

export const walletTransferSchema = z
  .object({
    amount: requiredAmount("Amount", 100, 100000),
    pin: transactionPin("Transaction PIN"),
    walletId: requiredId("Recipient Wallet ID"),
  })
  .strict();

export type WalletTransferInput = z.infer<typeof walletTransferSchema>;
