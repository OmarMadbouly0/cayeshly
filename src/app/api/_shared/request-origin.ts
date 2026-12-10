import { ForbiddenError } from "@/shared/errors/application-error";

export function requireTrustedOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const trustedOrigin = new URL(process.env.APP_URL || request.url).origin;
  if (origin !== trustedOrigin) {
    throw new ForbiddenError("Untrusted request origin.");
  }
}
