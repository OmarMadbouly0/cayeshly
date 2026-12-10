import { NextResponse } from "next/server";

export function apiOk(data: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(data, { status, headers });
}

export function apiError(
  message: string,
  status: number,
  errors?: unknown,
  headers?: HeadersInit,
) {
  return NextResponse.json({ error: message, errors }, { status, headers });
}
