import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import { cookieDeSessao } from "./cookies-sessao";
import { COOKIE_APP, COOKIE_PRESENCA, OPCOES_COOKIE_PRESENCA, gravaSessao, pedidoDaApp } from "../presenca";

type Opcoes = {
  path?: string;
  domain?: string;
  maxAge?: number;
  expires?: Date;
  sameSite?: boolean | "lax" | "strict" | "none";
  secure?: boolean;
};

function lerCookies() {
  if (!document.cookie) return [];
  return document.cookie.split(/;\s*/).map((par) => {
    const i = par.indexOf("=");
    const name = decodeURIComponent(i < 0 ? par : par.slice(0, i));
    const value = i < 0 ? "" : decodeURIComponent(par.slice(i + 1));
    return { name, value };
  });
}

function escreverCookie(name: string, value: string, opcoes: Opcoes) {
  let texto = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;
  texto += `; Path=${opcoes.path ?? "/"}`;
  if (opcoes.domain) texto += `; Domain=${opcoes.domain}`;
  if (opcoes.maxAge !== undefined) texto += `; Max-Age=${opcoes.maxAge}`;
  if (opcoes.expires) texto += `; Expires=${opcoes.expires.toUTCString()}`;
  if (opcoes.sameSite) texto += `; SameSite=${opcoes.sameSite === true ? "Strict" : opcoes.sameSite}`;
  if (opcoes.secure) texto += "; Secure";
  document.cookie = texto;
}

// Cliente para componentes "use client" (ex.: subscrição em tempo real dos jogos).
// No site os cookies de login são de sessão: a sessão termina quando o browser fecha (na app instalada não).
export function createClient() {
  return createBrowserClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: lerCookies,
      setAll(cookiesToSet) {
        // App instalada: os cookies de login mantêm a validade (fechar a app não termina a sessão).
        const naApp = pedidoDaApp(null, lerCookies().find(({ name }) => name === COOKIE_APP)?.value);
        cookiesToSet.forEach(({ name, value, options }) =>
          escreverCookie(name, value, cookieDeSessao(options as Opcoes, naApp)),
        );
        // Ex.: aceitar um convite entra na conta aqui no browser, com a página aberta.
        if (gravaSessao(cookiesToSet)) {
          escreverCookie(COOKIE_PRESENCA, String(Date.now()), OPCOES_COOKIE_PRESENCA);
        }
      },
    },
  });
}
