/*
  Warnings:

  - You are about to drop the column `pin_failed_attempts` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `pin_locked_until` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "users" DROP COLUMN "pin_failed_attempts",
DROP COLUMN "pin_locked_until";
