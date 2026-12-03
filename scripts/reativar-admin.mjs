#!/usr/bin/env node
// Reativa o perfil de staff de uma conta (ex.: o super-admin ficou sem acesso).
// Uso: node --env-file=.env.local scripts/reativar-admin.mjs <email>
// Precisa de NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente. Nunca escrever emails ou chaves neste ficheiro:
// o repositório é público.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
const email = process.argv[2]?.trim().toLowerCase();

if (!url || !chave) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY (usar --env-file=.env.local).");
  process.exit(1);
}
if (!email || !email.includes("@")) {
  console.error("Uso: node --env-file=.env.local scripts/reativar-admin.mjs <email>");
  process.exit(1);
}

const supabase = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const { data, error } = await supabase
  .from("perfis")
  .update({ ativo: true })
  .eq("email", email) // o Supabase Auth guarda os emails em minúsculas
  .select("id, nome, papel, ativo");

if (error) {
  console.error("Erro:", error.message);
  process.exit(1);
}
if (!data?.length) {
  console.error(`Não há perfil de staff com o email ${email}.`);
  process.exit(1);
}
console.log("Perfil reativado:", data[0]);
