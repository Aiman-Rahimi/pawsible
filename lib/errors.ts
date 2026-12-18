/** A failure the user can do something about. `code` is a translation key under `error.` */
export class AppError extends Error {
  constructor(public code: string, public status = 400) {
    super(code);
    this.name = "AppError";
  }
}

export function isUniqueViolation(e: unknown) {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}
