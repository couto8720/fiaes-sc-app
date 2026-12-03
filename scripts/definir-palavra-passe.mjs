#!/usr/bin/env node
// Define a palavra-passe de uma conta de staff, sem email (ex.: conta nova sem acesso ao Gmail).
// Uso: node --env-file=.env.local scripts/definir-palavra-passe.mjs <email>
// A palavra-passe é pedida no terminal (aparece como *); não fica no histórico nem em ficheiros.
// Precisa de NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente. Nunca escrever emails ou chaves
// neste ficheiro: o repositório é público.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SECRET_KEY;
const email = process.argv[2]?.trim().toLowerCase();

if (!url || !chave) {
  console.error("Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY (usar --env-file=.env.local).");
  process.exit(1);
}
if (!email || !email.includes("@")) {
  console.error("Uso: node --env-file=.env.local scripts/definir-palavra-passe.mjs <email>");
  process.exit(1);
}

// As mesmas regras da app (src/lib/validacao.ts → REGRAS_PALAVRA_PASSE).
const REGRAS = [
  ["pelo menos 8 caracteres", (s) => s.length >= 8],
  ["uma letra minúscula", (s) => /\p{Ll}/u.test(s)],
  ["uma letra maiúscula", (s) => /\p{Lu}/u.test(s)],
  ["um número", (s) => /\d/.test(s)],
  ["um caractere especial", (s) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(s)],
];

/** Lê uma linha do terminal sem a mostrar. */
function perguntarEscondido(pergunta) {
  return new Promise((resolve) => {
    const entrada = process.stdin;
    if (!entrada.isTTY) {
      console.error("Corre este script num terminal (precisa de pedir a palavra-passe).");
      process.exit(1);
    }
    process.stdout.write(pergunta);
    entrada.setRawMode(true);
    entrada.resume();
    entrada.setEncoding("utf8");
    let texto = "";
    const aoEscrever = (tecla) => {
      for (const c of tecla) {
        if (c === "\r" || c === "\n") {
          entrada.setRawMode(false);
          entrada.pause();
          entrada.off("data", aoEscrever);
          process.stdout.write("\n");
          return resolve(texto);
        }
        if (c === "\u0003") {
          process.stdout.write("\n");
          process.exit(130);
        }
        if (c === "\u007f" || c === "\b") {
          if (texto) {
            texto = texto.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (c < " ") continue; // ignora outras teclas de controlo (setas, etc.)
        texto += c;
        process.stdout.write("*");
      }
    };
    entrada.on("data", aoEscrever);
  });
}

const supabase = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: perfil, error: erroPerfil } = await supabase
  .from("perfis")
  .select("id, nome, papel, ativo")
  .eq("email", email)
  .maybeSingle();
if (erroPerfil) {
  console.error("Erro:", erroPerfil.message);
  process.exit(1);
}
if (!perfil) {
  console.error(`Não há perfil de staff com o email ${email}.`);
  process.exit(1);
}
console.log(`Conta: ${email} (${perfil.papel}${perfil.ativo ? "" : ", desativada"})`);
if (process.argv.includes("--so-verificar")) process.exit(0);

console.log("Regras: 8 ou mais caracteres, com minúscula, maiúscula, número e símbolo (ex.: ! # .).");
let nova = "";
for (let tentativa = 1; ; tentativa++) {
  if (tentativa > 3) {
    console.error("Demasiadas tentativas. Corre o script outra vez.");
    process.exit(1);
  }
  const escrita = await perguntarEscondido("Nova palavra-passe (aparece como *): ");
  const faltam = REGRAS.filter(([, cumpre]) => !cumpre(escrita)).map(([falta]) => falta);
  if (faltam.length) {
    console.error(`Falta: ${faltam.join(", ")}. Tenta outra vez.`);
    continue;
  }
  const confirmacao = await perguntarEscondido("Repete a palavra-passe: ");
  if (escrita !== confirmacao) {
    console.error("As palavras-passe não coincidem. Tenta outra vez.");
    continue;
  }
  nova = escrita;
  break;
}

const { error } = await supabase.auth.admin.updateUserById(perfil.id, { password: nova });
if (error) {
  console.error("O Supabase recusou:", error.message);
  process.exit(1);
}
console.log("Palavra-passe definida. Já podes entrar no painel com este email.");
