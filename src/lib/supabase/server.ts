import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import { cookieDeSessao } from "./cookies-sessao";
import { COOKIE_APP, COOKIE_PRESENCA, OPCOES_COOKIE_PRESENCA, gravaSessao, pedidoDaApp } from "../presenca";

// Cliente para Server Components, Server Actions e Route Handlers.
export async function createClient() {
  const cookieStore = await cookies();
  // App instalada: os cookies de login mantêm a validade (fechar a app não termina a sessão).
  const naApp = pedidoDaApp(null, cookieStore.get(COOKIE_APP)?.value);

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    // Dados por utilizador: nunca servir respostas guardadas em cache (Next/Netlify).
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, cookieDeSessao(options, naApp)),
          );
          // Entrou agora (ou a sessão foi renovada numa ação da página aberta): o site está aberto.
          if (gravaSessao(cookiesToSet)) {
            cookieStore.set(COOKIE_PRESENCA, String(Date.now()), OPCOES_COOKIE_PRESENCA);
          }
        } catch {
          // Chamado a partir de um Server Component: não pode escrever cookies.
          // Não faz mal, porque o proxy.ts já renova a sessão em cada pedido.
        }
      },
    },
  });
}
