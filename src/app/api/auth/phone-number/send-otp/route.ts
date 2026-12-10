import { readJsonBody } from "@/app/api/_shared/request-body";
import { requireTrustedOrigin } from "@/app/api/_shared/request-origin";
import { apiOk } from "@/app/api/_shared/responses";
import { handleRouteError } from "@/app/api/_shared/route-errors";
import { sendOtpSchema } from "@/services/auth.schemas";
import { authService } from "@/services/auth.service";
import { parseInput } from "@/shared/validation/parse-input";

export async function POST(request: Request) {
  try {
    requireTrustedOrigin(request);
    const { phoneNumber } = parseInput(
      sendOtpSchema,
      await readJsonBody(request),
    );
    authService.sendOtp(phoneNumber);
    return apiOk({ success: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
