import "dotenv/config";
import { hashTransactionPin } from "../src/lib/pin";
import prisma from "../src/lib/prisma";

async function seed() {
  if (process.env.NODE_ENV === "production" || !process.env.DATABASE_URL) {
    throw new Error("Set DATABASE_URL to a test database before seeding.");
  }

  const pin_hash = await hashTransactionPin("123456");
  await prisma.$transaction(async (tx) => {
    await tx.user.upsert({
      where: { phone_number: "+15550100001" },
      update: {},
      create: {
        id: "postman-user",
        name: "Postman User",
        email: "+15550100001@phone.cayeshly.temp",
        phone_number: "+15550100001",
        phone_number_verified: true,
      },
    });
    const admin = await tx.user.upsert({
      where: {
        phone_number: "+15550100002",
        email: "+15550100002@phone.cayeshly.temp",
      },
      update: { role: "admin", onboarded: true },
      create: {
        id: "postman-admin",
        name: "Postman Admin",
        email: "+15550100002@phone.cayeshly.temp",
        phone_number: "+15550100002",
        phone_number_verified: true,
        onboarded: true,
        role: "admin",
        pin_hash,
      },
      select: { id: true, pin_hash: true },
    });
    if (!admin.pin_hash) {
      await tx.user.update({ where: { id: admin.id }, data: { pin_hash } });
    }
    await tx.wallet.upsert({
      where: { user_id: admin.id },
      update: {},
      create: { user_id: admin.id },
    });
    const sender = await tx.user.upsert({
      where: { id: "postman-transfer-sender" },
      update: {},
      create: {
        id: "postman-transfer-sender",
        name: "Postman Transfer Sender",
        email: "+15550100003@phone.cayeshly.temp",
        phone_number: "+15550100003",
        phone_number_verified: true,
        onboarded: true,
        pin_hash,
      },
      select: { id: true },
    });
    await tx.wallet.upsert({
      where: { user_id: sender.id },
      update: {},
      create: {
        user_id: sender.id,
        balance: 500,
        transactions: {
          create: { amount: 500, type: "deposit", status: "completed" },
        },
      },
    });
  });
  console.log("Postman fixtures ready. Sign in using the user and admin OTP requests.");
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
