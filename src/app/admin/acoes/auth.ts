"use server";

import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { origemDoSite } from "@/lib/sessao";
import { destinoSeguro, mensagemErroPalavraPasse, validarPalavraPasse } from "@/lib/validacao";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { logAuditEvent } from "@/lib/audit-log";
import type { EstadoFormulario } from "./tipos";

export async function entrar(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { erro: "Preenche o email e a palavra-passe.", valores: { email } };

  // Verificar rate limit (5 tentativas por 15 minutos)
  const rateLimit = await checkRateLimit(`login:${email}`);
  if (!rateLimit.allowed) {
    const minutos = Math.ceil((rateLimit.resetAt.getTime() - new Date().getTime()) / 60000);
    return {
      erro: `Demasiadas tentativas de login. Tenta novamente em ${minutos} minuto${minutos !== 1 ? "s" : ""}.`,
      valores: { email },
    };
  }

  const supabase = await createClient();
  const { data: authData, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Registar tentativa falhada de login
    await logAuditEvent({
      action: "login",
      resource_type: "authentication",
      status: "failure",
      error_message: error.message,
      details: { email },
    });

    return {
      erro: error.code === "email_not_confirmed" ? "Confirma primeiro o teu email." : "Email ou palavra-passe errados.",
      valores: { email },
    };
  }

  // Login bem-sucedido, resetar rate limit
  await resetRateLimit(`login:${email}`);

  // Registar login bem-sucedido
  await logAuditEvent({
    user_id: authData.user?.id,
    action: "login",
    resource_type: "authentication",
    status: "success",
    details: { email },
  });

  redirect(destinoSeguro(String(fd.get("seguinte") ?? "")));
}

// O 2FA ainda não está implementado: não há tabela de segredos nem de códigos de backup, e as funções
// de verificação nunca foram escritas. Estas ações respondem isso mesmo em vez de rebentarem.
const SEM_2FA = "A autenticação de dois fatores ainda não está disponível. Entra só com email e palavra-passe.";

export async function verificarDoisFatores(): Promise<EstadoFormulario> {
  return { erro: SEM_2FA };
}

export async function sair() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  await logAuditEvent({
    user_id: userData.user?.id,
    action: "logout",
    resource_type: "authentication",
    status: "success",
  });

  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function pedirRecuperacao(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const email = String(fd.get("email") ?? "").trim();
  if (!email) return { erro: "Indica o teu email." };
  const supabase = await createClient();
  // A resposta é sempre a mesma, exista ou não a conta (não revela que emails estão registados).
  // O link do email volta a /auth/confirm com ?code=… (fluxo PKCE: o verificador fica num cookie
  // deste browser), que inicia a sessão e segue para a página de definir a palavra-passe.
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origemDoSite()}/auth/confirm?next=${destinoRecuperacao(fd)}`,
  });
  if (error) {
    // Antes o erro era ignorado e a pessoa via "vais receber um link" sem nada ser enviado.
    // Estes erros não dependem de a conta existir, por isso mostrá-los não revela emails registados.
    console.error("Recuperação da palavra-passe: o Supabase não enviou o email.", error.code, error.message);
    if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit" || error.status === 429) {
      return { erro: "Foram pedidos demasiados emails seguidos. Espera um pouco (até 1 hora) e tenta outra vez.", valores: { email } };
    }
    if (error.code === "email_address_invalid" || error.code === "validation_failed") {
      return { erro: "Esse email não é válido.", valores: { email } };
    }
    return { erro: "Não foi possível enviar o email agora. Tenta mais tarde ou fala com a direção do clube.", valores: { email } };
  }
  return { ok: "Se existir uma conta com esse email, vais receber um link para definir uma nova palavra-passe." };
}

// Staff volta a definir a palavra-passe no painel; adeptos na área da conta.
const destinoRecuperacao = (fd: FormData) =>
  fd.get("area") === "conta" ? "/conta/palavra-passe" : "/admin/definir-palavra-passe";

export async function definirPalavraPasse(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const erro = validarPalavraPasse(String(fd.get("password") ?? ""), String(fd.get("confirmacao") ?? ""));
  if (erro) return { erro };
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  const { error } = await supabase.auth.updateUser({ password: String(fd.get("password")) });
  if (error) {
    const motivos = "reasons" in error && Array.isArray(error.reasons) ? (error.reasons as string[]) : [];

    // Registar falha ao alterar password
    await logAuditEvent({
      user_id: userData.user?.id,
      action: "password_change",
      resource_type: "authentication",
      status: "failure",
      error_message: error.message,
    });

    return { erro: mensagemErroPalavraPasse(error.code, motivos) };
  }

  // Registar mudança de password bem-sucedida
  await logAuditEvent({
    user_id: userData.user?.id,
    action: "password_change",
    resource_type: "authentication",
    status: "success",
  });

  // Staff (tem perfil) vai para o painel; adeptos para a sua conta.
  const { data: auth } = await supabase.auth.getUser();
  const { data: perfil } = auth.user
    ? await supabase.from("perfis").select("id").eq("id", auth.user.id).maybeSingle()
    : { data: null };
  redirect(perfil ? "/admin" : "/conta");
}

export async function recuperar2FA(): Promise<EstadoFormulario> {
  return { erro: SEM_2FA };
}
