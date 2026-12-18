import prisma from "@/lib/prisma";
import { ok, err, handle, readBody, requireAuth, requireRole } from "@/lib/api";
import { decideApplication, decisionSchema, withdrawApplication } from "@/lib/adoptions";
import { isStaff } from "@/lib/session";
import { maskEmail } from "@/lib/demo";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const { id } = await params;
    const request = await prisma.adoptionRequest.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        pet: { select: { id: true, name: true, breed: true, photoUrl: true, status: true, species: true } },
      },
    });
    if (!request || (!isStaff(user) && request.userId !== user.id)) return err("request_not_found", 404);
    return ok({ request: { ...request, user: { ...request.user, email: maskEmail(request.user.email) } } });
  });
}

// Staff decision: approve or turn down.
export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    const { user, response } = await requireRole(["ADMIN", "MODERATOR"]);
    if (response) return response;
    const { id } = await params;
    const input = await readBody(req, decisionSchema);
    const { request, closedCount } = await decideApplication(user, id, input);
    return ok({ request, closedCount });
  });
}

// The applicant withdraws a waiting application.
export async function DELETE(_: Request, { params }: Ctx) {
  return handle(async () => {
    const { user, response } = await requireAuth();
    if (response) return response;
    const { id } = await params;
    await withdrawApplication(user, id);
    return ok({ withdrawn: true });
  });
}
