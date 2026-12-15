"use client";

import { useEffect } from "react";
import { COOKIE_PRESENCA, INTERVALO_PRESENCA_MS, OPCOES_COOKIE_PRESENCA } from "@/lib/presenca";

function temSessao() {
  return /(?:^|;\s*)sb-[^=]*-auth-token/.test(document.cookie);
}

function marcarPresenca() {
  if (!temSessao()) return;
  let texto = `${COOKIE_PRESENCA}=${Date.now()}; Path=${OPCOES_COOKIE_PRESENCA.path}; SameSite=Lax`;
  if (OPCOES_COOKIE_PRESENCA.secure) texto += "; Secure";
  document.cookie = texto;
}

// Enquanto este separador estiver aberto (mesmo em segundo plano), diz ao servidor que o site
// continua aberto. Fechado o separador, a presença deixa de ser renovada e, ao voltar, o proxy
// termina a sessão (ver lib/presenca.ts). Ao voltar a um separador que esteve congelado
// (ex.: telemóvel), renova logo: o separador nunca foi fechado.
export function PresencaSessao() {
  useEffect(() => {
    marcarPresenca();
    const intervalo = window.setInterval(marcarPresenca, INTERVALO_PRESENCA_MS);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") marcarPresenca();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("pageshow", marcarPresenca);
    window.addEventListener("focus", marcarPresenca);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("pageshow", marcarPresenca);
      window.removeEventListener("focus", marcarPresenca);
    };
  }, []);
  return null;
}
