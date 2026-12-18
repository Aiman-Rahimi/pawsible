import Link from "next/link";
import Logo from "@/components/Logo";
import type { T } from "@/lib/i18n";

export default function Footer({ t }: { t: T }) {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Link href="/" className="logo" style={{ color: "#fff" }}><Logo /></Link>
            <p style={{ marginTop: 14, maxWidth: 380 }}>{t("footer.about")}</p>
          </div>
          <div>
            <h3>{t("footer.adopt")}</h3>
            <ul>
              <li><Link href="/pets?species=Dog">{t("species.Dog.plural")}</Link></li>
              <li><Link href="/pets?species=Cat">{t("species.Cat.plural")}</Link></li>
              <li><Link href="/pets?species=Rabbit">{t("species.Rabbit.plural")}</Link></li>
              <li><Link href="/match">{t("nav.match")}</Link></li>
            </ul>
          </div>
          <div>
            <h3>{t("footer.explore")}</h3>
            <ul>
              <li><Link href="/shelters">{t("nav.shelters")}</Link></li>
              <li><Link href="/guide">{t("nav.guide")}</Link></li>
              <li><Link href="/community">{t("nav.community")}</Link></li>
              <li><Link href="/rewards">{t("nav.rewards")}</Link></li>
            </ul>
          </div>
          <div>
            <h3>{t("footer.project")}</h3>
            <ul>
              <li><a href="https://github.com/AIMAN-RAHIMI/pawsible">{t("footer.source")}</a></li>
            </ul>
          </div>
        </div>
        <p className="tiny" style={{ marginTop: 40, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,.15)", color: "#b8cbc1" }}>
          {t("footer.disclaimer")}
        </p>
      </div>
    </footer>
  );
}
