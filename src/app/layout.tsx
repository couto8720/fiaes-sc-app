import type { Metadata, Viewport } from "next";
import { Inter, Teko } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Cabecalho, CabecalhoProvisorio } from "@/components/Cabecalho";
import { MenuLateralSite } from "@/components/MenuLateralSite";
import { EcraBoasVindas } from "@/components/EcraBoasVindas";
import { quemEntrou } from "@/lib/sessao";
import { RegistarServiceWorker } from "@/components/RegistarServiceWorker";
import { PresencaSessao } from "@/components/PresencaSessao";
import { LGPDBanner } from "@/components/lgpd-banner";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Teko: fonte desportiva dos títulos e dos marcadores.
const teko = Teko({ variable: "--font-teko", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "Fiães Sport Clube", template: "%s · Fiães SC" },
  description: "Calendário, resultados, marcadores e classificações de todos os escalões do Fiães Sport Clube.",
  icons: {
    icon: [{ url: "/icones/favicon", type: "image/png", sizes: "48x48" }, { url: "/icones/192", type: "image/png", sizes: "192x192" }],
    apple: [{ url: "/icones/apple", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  // iPhone: abre em ecrã inteiro quando instalada no ecrã principal.
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Fiães SC" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#006633",
  // iPhone com a app instalada: a barra de estado é transparente (statusBarStyle "black-translucent")
  // e a página começa por baixo dela. Com "cover", env(safe-area-inset-top) dá a altura dessa barra,
  // e o cabeçalho e os menus deslizantes descem esse espaço, para o ☰ e o ✕ não ficarem por baixo da hora.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`${inter.variable} ${teko.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={<CabecalhoProvisorio />}>
          <Cabecalho />
        </Suspense>
        <div className="flex flex-1">
          {/* Menu lateral do site (computador fixo; telemóvel desliza com o ☰ do cabeçalho). Não aparece no painel. */}
          <Suspense fallback={null}>
            <MenuLateralSite />
          </Suspense>
          {/* Site público: até ~1000px em computador. Painel visível (data-painel): largura toda, sem margens nem rodapé (variante com-painel em globals.css). */}
          <main className="group/main mx-auto w-full min-w-0 max-w-2xl flex-1 px-4 pt-4 pb-8 md:max-w-5xl md:px-6 com-painel:max-w-none com-painel:p-0 md:com-painel:p-0 com-painel:[&>footer]:hidden">
          {children}
          {/* Rodapé discreto */}
          <footer className="mt-10 border-t border-borda pt-4 text-center text-xs text-suave">
            <Link href="/privacidade" className="font-semibold hover:underline">
              Privacidade
            </Link>
            <span aria-hidden> · </span>
            <Link href="/suporte" className="font-semibold hover:underline">
              Suporte
            </Link>
            <span aria-hidden> · </span>© Fiães Sport Clube
          </footer>
          </main>
        </div>
        {/* Ao abrir o site sem sessão: Entrar, Criar conta ou Instalar (lê a sessão e o URL, por isso dentro de Suspense). */}
        <Suspense fallback={null}>
          <BoasVindas />
        </Suspense>
        <RegistarServiceWorker />
        <PresencaSessao />
        <LGPDBanner />
      </body>
    </html>
  );
}

async function BoasVindas() {
  const quem = await quemEntrou();
  return <EcraBoasVindas comSessao={quem !== null} />;
}
