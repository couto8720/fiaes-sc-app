import { NextResponse, connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/supabase/env";

interface HealthCheck {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  services: {
    database: "ok" | "error";
    auth: "ok" | "error";
  };
  version: string;
}

// Verificação de estado para monitorização (ex.: curl https://…/api/health).
// Funciona sem sessão: só usa a chave pública e dados de leitura pública, nunca dados pessoais.
// 200 = tudo bem · 503 = algum serviço com problemas · 500 = falha geral.
export async function GET() {
  // Nunca pré-renderizar no build: o estado tem de ser lido a cada pedido.
  await connection();

  const health: HealthCheck = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    services: { database: "ok", auth: "ok" },
    version: "0.2.0",
  };

  if (!supabaseConfigurado) {
    health.status = "unhealthy";
    health.services = { database: "error", auth: "error" };
    return NextResponse.json(health, { status: 500 });
  }

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [db, auth] = await Promise.all([
      // Base de dados: contar escalões (tabela de leitura pública), sem trazer linhas.
      supabase.from("escaloes").select("id", { count: "exact", head: true }),
      // Auth: o servidor de autenticação do Supabase responde?
      fetch(`${SUPABASE_URL}/auth/v1/health`, {
        headers: { apikey: SUPABASE_KEY },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }).catch(() => null),
    ]);

    if (db.error) {
      console.error("[health] base de dados:", { code: db.error.code, message: db.error.message });
      health.services.database = "error";
      health.status = "degraded";
    }
    if (!auth?.ok) {
      console.error("[health] auth:", auth?.status ?? "sem resposta");
      health.services.auth = "error";
      health.status = "degraded";
    }
  } catch (error) {
    console.error("[health] erro:", error);
    health.status = "unhealthy";
    health.services = { database: "error", auth: "error" };
  }

  const statusCode = health.status === "healthy" ? 200 : health.status === "degraded" ? 503 : 500;
  return NextResponse.json(health, { status: statusCode, headers: { "Cache-Control": "no-store" } });
}
