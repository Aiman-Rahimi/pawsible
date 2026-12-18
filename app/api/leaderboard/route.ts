import { ok, handle, paginate } from "@/lib/api";
import { getLeaderboard } from "@/lib/points";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return handle(async () => ok({ leaderboard: await getLeaderboard(paginate(new URL(req.url), 10).limit) }));
}
