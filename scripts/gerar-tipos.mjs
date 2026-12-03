// Gera src/lib/supabase/database.types.ts a partir da base de dados remota (projeto ligado na CLI),
// mais os nomes curtos que a app usa (Jogo, Escalao, Perfil, ...).
// Correr depois de aplicar migrações: npm run db:tipos
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const destino = join(import.meta.dirname, "..", "src", "lib", "supabase", "database.types.ts");

const gerados = execSync("npx supabase gen types typescript --linked --schema public", {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
}).replace(/\r\n/g, "\n");

if (!gerados.includes("export type Database")) {
  console.error("A CLI do Supabase não devolveu os tipos. O projeto está ligado (supabase link)?");
  process.exit(1);
}

const cabecalho = `// Gerado por \`npm run db:tipos\` (scripts/gerar-tipos.mjs). Não editar à mão.
`;

const nomesCurtos = `
// ----- Nomes curtos usados na app -----
type Linha<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

export type EstadoJogo = Database["public"]["Enums"]["estado_jogo"];
export type PapelAdmin = Database["public"]["Enums"]["papel_admin"];

export type Jogo = Linha<"jogos">;
export type Escalao = Linha<"escaloes">;
export type Local = Linha<"locais">;
export type Classificacao = Linha<"classificacoes">;
export type ClubeConfig = Linha<"clube_config">;
export type Perfil = Linha<"perfis">;
export type GoloLinha = Linha<"golos">;
export type ExpulsaoLinha = Linha<"expulsoes">;
export type Adepto = Linha<"adeptos">;
export type Torneio = Linha<"torneios">;
export type EquipaTorneio = Linha<"equipas_torneio">;
export type JogoTorneio = Linha<"jogos_torneio">;
export type FaseTorneio = Linha<"fases_torneio">;
export type RegraQualificacao = Linha<"regras_qualificacao_torneio">;
export type ApuramentoTorneio = Linha<"apuramentos_torneio">;
`;

writeFileSync(destino, cabecalho + gerados.trimEnd() + "\n" + nomesCurtos);
console.log(`Tipos escritos em ${destino}`);
