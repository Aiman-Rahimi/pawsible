import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import DashTabs from "@/components/DashTabs";
import DashboardCharts from "@/components/DashboardCharts";
import prisma from "@/lib/prisma";
import { dashboardData } from "@/lib/dashboard";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { isDemo } from "@/lib/demo";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.dashboard") };
}

export default async function Dashboard() {
  const [{ t, locale }, viewer, d, recent] = await Promise.all([
    getT(),
    getViewer(),
    dashboardData(),
    prisma.adoptionRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { requestDate: "asc" },
      take: 5,
      include: { user: { select: { name: true } }, pet: { select: { id: true, name: true, photoUrl: true } } },
    }),
  ]);

  return (
    <div className="wrap section-sm">
      <h1 className="h-lg">{t("dash.hello", { name: viewer!.name.split(" ")[0] })}</h1>
      <p className="muted" style={{ marginTop: 6, marginBottom: 24 }}>{t("dash.sub")}</p>
      {isDemo() && <p className="notice warn" style={{ marginBottom: 24 }}>{t("dash.demo_note")}</p>}
      <DashTabs t={t} current="overview" pending={d.pending} />

      <div className="kpis">
        <div><b>{d.pending}</b><span>{t("dash.kpi.pending")}</span></div>
        <div><b>{d.available}</b><span>{t("dash.kpi.available", { hold: d.onHold })}</span></div>
        <div><b>{d.adopted30}</b><span>{t("dash.kpi.adopted30")}</span></div>
        <div><b>{d.medianDays == null ? "-" : t("dash.days", { n: Math.max(1, Math.round(d.medianDays)) })}</b><span>{t("dash.kpi.median")}</span></div>
      </div>

      {viewer!.role === "ADMIN" && d.queue > 0 && (
        <p className="notice warn" style={{ marginTop: 16 }}>{t("dash.queue", { n: d.queue })}</p>
      )}

      <section style={{ marginTop: 32 }}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 className="h-md">{t("dash.waiting_longest")}</h2>
          <Link href="/dashboard/applications" className="link">{t("dash.see_all")}</Link>
        </div>
        {recent.length ? (
          <table className="table">
            <thead><tr><th>{t("dash.col.pet")}</th><th>{t("dash.col.applicant")}</th><th>{t("dash.col.sent")}</th><th><span className="sr-only">{t("dash.col.action")}</span></th></tr></thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      {r.pet.photoUrl && <Image src={r.pet.photoUrl} alt="" width={40} height={40} className="thumb" style={{ width: 40, height: 40 }} />}
                      <b>{r.pet.name}</b>
                    </span>
                  </td>
                  <td>{r.user.name}</td>
                  <td className="muted">{formatDate(r.requestDate, locale)}</td>
                  <td style={{ textAlign: "right" }}><Link className="btn btn-line btn-sm" href={`/dashboard/applications?pet=${r.pet.id}`}>{t("dash.review")}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="notice ok">{t("dash.all_clear")}</p>
        )}
      </section>

      <section style={{ marginTop: 40 }}>
        <DashboardCharts months={d.months} species={d.species} />
      </section>
    </div>
  );
}
