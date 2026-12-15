"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { exigirSuperAdmin } from "@/lib/sessao";

// Mensagens de suporte: só o super-admin as lê, marca e apaga (também garantido pelo RLS).

export async function marcarMensagemSuporte(fd: FormData) {
  await exigirSuperAdmin();
  const supabase = await createClient();
  await supabase
    .from("mensagens_suporte")
    .update({ resolvida: fd.get("resolvida") === "sim" })
    .eq("id", String(fd.get("id")));
  refresh();
}

export async function apagarMensagemSuporte(fd: FormData) {
  await exigirSuperAdmin();
  const supabase = await createClient();
  await supabase.from("mensagens_suporte").delete().eq("id", String(fd.get("id")));
  refresh();
}
