import { ok, handle, requireRole } from "@/lib/api";
import { dashboardData } from "@/lib/dashboard";

export async function GET() {
  return handle(async () => {
    const { response } = await requireRole(["ADMIN", "MODERATOR"]);
    if (response) return response;
    return ok(await dashboardData());
  });
}
