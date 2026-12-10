import { z } from "zod";
import { phoneNumber } from "@/shared/validation/field";

export const sendOtpSchema = z.object({
  phoneNumber: phoneNumber("Phone number").transform(
    (value) => `+20${value.slice(1)}`,
  ),
});

export const verifyOtpSchema = sendOtpSchema.extend({
  code: z.string().regex(/^\d{6}$/, "Enter the six-digit code."),
});
