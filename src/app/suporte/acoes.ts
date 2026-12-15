"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/rate-limit";
import { validarSuporte } from "@/lib/validacao";
import { valoresDe, type EstadoFormulario } from "@/app/admin/acoes/tipos";

// Mensagens de suporte (/suporte). Qualquer visitante pode enviar, mas a tabela está fechada a anon e
// authenticated: só esta ação escreve, com a chave do servidor, depois de validar e de limitar os envios.

async function ipDoPedido() {
  const h = await headers();
  return h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconhecido";
}

export async function enviarMensagemSuporte(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const valores = valoresDe(fd);
  // Campo isco, escondido das pessoas: se vier preenchido, é um robô. Finge que correu bem.
  if (valores.site) return { ok: "Obrigado! A tua mensagem foi enviada." };

  const r = validarSuporte(valores);
  if (!r.ok) return { erros: r.erros, valores };

  const limite = await checkRateLimit(`suporte:${await ipDoPedido()}`, "suporte");
  if (!limite.allowed) return { erro: "Enviaste várias mensagens seguidas. Espera um pouco e tenta outra vez.", valores };

  // Se houver sessão iniciada, a mensagem fica ligada à conta (para se saber quem pediu ajuda).
  const { data: auth } = await (await createClient()).auth.getUser();

  const { error } = await createAdminClient()
    .from("mensagens_suporte")
    .insert({ ...r.dados, user_id: auth.user?.id ?? null });
  if (error) {
    console.error("[suporte] erro ao guardar mensagem:", { code: error.code, message: error.message });
    return { erro: "Não foi possível enviar a mensagem. Tenta outra vez daqui a pouco.", valores };
  }
  return { ok: "Obrigado! A tua mensagem foi enviada aos responsáveis da app." };
}
