import {
  ApplicationError,
  InvalidRequestError,
  RateLimitError,
} from "@/shared/errors/application-error";
import { apiError } from "@/app/api/_shared/responses";

export function handleRouteError(error: unknown) {
  if (error instanceof RateLimitError) {
    return apiError(error.message, error.status, undefined, {
      "Retry-After": String(error.retryAfterSeconds),
    });
  }

  if (error instanceof ApplicationError) {
    return apiError(
      error.message,
      error.status,
      error instanceof InvalidRequestError ? error.details : undefined,
    );
  }

  console.error(error);

  return apiError("Internal server error.", 500);
}
