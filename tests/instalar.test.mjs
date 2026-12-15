// Confirma que supabase/instalar/instalar-tudo.sql (as migrações juntas, para colar no SQL Editor
// do Supabase quando a porta 5432 está bloqueada) instala tudo do zero e regista as migrações.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const raiz = join(import.meta.dirname, "..", "supabase");

// O mínimo do Supabase que as migrações usam e o PGlite não tem (papéis, auth, pg_cron).
const SUPABASE = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, invited_at timestamptz);
  create publication supabase_realtime;
  create schema cron;
  create table cron.job (jobid bigserial primary key, jobname text unique, schedule text, command text);
  create function cron.schedule(nome text, quando text, comando text) returns bigint language sql as
    $$ insert into cron.job (jobname, schedule, command) values (nome, quando, comando) returning jobid $$;
  create function cron.unschedule(nome text) returns boolean language sql as
    $$ delete from cron.job where jobname = nome returning true $$;
`;
const instalarTudo = () =>
  readFileSync(join(raiz, "instalar", "instalar-tudo.sql"), "utf8").replace(/create extension if not exists pg_cron;/gi, "");


test("instalar-tudo.sql corre do zero e regista as migrações", async () => {
  const db = new PGlite();
  await db.exec(`${SUPABASE}
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(instalarTudo());

  const versoes = readdirSync(join(raiz, "migrations")).map((f) => f.split("_")[0]).sort();
  const { rows } = await db.query("select version from supabase_migrations.schema_migrations order by version");
  assert.deepEqual(rows.map((r) => r.version), versoes);

  const tabelas = await db.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by 1",
  );
  assert.deepEqual(tabelas.rows.map((r) => r.table_name), [
    "adeptos", "apuramentos_torneio", "audit_logs", "classificacoes", "clube_config", "confrontos_diretos",
    "criterios_torneio", "equipas_torneio", "escaloes", "expulsoes", "fases_torneio", "golos", "jogos",
    "jogos_torneio", "locais", "mensagens_suporte", "perfis", "perfis_escaloes", "rate_limits", "regras_qualificacao_torneio",
    "torneios", "webhook_logs", "webhooks",
  ]);

  // Nenhuma tabela pública pode ficar sem RLS (já aconteceu com perfis numa instalação do zero).
  const semRls = await db.query(
    `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
  );
  assert.deepEqual(semRls.rows, []);
  const { rows: cfg } = await db.query("select nome_curto, cor_primaria from public.clube_config");
  assert.deepEqual(cfg, [{ nome_curto: "Fiães SC", cor_primaria: "#0B6B35" }]);

  // Uma instalação nova não traz perfis (nem o super-admin com id fixo que uma migração antiga criava),
  // e perfis fica ligado a auth.users: apagar a conta apaga o perfil.
  const { rows: perfis } = await db.query("select count(*)::int as n from public.perfis");
  assert.deepEqual(perfis, [{ n: 0 }]);
  const { rows: fk } = await db.query(
    `select pg_get_constraintdef(oid) as def from pg_constraint
      where conrelid = 'public.perfis'::regclass and conname = 'perfis_id_fkey'`,
  );
  assert.deepEqual(fk, [{ def: "FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE" }]);
});

test("convite: o perfil é criado mesmo sem permissão para chamar a função do trigger", async () => {
  // No Supabase quem insere em auth.users é o papel supabase_auth_admin (não o dono das funções).
  const db = new PGlite();
  await db.exec(`${SUPABASE}
    create role supabase_auth_admin nologin;
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    grant usage on schema auth to supabase_auth_admin; grant insert on auth.users to supabase_auth_admin;
  `);
  await db.exec(instalarTudo());
  await db.exec("set role supabase_auth_admin");
  await db.query(
    "insert into auth.users (id, email, raw_user_meta_data, invited_at) values ('44444444-4444-4444-8444-444444444444', 'novo@clube.pt', '{\"nome\":\"Novo\"}', now())",
  );
  await db.exec("reset role");
  const { rows } = await db.query("select nome, email, papel from public.perfis where email = 'novo@clube.pt'");
  assert.deepEqual(rows, [{ nome: "Novo", email: "novo@clube.pt", papel: "treinador" }]);
});
