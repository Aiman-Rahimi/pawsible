import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <div className="wrap section">
      <h1 className="h-xl">404</h1>
      <p className="lede" style={{ marginTop: 16 }}>{t("nf.body")}</p>
      <Link href="/pets" className="btn btn-primary" style={{ marginTop: 24 }}>{t("mine.browse")}</Link>
    </div>
  );
}
