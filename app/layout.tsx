import type { Metadata, Viewport } from "next";
import { Figtree, Gabarito } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getT } from "@/lib/i18n/server";
import { dictionary } from "@/lib/i18n";
import { getViewer } from "@/lib/session";

const display = Gabarito({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: { default: t("meta.title"), template: "%s · Pawsible" },
    description: t("meta.description"),
    metadataBase: new URL(process.env.NEXTAUTH_URL ?? "http://localhost:3100"),
    openGraph: { siteName: "Pawsible", type: "website" },
  };
}

export const viewport: Viewport = { themeColor: "#0f3d2e" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ locale, t }, viewer] = await Promise.all([getT(), getViewer()]);
  return (
    <html lang={locale} className={`${display.variable} ${body.variable}`}>
      <body>
        <Providers locale={locale} messages={dictionary(locale)}>
          <a href="#main" className="skip">{t("nav.skip")}</a>
          <Header viewer={viewer && { name: viewer.name, role: viewer.role }} />
          <main id="main">{children}</main>
          <Footer t={t} />
        </Providers>
      </body>
    </html>
  );
}
