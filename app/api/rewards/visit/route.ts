import { ok, handle, requireAuth } from "@/lib/api";
import { awardPoints } from "@/lib/points";

// Called once a day by the browser. The points rules stop it paying more than once per day.
export async function POST() {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const result = await awardPoints(user.id, "DAILY_VISIT");
    return ok({ awarded: result.status === "success" });
  });
}
