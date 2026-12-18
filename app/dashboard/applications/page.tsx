import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { z } from "zod";
import DashTabs from "@/components/DashTabs";
import DecisionPanel from "@/components/DecisionPanel";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { formatDate, timeAgo } from "@/lib/format";
import { maskEmail } from "@/lib/demo";
import { SYSTEM_NOTE_KEYS } from "@/lib/adoptions";
import { plural } from "@/lib/i18n/core";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("dash.applications") };
}

const STATUSES = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
const qSchema = z.object({ status: z.enum(STATUSES).catch("PENDING"), pet: z.string().max(40).optional().catch(undefined) });

export default async function Applications({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = qSchema.parse(await searchParams);
  const where = { status: q.status, ...(q.pet && { petId: q.pet }) };
  const [{ t, locale }, rows, counts, pendingTotal] = await Promise.all([
    getT(),
    prisma.adoptionRequest.findMany({
      where,
      orderBy: { requestDate: q.status === "PENDING" ? "asc" : "desc" },
      take: 50,
      include: {
        user: { select: { name: true, email: true, createdAt: true } },
        pet: { select: { id: true, name: true, breed: true, photoUrl: true, location: { select: { city: true } } } },
        decidedBy: { select: { name: true } },
      },
    }),
    prisma.adoptionRequest.groupBy({ by: ["status"], where: q.pet ? { petId: q.pet } : {}, _count: { _all: true } }),
    prisma.adoptionRequest.count({ where: { status: "PENDING" } }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0;
  // How many people are waiting for the same pet, so staff can see the choice they are making.
  const competing = await prisma.adoptionRequest.groupBy({ by: ["petId"], where: { status: "PENDING", petId: { in: rows.map((r) => r.petId) } }, _count: { _all: true } });
  const othersFor = (petId: string) => Math.max(0, (competing.find((c) => c.petId === petId)?._count._all ?? 1) - 1);
  const tab = (s: string) => `/dashboard/applications?status=${s}${q.pet ? `&pet=${q.pet}` : ""}`;

  return (
    <div className="wrap section-sm">
      <h1 className="h-lg" style={{ marginBottom: 24 }}>{t("dash.applications")}</h1>
      <DashTabs t={t} current="applications" pending={pendingTotal} />
      <nav className="choice-group" aria-label={t("dash.filter_status")} style={{ marginBottom: 24 }}>
        {STATUSES.map((s) => (
          <Link key={s} href={tab(s)} className={`btn btn-sm ${q.status === s ? "btn-primary" : "btn-line"}`} aria-current={q.status === s ? "page" : undefined}>
            {t(`req.${s}`)} ({count(s)})
          </Link>
        ))}
        {q.pet && <Link href={`/dashboard/applications?status=${q.status}`} className="btn btn-ghost btn-sm">{t("dash.all_pets")}</Link>}
      </nav>

      {rows.length === 0 && <p className="empty">{t("dash.none_here")}</p>}
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 16 }}>
        {rows.map((r) => {
          const others = othersFor(r.petId);
          return (
            <li key={r.id} className="panel">
              <div style={{ display: "grid", gap: 20 }} className="md:grid-cols-[220px_1fr]">
                <Link href={`/pets/${r.pet.id}`} style={{ display: "flex", gap: 12, alignItems: "center", textDecoration: "none", alignSelf: "start" }}>
                  {r.pet.photoUrl && <Image src={r.pet.photoUrl} alt="" width={56} height={56} className="thumb" />}
                  <span><b>{r.pet.name}</b><br /><span className="small muted">{r.pet.breed}{r.pet.location && `, ${r.pet.location.city}`}</span></span>
                </Link>
                <div>
                  <div className="row-between" style={{ alignItems: "start" }}>
                    <div>
                      <b style={{ fontSize: 18 }}>{r.user.name}</b>
                      <p className="small muted">{maskEmail(r.user.email)} · {t("dash.member_since", { date: formatDate(r.user.createdAt, locale) })}</p>
                    </div>
                    <span className="small muted" title={formatDate(r.requestDate, locale, true)}>{timeAgo(r.requestDate, locale)}</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                    {r.homeType && <span className="chip">{t(`home_type.${r.homeType}`)}</span>}
                    {r.hasYard != null && <span className="chip">{t(r.hasYard ? "dash.has_yard" : "dash.no_yard")}</span>}
                    {r.status === "PENDING" && others > 0 && <span className="chip pink">{plural(t, "dash.others", others)}</span>}
                  </div>
                  {r.message && <p style={{ marginTop: 14 }}>{r.message}</p>}
                  {r.experience && <p className="small" style={{ marginTop: 10 }}><b>{t("dash.experience")}</b> {r.experience}</p>}
                  {r.status === "PENDING" ? (
                    <DecisionPanel id={r.id} petName={r.pet.name} applicant={r.user.name} others={others} />
                  ) : (
                    <p className="small muted" style={{ marginTop: 14 }}>
                      {t(`req.${r.status}`)}{r.decidedAt && ` · ${formatDate(r.decidedAt, locale)}`}{r.decidedBy && ` · ${r.decidedBy.name}`}
                      {r.reviewNote && <><br />{SYSTEM_NOTE_KEYS[r.reviewNote] ? t(SYSTEM_NOTE_KEYS[r.reviewNote]) : r.reviewNote}</>}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
