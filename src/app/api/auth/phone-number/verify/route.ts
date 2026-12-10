import { cookies } from "next/headers";
import { readJsonBody } from "@/app/api/_shared/request-body";
import { requireTrustedOrigin } from "@/app/api/_shared/request-origin";
import { apiOk } from "@/app/api/_shared/responses";
import { handleRouteError } from "@/app/api/_shared/route-errors";
import { verifyOtpSchema } from "@/services/auth.schemas";
import { authService } from "@/services/auth.service";
import { parseInput } from "@/shared/validation/parse-input";

export async function POST(request: Request) {
  try {
    requireTrustedOrigin(request);
    const { phoneNumber, code } = parseInput(
      verifyOtpSchema,
      await readJsonBody(request),
    );
    const { user, token } = await authService.verifyOtp(phoneNumber, code);

    const cookieStore = await cookies();

    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    });

    return apiOk({ status: true, user });
  } catch (error) {
    return handleRouteError(error);
  }
}
