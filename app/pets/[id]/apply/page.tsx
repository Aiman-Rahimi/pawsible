import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ApplicationForm from "@/components/ApplicationForm";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { countryName } from "@/lib/format";

export default async function ApplyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getViewer();
  if (!viewer) redirect(`/auth/login?next=/pets/${id}/apply`);
  const [{ t, locale }, pet] = await Promise.all([
    getT(),
    prisma.pet.findUnique({ where: { id }, select: { id: true, name: true, breed: true, photoUrl: true, status: true, location: true } }),
  ]);
  if (!pet) notFound();
  const existing = await prisma.adoptionRequest.findFirst({ where: { userId: viewer.id, petId: id, status: { in: ["PENDING", "APPROVED"] } } });

  let blocker: string | null = null;
  if (viewer.role !== "ADOPTER") blocker = t("error.staff_cannot_apply");
  else if (existing) blocker = t("error.already_applied");
  else if (pet.status !== "AVAILABLE") blocker = t("error.pet_not_available");

  return (
    <div className="wrap section-sm" style={{ maxWidth: 880 }}>
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 32 }}>
        {pet.photoUrl && <Image src={pet.photoUrl} alt="" width={72} height={72} className="thumb" style={{ width: 72, height: 72 }} />}
        <div>
          <h1 className="h-lg">{t("apply.title", { name: pet.name })}</h1>
          <p className="muted" style={{ marginTop: 4 }}>
            {pet.breed}{pet.location && ` · ${pet.location.name}, ${countryName(pet.location.country, locale)}`}
          </p>
        </div>
      </div>
      {blocker ? (
        <div className="stack">
          <p className="notice warn">{blocker}</p>
          <Link href={`/pets/${pet.id}`} className="btn btn-line">{t("apply.back", { name: pet.name })}</Link>
        </div>
      ) : (
        <>
          <p className="lede" style={{ marginBottom: 32 }}>{t("apply.intro", { shelter: pet.location?.name ?? t("apply.the_shelter") })}</p>
          <ApplicationForm petId={pet.id} petName={pet.name} />
        </>
      )}
    </div>
  );
}
