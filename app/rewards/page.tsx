import type { Metadata } from "next";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { getT } from "@/lib/i18n/server";
import { getViewer } from "@/lib/session";
import { getLeaderboard, getNextReward, getRewardTier, POINT_VALUES, REWARD_TIERS } from "@/lib/points";
import { formatDate, formatNumber } from "@/lib/format";
import type { ActivityType } from "@/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("nav.rewards") };
}

const EARN: ActivityType[] = ["PROFILE_COMPLETE", "FIRST_REQUEST", "REQUEST_APPROVED", "REVIEW_LEFT", "PET_FAVORITED", "DAILY_VISIT"];

export default async function Rewards() {
  const [{ t, locale }, viewer, board] = await Promise.all([getT(), getViewer(), getLeaderboard(10)]);
  const history = viewer ? await prisma.activityLog.findMany({ where: { userId: viewer.id }, orderBy: { createdAt: "desc" }, take: 8 }) : [];
  const points = viewer?.points ?? 0;
  const tier = getRewardTier(points);
  const next = getNextReward(points);

  return (
    <div className="wrap section-sm">
      <h1 className="h-lg">{t("rewards.title")}</h1>
      <p className="lede" style={{ marginTop: 10 }}>{t("rewards.lede")}</p>

      <div style={{ display: "grid", gap: 24, marginTop: 36 }} className="lg:grid-cols-[1.1fr_1fr]">
        <section className="panel" style={{ background: "var(--pink)", borderColor: "transparent" }}>
          {viewer ? (
            <>
              <p className="small">{t("rewards.your_points")}</p>
              <p style={{ font: "800 64px/1 var(--font-display)", letterSpacing: "-0.04em", marginTop: 6 }}>{formatNumber(points, locale)}</p>
              <p style={{ marginTop: 10 }}><b>{t(`tier.${tier.key}`)}</b></p>
              {next.tier ? (
                <>
                  <div className="meter" style={{ background: "rgba(255,255,255,.6)", height: 10, borderRadius: 5, marginTop: 16 }}><i style={{ width: `${next.progress}%`, borderRadius: 5 }} /></div>
                  <p className="small" style={{ marginTop: 8 }}>{t("rewards.to_next", { n: next.pointsNeeded, tier: t(`tier.${next.tier.key}`) })}</p>
                </>
              ) : (
                <p className="small" style={{ marginTop: 8 }}>{t("rewards.top_tier")}</p>
              )}
              {history.length > 0 && (
                <ul style={{ listStyle: "none", padding: 0, margin: "24px 0 0", display: "grid", gap: 8 }}>
                  {history.map((h) => (
                    <li key={h.id} className="row-between small" style={{ background: "rgba(255,255,255,.65)", borderRadius: 10, padding: "10px 12px" }}>
                      <span>{t(`activity.${h.type}`)} <span className="muted">· {formatDate(h.createdAt, locale)}</span></span>
                      <b>+{h.points}</b>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <h2 className="h-md">{t("rewards.join_title")}</h2>
              <p style={{ marginTop: 8 }}>{t("rewards.join_body")}</p>
              <Link href="/auth/register" className="btn btn-primary" style={{ marginTop: 16 }}>{t("nav.join")}</Link>
            </>
          )}
        </section>

        <section>
          <h2 className="h-md" style={{ marginBottom: 12 }}>{t("rewards.how")}</h2>
          <table className="table">
            <tbody>
              {EARN.map((a) => (
                <tr key={a}>
                  <td>{t(`earn.${a}`)}</td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}><b>+{POINT_VALUES[a]}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3 className="h-sm" style={{ margin: "28px 0 12px" }}>{t("rewards.tiers")}</h3>
          <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexWrap: "wrap", gap: 8 }}>
            {REWARD_TIERS.map((r) => (
              <li key={r.key} className={`chip ${r.key === tier.key && viewer ? "pink" : ""}`}>{t(`tier.${r.key}`)} · {r.minPoints}</li>
            ))}
          </ol>
        </section>
      </div>

      <section style={{ marginTop: 56 }}>
        <h2 className="h-md">{t("rewards.board")}</h2>
        <p className="muted small" style={{ marginTop: 4, marginBottom: 16 }}>{t("rewards.board_note")}</p>
        <table className="table">
          <thead><tr><th style={{ width: 60 }}>#</th><th>{t("rewards.col.name")}</th><th>{t("rewards.col.tier")}</th><th className="hide-sm">{t("rewards.col.adoptions")}</th><th style={{ textAlign: "right" }}>{t("rewards.col.points")}</th></tr></thead>
          <tbody>
            {board.map((u) => (
              <tr key={u.id} style={u.id === viewer?.id ? { background: "#fff8f1" } : undefined}>
                <td style={{ font: "800 20px/1 var(--font-display)" }}>{u.rank}</td>
                <td><b>{u.name}</b>{u.id === viewer?.id && <span className="chip pink" style={{ marginLeft: 8 }}>{t("rewards.you")}</span>}</td>
                <td>{t(`tier.${u.tier}`)}</td>
                <td className="hide-sm">{u.adoptions}</td>
                <td style={{ textAlign: "right" }}><b>{formatNumber(u.points, locale)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
