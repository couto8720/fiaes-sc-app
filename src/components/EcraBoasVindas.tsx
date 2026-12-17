"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, LogIn, UserPlus } from "lucide-react";
import { pedirInstalacao, plataformaInstalar, subscrever as subscreverInstalar } from "./DicaInstalar";

const EVENTO = "boas-vindas-mudou";

function subscreverVista(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  return () => window.removeEventListener(EVENTO, avisar);
}
// Guardado só em memória: dentro da app (navegar entre páginas) não volta a aparecer, mas abrir o link
// ou recarregar a página mostra-o outra vez. (sessionStorage ficava preso à aba e escondia-o.)
let vistaNestaCarga = false;
const lerVista = () => vistaNestaCarga;

const EVENTO_ABRIR = "boas-vindas-abrir";

/** Volta a mostrar o ecrã (botão "Entrar" do cabeçalho), mesmo que já tenha sido visto. */
export function abrirBoasVindas() {
  window.dispatchEvent(new Event(EVENTO_ABRIR));
}

/**
 * Ecrã de boas-vindas: Entrar, Criar conta ou Instalar a app.
 * Aparece sempre que alguém sem sessão abre o link do site (ou recarrega a página). Depois de escolher
 * (ou "Continuar sem conta") não volta a aparecer ao navegar na app, a não ser com "Entrar" no cabeçalho.
 */
export function EcraBoasVindas({ comSessao }: { comSessao: boolean }) {
  const caminho = usePathname();
  // No servidor conta como "já vista", para o ecrã só aparecer no browser.
  const vista = useSyncExternalStore(subscreverVista, lerVista, () => true);
  const plataforma = useSyncExternalStore(subscreverInstalar, plataformaInstalar, () => null);
  const [passosIos, setPassosIos] = useState(false);
  const [pedido, setPedido] = useState(false);

  useEffect(() => {
    const abrir = () => setPedido(true);
    window.addEventListener(EVENTO_ABRIR, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR, abrir);
  }, []);

  const abrirSozinho =
    !comSessao && !vista && !caminho?.startsWith("/admin") && !caminho?.startsWith("/conta") && !caminho?.startsWith("/auth");
  if (!pedido && !abrirSozinho) return null;

  function marcarVista() {
    vistaNestaCarga = true;
    window.dispatchEvent(new Event(EVENTO));
    setPedido(false);
    setPassosIos(false);
  }

  async function instalar() {
    if (plataforma === "ios") return setPassosIos(true);
    await pedirInstalacao();
    marcarVista();
  }

  const botao =
    "flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold transition active:scale-[0.98]";

  return (
    // pb-20 no conteúdo: o selo "Powered by Netlify" ocupa os 64 px de baixo e tapava "Continuar sem conta".
    <div role="dialog" aria-modal="true" aria-labelledby="boas-vindas-titulo" className="fundo-estadio fixed inset-0 z-[60] overflow-y-auto text-white">
      <div className="mx-auto flex min-h-full max-w-sm flex-col items-center justify-end px-6 pt-10 pb-20 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/simbolo-fiaes.png" alt="Símbolo do Fiães SC" width={88} height={106} className="entrar mb-4 h-28 w-auto drop-shadow-[0_6px_18px_rgb(0_0_0/0.55)]" />
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-destaque">Fundado em 1932 · Fiães</p>
        <h1 id="boas-vindas-titulo" className="mt-1 font-display text-5xl font-semibold uppercase leading-none tracking-wide drop-shadow">
          Bem-vindo ao Fiães SC
        </h1>
        <p className="mt-3 text-sm text-white/85">Calendário, resultados e classificações de todos os escalões.</p>

        <div className="mt-8 flex w-full flex-col gap-3">
          <Link href="/conta" onClick={marcarVista} className={`${botao} bg-destaque text-black shadow-lg shadow-black/30 hover:bg-destaque-claro`}>
            <LogIn size={20} aria-hidden />
            Entrar
          </Link>
          <Link href="/conta/registo" onClick={marcarVista} className={`${botao} border border-white/40 bg-white/10 backdrop-blur-sm hover:bg-white/20`}>
            <UserPlus size={20} aria-hidden />
            Criar conta
          </Link>
          {plataforma && (
            // Maior que os outros (h-16, letra e ícone maiores): instalar a app é o que mais se quer destacar.
            <button
              type="button"
              onClick={instalar}
              className="flex h-16 w-full items-center justify-center gap-3 rounded-xl border-2 border-white/60 bg-white/15 text-xl font-bold backdrop-blur-sm transition hover:bg-white/25 active:scale-[0.98]"
            >
              <Download size={26} aria-hidden />
              Instalar app
            </button>
          )}
          {passosIos && (
            <p className="rounded-xl bg-black/25 p-3 text-left text-sm">
              No iPhone: toca em <strong>Partilhar</strong> <span aria-hidden>⎋</span> na barra do Safari e depois em{" "}
              <strong>Adicionar ao ecrã principal</strong>.
            </p>
          )}
        </div>

        <button type="button" onClick={marcarVista} className="mt-6 text-sm font-semibold text-white/85 underline underline-offset-4 hover:text-white">
          Continuar sem conta
        </button>
      </div>
    </div>
  );
}
