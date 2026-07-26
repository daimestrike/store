import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getSettings } from "@/lib/repo";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSettings();
  const name = settings.shopName;
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${name} — упаковка и хозтовары оптом`,
      template: `%s — ${name}`,
    },
    description:
      "Оптовая продажа упаковочных материалов, одноразовой посуды и хозтоваров. Цена от 1 упаковки, ступенчатые скидки по объёму, доставка и самовывоз.",
    keywords: ["упаковка оптом", "одноразовая посуда оптом", "хозтовары оптом", "пакеты оптом", "гофрокороб"],
    openGraph: { type: "website", locale: "ru_RU", siteName: name },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
