import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/jwt";
import { userRepository } from "@/repositories/user.repository";
import {
  ForbiddenError,
  UnauthorizedError,
} from "@/shared/errors/application-error";

export type UserRole = "user" | "admin";
export type AuthenticatedUser = {
  id: number;
  name: string;
  phoneNumber: string;
  onboarded: boolean;
  role: UserRole;
};

export async function getCurrentUser(
  request?: Request,
): Promise<AuthenticatedUser> {
  const cookieStore = request
    ? new NextRequest(request.url, { headers: request.headers }).cookies
    : await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) {
    throw new UnauthorizedError("Authentication required.");
  }

  const payload = verifyToken(token);
  const user = await userRepository.findById(payload.userId);
  if (!user) {
    throw new UnauthorizedError("Authentication required.");
  }

  return {
    id: user.id,
    name: user.name,
    phoneNumber: user.phone_number,
    onboarded: user.onboarded,
    role: user.role,
  };
}

export async function requireOnboardedUser(request: Request) {
  const user = await getCurrentUser(request);

  if (user.onboarded !== true) {
    throw new ForbiddenError("Complete onboarding before using this feature.");
  }

  return user;
}
