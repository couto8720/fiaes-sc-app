// Gera supabase/instalar/instalar-tudo.sql: todas as migrações juntas, por ordem, mais o registo
// em supabase_migrations (para colar no SQL Editor do Supabase quando a CLI não consegue ligar).
// Correr depois de criar ou alterar uma migração: npm run db:instalar
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const raiz = join(import.meta.dirname, "..", "supabase");
const pasta = join(raiz, "migrations");
const ficheiros = readdirSync(pasta).filter((f) => f.endsWith(".sql")).sort();

const partes = [
  "-- Instalação completa da base de dados do Fiães SC (gerado a partir de supabase/migrations).",
  "-- Não editar à mão: correr `npm run db:instalar` para voltar a gerar.",
  "",
];

for (const f of ficheiros) {
  const sql = readFileSync(join(pasta, f), "utf8").replace(/\r\n/g, "\n").trimEnd();
  partes.push(`-- ===== ${f} =====`, sql, "");
}

partes.push(
  "-- ===== Registo das migrações (para a CLI do Supabase saber o que já está aplicado) =====",
  "create schema if not exists supabase_migrations;",
  "create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);",
);
for (const f of ficheiros) {
  const [versao, ...resto] = f.replace(/\.sql$/, "").split("_");
  const nome = resto.join("_").replace(/'/g, "''");
  partes.push(
    `insert into supabase_migrations.schema_migrations (version, name, statements) values ('${versao}', '${nome}', '{}') on conflict (version) do nothing;`,
  );
}
partes.push("notify pgrst, 'reload schema';", "");

writeFileSync(join(raiz, "instalar", "instalar-tudo.sql"), partes.join("\r\n"));
console.log(`instalar-tudo.sql gerado com ${ficheiros.length} migrações.`);
