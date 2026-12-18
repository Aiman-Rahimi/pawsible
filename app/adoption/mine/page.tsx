import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import WithdrawButton from "@/components/WithdrawButton";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { MAX_OPEN_APPLICATIONS, SYSTEM_NOTE_KEYS } from "@/lib/adoptions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("mine.title") };
}

export default async function MyApplications({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/login?next=/adoption/mine");
  const [{ t, locale }, { sent }, requests] = await Promise.all([
    getT(),
    searchParams,
    prisma.adoptionRequest.findMany({
      where: { userId: viewer.id },
      orderBy: { requestDate: "desc" },
      include: { pet: { select: { id: true, name: true, breed: true, photoUrl: true, status: true, location: { select: { name: true } } } } },
    }),
  ]);
  const open = requests.filter((r) => r.status === "PENDING").length;

  return (
    <div className="wrap section-sm" style={{ maxWidth: 920 }}>
      <h1 className="h-lg">{t("mine.title")}</h1>
      <p className="muted" style={{ marginTop: 6 }}>{t("mine.sub", { open, max: MAX_OPEN_APPLICATIONS })}</p>
      {sent && <p className="notice ok" role="status" style={{ marginTop: 20 }}>{t("mine.sent", { name: sent })}</p>}

      {requests.length === 0 ? (
        <div className="empty" style={{ marginTop: 32 }}>
          <h2 className="h-sm">{t("mine.empty_title")}</h2>
          <p className="muted" style={{ marginTop: 6 }}>{t("mine.empty_body")}</p>
          <Link href="/pets" className="btn btn-primary" style={{ marginTop: 16 }}>{t("mine.browse")}</Link>
        </div>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: "32px 0 0", display: "grid", gap: 16 }}>
          {requests.map((r) => {
            const decided = r.status !== "PENDING";
            const bad = r.status === "REJECTED" || r.status === "CANCELLED";
            return (
              <li key={r.id} className="panel">
                <div style={{ display: "flex", gap: 16, alignItems: "start", flexWrap: "wrap" }}>
                  {r.pet.photoUrl && <Image src={r.pet.photoUrl} alt="" width={72} height={72} className="thumb" style={{ width: 72, height: 72 }} />}
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div className="row-between" style={{ alignItems: "start" }}>
                      <div>
                        <Link href={`/pets/${r.pet.id}`} className="h-sm" style={{ textDecoration: "none", fontFamily: "var(--font-display)", fontWeight: 700 }}>{r.pet.name}</Link>
                        <p className="small muted">{r.pet.breed}{r.pet.location && ` · ${r.pet.location.name}`}</p>
                      </div>
                      <span className={`chip ${r.status === "APPROVED" ? "good" : bad ? "bad" : "warn"}`}>{t(`req.${r.status}`)}</span>
                    </div>
                    <ol className="timeline" style={{ marginTop: 20 }} aria-label={t("mine.progress")}>
                      <li className="done">{t("mine.step.sent")}<br /><span className="tiny">{formatDate(r.requestDate, locale)}</span></li>
                      <li className={decided ? "done" : ""}>{t("mine.step.review")}</li>
                      <li className={decided ? (bad ? "done bad" : "done") : ""}>
                        {decided ? t(`req.${r.status}`) : t("mine.step.decision")}
                        {r.decidedAt && <><br /><span className="tiny">{formatDate(r.decidedAt, locale)}</span></>}
                      </li>
                    </ol>
                    {r.reviewNote && <p className="notice" style={{ marginTop: 16 }}><b>{t("mine.note")}</b> {SYSTEM_NOTE_KEYS[r.reviewNote] ? t(SYSTEM_NOTE_KEYS[r.reviewNote]) : r.reviewNote}</p>}
                    {r.status === "APPROVED" && <p className="small" style={{ marginTop: 12 }}>{t("mine.approved_next")}</p>}
                    {r.status === "PENDING" && (
                      <div style={{ marginTop: 16 }}>
                        <WithdrawButton id={r.id} petName={r.pet.name} />
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
