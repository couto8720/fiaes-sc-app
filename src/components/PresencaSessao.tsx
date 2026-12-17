"use client";

import { useEffect } from "react";
import {
  COOKIE_APP,
  COOKIE_PRESENCA,
  FOLGA_SAIDA_MS,
  INTERVALO_PRESENCA_MS,
  LIMITE_PRESENCA_MS,
  OPCOES_COOKIE_APP,
  OPCOES_COOKIE_PRESENCA,
} from "@/lib/presenca";

function temSessao() {
  return /(?:^|;\s*)sb-[^=]*-auth-token/.test(document.cookie);
}

function escreverPresenca(quando: number) {
  if (!temSessao()) return;
  let texto = `${COOKIE_PRESENCA}=${quando}; Path=${OPCOES_COOKIE_PRESENCA.path}; SameSite=Lax`;
  if (OPCOES_COOKIE_PRESENCA.secure) texto += "; Secure";
  document.cookie = texto;
}

// App instalada (ecrã inteiro): grava a marca da app, para fechar a app não terminar a sessão.
// Site no browser: apaga-a (no Android a app e o Chrome partilham os cookies).
function marcarApp() {
  const naApp =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true;
  let texto = `${COOKIE_APP}=1; Path=${OPCOES_COOKIE_APP.path}; SameSite=Lax`;
  texto += naApp ? `; Max-Age=${OPCOES_COOKIE_APP.maxAge}` : "; Max-Age=0";
  if (OPCOES_COOKIE_APP.secure) texto += "; Secure";
  document.cookie = texto;
}

function marcarPresenca() {
  escreverPresenca(Date.now());
}

// O separador vai fechar (ou sair para outra página): a presença passa a expirar daqui a FOLGA_SAIDA_MS.
// Se for só um recarregar ou outra página do site, a página nova renova-a logo.
// Se houver outro separador do site aberto, renova-a quando a pessoa voltar a ele (focus/visibilitychange).
function marcarSaida() {
  escreverPresenca(Date.now() - LIMITE_PRESENCA_MS + FOLGA_SAIDA_MS);
}

// Enquanto este separador estiver aberto (mesmo em segundo plano), diz ao servidor que o site
// continua aberto. Fechado o separador, a presença deixa de ser renovada e, ao voltar, o proxy
// termina a sessão (ver lib/presenca.ts). Ao voltar a um separador que esteve congelado
// (ex.: telemóvel), renova logo: o separador nunca foi fechado.
// Na app instalada a sessão não termina ao fechar (marca da app, ver lib/presenca.ts).
export function PresencaSessao() {
  useEffect(() => {
    marcarApp();
    marcarPresenca();
    const intervalo = window.setInterval(marcarPresenca, INTERVALO_PRESENCA_MS);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") marcarPresenca();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("pageshow", marcarPresenca);
    window.addEventListener("focus", marcarPresenca);
    window.addEventListener("pagehide", marcarSaida);
    return () => {
      window.removeEventListener("pagehide", marcarSaida);
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("pageshow", marcarPresenca);
      window.removeEventListener("focus", marcarPresenca);
    };
  }, []);
  return null;
}
