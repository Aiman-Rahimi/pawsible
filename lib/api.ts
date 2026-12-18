import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { AppError } from "@/lib/errors";
import { getViewer, type Viewer } from "@/lib/session";
import type { Role } from "@/types";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function err(code: string, status = 400) {
  return NextResponse.json({ error: code }, { status });
}

type Guard = { user: Viewer; response: null } | { user: null; response: NextResponse };

export async function requireAuth(): Promise<Guard> {
  const user = await getViewer();
  if (!user) return { user: null, response: err("unauthorized", 401) };
  return { user, response: null };
}

export async function requireRole(roles: Role[]): Promise<Guard> {
  const guard = await requireAuth();
  if (guard.response) return guard;
  if (!roles.includes(guard.user.role)) return { user: null, response: err("forbidden", 403) };
  return guard;
}

export async function readBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new AppError("invalid_json");
  }
  return schema.parse(body);
}

/** Turns thrown errors into a JSON answer, so route handlers stay short. */
export async function handle(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AppError) return err(e.code, e.status);
    if (e instanceof ZodError) {
      const issue = e.issues[0];
      return NextResponse.json({ error: "invalid_input", field: issue?.path.join("."), detail: issue?.message }, { status: 422 });
    }
    console.error(e);
    return err("server_error", 500);
  }
}

export function paginate(url: URL, fallback = 12) {
  const num = (v: string | null, d: number) => {
    const n = Number.parseInt(v ?? "", 10);
    return Number.isFinite(n) && n > 0 ? n : d;
  };
  const page = num(url.searchParams.get("page"), 1);
  const limit = Math.min(48, num(url.searchParams.get("limit"), fallback));
  return { page, limit, skip: (page - 1) * limit };
}
