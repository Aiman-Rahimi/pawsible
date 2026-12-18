"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useI18n } from "@/components/I18nProvider";

type Props = { months: { month: string; received: number; approved: number }[]; species: { species: string; count: number }[] };

export default function DashboardCharts({ months, species }: Props) {
  const { t, locale } = useI18n();
  const fmt = new Intl.DateTimeFormat(locale === "ms" ? "ms-MY" : "en-GB", { month: "short", timeZone: "UTC" });
  const data = months.map((m) => ({ ...m, label: fmt.format(new Date(m.month)) }));
  const max = Math.max(1, ...species.map((s) => s.count));

  return (
    <div style={{ display: "grid", gap: 24 }} className="lg:grid-cols-[1.6fr_1fr]">
      <figure className="panel" style={{ margin: 0 }}>
        <figcaption className="row-between" style={{ marginBottom: 16 }}>
          <b>{t("dash.chart_title")}</b>
          <span className="small" style={{ display: "flex", gap: 14 }}>
            <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "#c9d6cc", marginRight: 6 }} />{t("dash.received")}</span>
            <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: "#0f3d2e", marginRight: 6 }} />{t("dash.approved")}</span>
          </span>
        </figcaption>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={4}>
              <CartesianGrid vertical={false} stroke="#e8eee6" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#55665d", fontSize: 13 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} tick={{ fill: "#55665d", fontSize: 13 }} />
              <Tooltip cursor={{ fill: "#f3f6f1" }} contentStyle={{ borderRadius: 10, border: "1px solid #dfe6de" }} />
              <Bar dataKey="received" name={t("dash.received")} fill="#c9d6cc" radius={[4, 4, 0, 0]} />
              <Bar dataKey="approved" name={t("dash.approved")} fill="#0f3d2e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </figure>
      <figure className="panel" style={{ margin: 0 }}>
        <figcaption style={{ marginBottom: 16 }}><b>{t("dash.species_title")}</b></figcaption>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 14 }}>
          {species.map((s) => (
            <li key={s.species}>
              <div className="row-between small"><span>{t(`species.${s.species}.plural`)}</span><b>{s.count}</b></div>
              <div className="meter"><i style={{ width: `${(s.count / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      </figure>
    </div>
  );
}
