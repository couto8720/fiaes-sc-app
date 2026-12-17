import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "./env";
import { cookieDeSessao } from "./cookies-sessao";
import {
  COOKIE_APP,
  COOKIE_PRESENCA,
  OPCOES_COOKIE_APP,
  OPCOES_COOKIE_PRESENCA,
  PARAMETRO_APP,
  VALOR_APP,
  pedidoDaApp,
  presencaRecente,
} from "../presenca";
import { APP_PRIVADA, caminhoLivre } from "../acesso";

// Com a app privada, o papel é lido com a chave secreta (como em lib/sessao.ts), pelo id já validado em getClaims().
const CHAVE_SECRETA = process.env.SUPABASE_SECRET_KEY ?? "";

async function eSuperAdmin(userId: string) {
  if (!CHAVE_SECRETA) return false;
  const admin = createClient(SUPABASE_URL, CHAVE_SECRETA, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await admin.from("perfis").select("papel, ativo").eq("id", userId).maybeSingle();
  return Boolean(data?.ativo && data.papel === "super_admin");
}

// Renova a sessão (cookies) em cada pedido e faz a verificação otimista de /admin.
// A segurança real está no RLS da base de dados; isto só evita mostrar o painel a quem não tem sessão.
export async function atualizarSessao(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!supabaseConfigurado) return response;

  // App instalada no telemóvel: a sessão mantém-se ao fechar a app (ver lib/presenca.ts).
  const abriuApp = request.nextUrl.searchParams.get(PARAMETRO_APP) === VALOR_APP;
  const naApp = pedidoDaApp(request.nextUrl.searchParams.get(PARAMETRO_APP), request.cookies.get(COOKIE_APP)?.value);

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, cookieDeSessao(options, naApp)),
        );
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Não pôr código entre a criação do cliente e getClaims(): é o que renova o token.
  const { data } = await supabase.auth.getClaims();
  let autenticado = Boolean(data?.claims);

  // Sessão sem presença recente: o site foi fechado (separador ou browser) e a pessoa voltou.
  // Termina a sessão; os cookies apagados seguem no pedido e na resposta (setAll acima).
  // Na app instalada não: fechar a app não obriga a entrar outra vez.
  if (autenticado && !naApp && !presencaRecente(request.cookies.get(COOKIE_PRESENCA)?.value)) {
    // Revoga a sessão no Supabase; se falhar (ex.: sem rede), os cookies são apagados na mesma abaixo.
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    autenticado = false;
    const cookiesLogin = request.cookies.getAll().filter(({ name }) => /^sb-.*-auth-token/.test(name));
    cookiesLogin.forEach(({ name }) => request.cookies.delete(name));
    request.cookies.delete(COOKIE_PRESENCA);
    // Resposta nova para que as páginas leiam o pedido já sem sessão; os cookies apagados vão nela.
    const cabecalhos = response.headers;
    response = NextResponse.next({ request });
    cabecalhos.forEach((v, k) => {
      if (k.toLowerCase() !== "set-cookie" && !k.toLowerCase().startsWith("x-middleware")) response.headers.set(k, v);
    });
    [...cookiesLogin.map(({ name }) => name), COOKIE_PRESENCA].forEach((name) =>
      response.cookies.set(name, "", { ...OPCOES_COOKIE_PRESENCA, maxAge: 0 }),
    );
  } else if (autenticado) {
    // Qualquer pedido com sessão vem de um separador aberto: renova a presença.
    response.cookies.set(COOKIE_PRESENCA, String(Date.now()), OPCOES_COOKIE_PRESENCA);
  }
  // Abriu a app (start_url): grava a marca, para os pedidos seguintes também contarem como app.
  if (abriuApp) response.cookies.set(COOKIE_APP, "1", OPCOES_COOKIE_APP);

  const { pathname } = request.nextUrl;

  // App privada: tudo, exceto as páginas de entrada, exige sessão de super-admin.
  if (APP_PRIVADA && !caminhoLivre(pathname)) {
    const superAdmin = data?.claims?.sub ? await eSuperAdmin(data.claims.sub) : false;
    if (!superAdmin) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ erro: "A aplicação está privada." }, { status: 401 });
      }
      const url = request.nextUrl.clone();
      url.search = "";
      if (autenticado) {
        url.pathname = "/admin/sem-acesso";
      } else {
        url.pathname = "/admin/login";
        if (pathname.startsWith("/admin")) url.searchParams.set("seguinte", pathname);
      }
      return NextResponse.redirect(url);
    }
  }

  const rotaAdmin = pathname.startsWith("/admin");
  const rotaPublica = pathname === "/admin/login" || pathname === "/admin/recuperar"; // /auth/* fica fora de /admin

  if (rotaAdmin && !rotaPublica && !autenticado) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.searchParams.set("seguinte", pathname);
    return NextResponse.redirect(url);
  }

  return response;
}
