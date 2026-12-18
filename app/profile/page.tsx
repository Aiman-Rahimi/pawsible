import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ProfileForm from "@/components/ProfileForm";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { getViewer, isStaff } from "@/lib/session";
import { getRewardTier } from "@/lib/points";
import { formatDate } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.profile") };
}

export default async function Profile() {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login?next=/profile");
  const [{ t, locale }, user, counts] = await Promise.all([
    getT(),
    prisma.user.findUniqueOrThrow({ where: { id: viewer.id }, select: { bio: true, createdAt: true } }),
    prisma.adoptionRequest.groupBy({ by: ["status"], where: { userId: viewer.id }, _count: { _all: true } }),
  ]);
  const n = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0;

  return (
    <div className="wrap section-sm" style={{ maxWidth: 920 }}>
      <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
        <span className="avatar" style={{ width: 72, height: 72, fontSize: 30 }} aria-hidden>{viewer.name[0]?.toUpperCase()}</span>
        <div>
          <h1 className="h-lg">{viewer.name}</h1>
          <p className="muted">{viewer.email} · {t("profile.member_since", { date: formatDate(user.createdAt, locale) })}</p>
        </div>
      </div>
      <div style={{ display: "grid", gap: 32, marginTop: 40 }} className="md:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="h-sm" style={{ marginBottom: 16 }}>{t("profile.details")}</h2>
          <ProfileForm name={viewer.name} bio={user.bio ?? ""} />
        </section>
        <section className="stack">
          {isStaff(viewer) ? (
            <Link href="/dashboard" className="panel" style={{ display: "block", textDecoration: "none" }}>
              <b>{t("nav.dashboard")}</b>
              <p className="small muted">{t(`role.${viewer.role}`)}</p>
            </Link>
          ) : (
            <Link href="/adoption/mine" className="panel" style={{ display: "block", textDecoration: "none" }}>
              <b>{t("nav.my_applications")}</b>
              <p className="small muted">{t("profile.app_counts", { open: n("PENDING"), approved: n("APPROVED") })}</p>
            </Link>
          )}
          <Link href="/rewards" className="panel" style={{ display: "block", textDecoration: "none" }}>
            <b>{t("nav.rewards")}</b>
            <p className="small muted">{viewer.points} · {t(`tier.${getRewardTier(viewer.points).key}`)}</p>
          </Link>
          <Link href="/favorites" className="panel" style={{ display: "block", textDecoration: "none" }}>
            <b>{t("nav.saved")}</b>
          </Link>
        </section>
      </div>
    </div>
  );
}
