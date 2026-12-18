-- Instalação completa da base de dados do Fiães SC (gerado a partir de supabase/migrations).
-- Não editar à mão: correr `npm run db:instalar` para voltar a gerar.

-- ===== 20261028000001_esquema.sql =====
-- =========================================================
-- Esquema base: escalões, locais, jogos, classificações, perfis
-- =========================================================

create type public.estado_jogo as enum (
  'agendado', 'primeira_parte', 'intervalo', 'segunda_parte', 'final', 'adiado', 'cancelado'
);

create type public.papel_admin as enum ('super_admin', 'treinador');

-- Configuração do clube (uma única linha)
create table public.clube_config (
  id              boolean primary key default true check (id),
  nome            text not null,
  nome_curto      text not null,
  logo_url        text,
  cor_primaria    text not null default '#0B3D91' check (cor_primaria ~ '^#[0-9A-Fa-f]{6}$'),
  cor_secundaria  text not null default '#FFFFFF' check (cor_secundaria ~ '^#[0-9A-Fa-f]{6}$'),
  cor_destaque    text not null default '#F2C200' check (cor_destaque ~ '^#[0-9A-Fa-f]{6}$'),
  hashtag         text default '#VamosClube'
);

create table public.escaloes (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  ordem       smallint not null default 0,
  epoca       text not null,
  competicao  text,
  ativo       boolean not null default true
);

create table public.locais (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null,
  morada    text,
  maps_url  text
);

create table public.jogos (
  id                   uuid primary key default gen_random_uuid(),
  escalao_id           uuid not null references public.escaloes(id) on delete cascade,
  competicao           text,
  jornada              smallint check (jornada > 0),
  data_hora            timestamptz not null,
  local_id             uuid references public.locais(id) on delete set null,
  em_casa              boolean not null,
  adversario           text not null,
  adversario_logo_url  text,
  golos_clube          smallint check (golos_clube >= 0),
  golos_adversario     smallint check (golos_adversario >= 0),
  estado               public.estado_jogo not null default 'agendado',
  estado_desde         timestamptz not null default now(),
  notas                text,
  atualizado_por       uuid references auth.users(id) on delete set null,
  atualizado_em        timestamptz not null default now()
);
create index jogos_data_hora_idx on public.jogos (data_hora);
create index jogos_escalao_data_idx on public.jogos (escalao_id, data_hora);

create table public.classificacoes (
  id              uuid primary key default gen_random_uuid(),
  escalao_id      uuid not null references public.escaloes(id) on delete cascade,
  posicao         smallint not null check (posicao > 0),
  equipa          text not null,
  e_o_clube       boolean not null default false,
  jogos           smallint not null default 0 check (jogos >= 0),
  vitorias        smallint not null default 0 check (vitorias >= 0),
  empates         smallint not null default 0 check (empates >= 0),
  derrotas        smallint not null default 0 check (derrotas >= 0),
  golos_marcados  smallint not null default 0 check (golos_marcados >= 0),
  golos_sofridos  smallint not null default 0 check (golos_sofridos >= 0),
  pontos          smallint not null default 0,
  atualizado_em   timestamptz not null default now(),
  unique (escalao_id, equipa)
);

create table public.perfis (
  id     uuid primary key references auth.users(id) on delete cascade,
  nome   text not null,
  papel  public.papel_admin not null default 'treinador',
  ativo  boolean not null default true
);

create table public.perfis_escaloes (
  perfil_id   uuid not null references public.perfis(id) on delete cascade,
  escalao_id  uuid not null references public.escaloes(id) on delete cascade,
  primary key (perfil_id, escalao_id)
);
create index perfis_escaloes_escalao_idx on public.perfis_escaloes (escalao_id);

-- =========================================================
-- Triggers
-- =========================================================

-- Jogos: carimbo de tempo, autor e 0-0 automático ao começar.
create function public.jogos_antes_de_gravar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();

  if tg_op = 'INSERT' or new.estado is distinct from old.estado then
    new.estado_desde := now();
  end if;

  if new.estado in ('primeira_parte', 'intervalo', 'segunda_parte', 'final') then
    new.golos_clube := coalesce(new.golos_clube, 0);
    new.golos_adversario := coalesce(new.golos_adversario, 0);
  end if;

  return new;
end;
$$;

create trigger jogos_antes_de_gravar
  before insert or update on public.jogos
  for each row execute function public.jogos_antes_de_gravar();

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger classificacoes_atualizado_em
  before update on public.classificacoes
  for each row execute function public.tocar_atualizado_em();

-- Cada utilizador novo (convidado pelo super-admin) recebe um perfil de treinador sem escalões.
create function public.criar_perfil_novo_utilizador() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', new.email, 'Sem nome'));
  return new;
end;
$$;

create trigger criar_perfil_novo_utilizador
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_utilizador();

-- ===== 20261028000002_rls.sql =====
-- =========================================================
-- Regras de acesso (RLS)
--   Público (anon): só leitura de config, escalões, locais, jogos e classificações.
--   Treinador: edita jogos e classificações dos escalões que lhe foram atribuídos.
--   Super-admin: gere tudo.
-- =========================================================

-- Funções auxiliares. "security definer" para lerem perfis sem entrar em recursão com o RLS.
create function public.is_admin_ativo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and ativo);
$$;

create function public.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and ativo and papel = 'super_admin'
  );
$$;

create function public.pode_editar_escalao(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_super_admin() or exists (
    select 1
    from public.perfis p
    join public.perfis_escaloes pe on pe.perfil_id = p.id
    where p.id = auth.uid() and p.ativo and pe.escalao_id = e
  );
$$;

alter table public.clube_config    enable row level security;
alter table public.escaloes        enable row level security;
alter table public.locais          enable row level security;
alter table public.jogos           enable row level security;
alter table public.classificacoes  enable row level security;
alter table public.perfis          enable row level security;
alter table public.perfis_escaloes enable row level security;

-- Leitura pública
create policy "leitura publica" on public.clube_config   for select using (true);
create policy "leitura publica" on public.escaloes       for select using (true);
create policy "leitura publica" on public.locais         for select using (true);
create policy "leitura publica" on public.jogos          for select using (true);
create policy "leitura publica" on public.classificacoes for select using (true);

-- Jogos e classificações: só quem tem o escalão.
-- O WITH CHECK impede também mover um jogo para um escalão que não é seu.
create policy "criar jogos" on public.jogos for insert to authenticated
  with check (public.pode_editar_escalao(escalao_id));
create policy "editar jogos" on public.jogos for update to authenticated
  using (public.pode_editar_escalao(escalao_id))
  with check (public.pode_editar_escalao(escalao_id));
create policy "apagar jogos" on public.jogos for delete to authenticated
  using (public.pode_editar_escalao(escalao_id));

create policy "criar classificacao" on public.classificacoes for insert to authenticated
  with check (public.pode_editar_escalao(escalao_id));
create policy "editar classificacao" on public.classificacoes for update to authenticated
  using (public.pode_editar_escalao(escalao_id))
  with check (public.pode_editar_escalao(escalao_id));
create policy "apagar classificacao" on public.classificacoes for delete to authenticated
  using (public.pode_editar_escalao(escalao_id));

-- Estrutura do clube: só super-admin
create policy "gerir config" on public.clube_config for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy "gerir escaloes" on public.escaloes for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Locais: qualquer admin ativo cria e edita (um treinador pode precisar de um campo novo);
-- só o super-admin apaga.
create policy "criar locais" on public.locais for insert to authenticated
  with check (public.is_admin_ativo());
create policy "editar locais" on public.locais for update to authenticated
  using (public.is_admin_ativo()) with check (public.is_admin_ativo());
create policy "apagar locais" on public.locais for delete to authenticated
  using (public.is_super_admin());

-- Perfis: cada um vê o seu; o super-admin vê e gere todos.
create policy "ver perfil" on public.perfis for select to authenticated
  using (id = auth.uid() or public.is_super_admin());
create policy "gerir perfis" on public.perfis for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

create policy "ver atribuicoes" on public.perfis_escaloes for select to authenticated
  using (perfil_id = auth.uid() or public.is_super_admin());
create policy "gerir atribuicoes" on public.perfis_escaloes for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ===== 20261028000003_realtime.sql =====
-- Tempo real: o público recebe as alterações de marcador e estado dos jogos.
alter publication supabase_realtime add table public.jogos;

-- ===== 20261028000004_permissoes.sql =====
-- Permissões explícitas por tabela (camada antes do RLS).
-- Não depende das permissões por omissão do projeto e garante que o público nunca tem permissão de escrita.

revoke all on public.clube_config, public.escaloes, public.locais, public.jogos,
              public.classificacoes, public.perfis, public.perfis_escaloes
  from anon, authenticated;

-- Público: só leitura das tabelas públicas.
grant select on public.clube_config, public.escaloes, public.locais, public.jogos, public.classificacoes
  to anon;

-- Staff autenticado: leitura e escrita; o RLS decide o quê.
grant select, insert, update, delete
  on public.clube_config, public.escaloes, public.locais, public.jogos,
     public.classificacoes, public.perfis, public.perfis_escaloes
  to authenticated;

-- ===== 20261028000005_perfis_email.sql =====
-- Email no perfil, para o super-admin ver quem é quem na lista de utilizadores
-- (auth.users não é acessível pela API pública).
alter table public.perfis add column email text;

update public.perfis p set email = u.email from auth.users u where u.id = p.id;

create or replace function public.criar_perfil_novo_utilizador() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', new.email, 'Sem nome'), new.email);
  return new;
end;
$$;

-- ===== 20261028000006_substituir_classificacao.sql =====
-- Substitui a classificação inteira de um escalão numa só transação (tudo ou nada).
-- "security invoker": corre com as permissões de quem chama, por isso o RLS continua a aplicar-se.
create function public.substituir_classificacao(p_escalao uuid, p_linhas jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.pode_editar_escalao(p_escalao) then
    raise exception 'Sem permissão para este escalão' using errcode = '42501';
  end if;
  if jsonb_typeof(p_linhas) <> 'array' or jsonb_array_length(p_linhas) > 40 then
    raise exception 'Lista de linhas inválida' using errcode = '22023';
  end if;

  delete from public.classificacoes where escalao_id = p_escalao;

  insert into public.classificacoes
    (escalao_id, posicao, equipa, e_o_clube, jogos, vitorias, empates, derrotas, golos_marcados, golos_sofridos, pontos)
  select
    p_escalao,
    (l ->> 'posicao')::smallint,
    btrim(l ->> 'equipa'),
    coalesce((l ->> 'e_o_clube')::boolean, false),
    (l ->> 'jogos')::smallint,
    (l ->> 'vitorias')::smallint,
    (l ->> 'empates')::smallint,
    (l ->> 'derrotas')::smallint,
    (l ->> 'golos_marcados')::smallint,
    (l ->> 'golos_sofridos')::smallint,
    (l ->> 'pontos')::smallint
  from jsonb_array_elements(p_linhas) as l;
end;
$$;

revoke execute on function public.substituir_classificacao(uuid, jsonb) from public, anon;
grant execute on function public.substituir_classificacao(uuid, jsonb) to authenticated;

-- ===== 20261029000007_fiaes_e_golos.sql =====
-- =========================================================
-- Fiães Sport Clube: identidade por omissão + marcadores dos golos
-- =========================================================

-- Cores oficiais (verde e amarelo) como valores por omissão e linha de configuração do clube.
alter table public.clube_config alter column cor_primaria set default '#0B6B35';
alter table public.clube_config alter column cor_destaque set default '#FFD100';

insert into public.clube_config (nome, nome_curto, cor_primaria, cor_secundaria, cor_destaque, hashtag)
values ('Fiães Sport Clube', 'Fiães SC', '#0B6B35', '#FFFFFF', '#FFD100', '#FiaesSC')
on conflict (id) do nothing;

-- ---------------------------------------------------------
-- Nome curto dos marcadores: "João Pedro Silva" → "João S."
-- Muitos atletas são menores: o nome completo nunca chega a ser guardado.
-- ---------------------------------------------------------
create function public.abreviar_nome(nome text) returns text
language sql immutable set search_path = '' as $$
  with partes as (
    select regexp_split_to_array(btrim(regexp_replace(coalesce(nome, ''), '\s+', ' ', 'g')), ' ') as p
  )
  select case
    when cardinality(p) = 0 or p[1] = '' then ''
    when cardinality(p) = 1 then p[1]
    -- Já está abreviado ("João S.") ou é um "nome" especial como "Autogolo": fica igual.
    when cardinality(p) = 2 and p[2] ~ '^[[:alpha:]]\.$' then p[1] || ' ' || upper(p[2])
    else p[1] || ' ' || upper(left(p[cardinality(p)], 1)) || '.'
  end
  from partes;
$$;

create table public.golos (
  id         uuid primary key default gen_random_uuid(),
  jogo_id    uuid not null references public.jogos(id) on delete cascade,
  marcador   text not null check (char_length(marcador) between 1 and 40),
  minuto     smallint check (minuto between 1 and 130),
  penalti    boolean not null default false,
  criado_em  timestamptz not null default now()
);
create index golos_jogo_idx on public.golos (jogo_id);

create function public.golos_antes_de_gravar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.marcador := public.abreviar_nome(new.marcador);
  if new.marcador = '' then
    raise exception 'Indica o nome do marcador' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger golos_antes_de_gravar
  before insert or update on public.golos
  for each row execute function public.golos_antes_de_gravar();

-- Quem pode editar um jogo (pelo escalão do jogo).
create function public.pode_editar_jogo(j uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.jogos where id = j and public.pode_editar_escalao(escalao_id));
$$;

alter table public.golos enable row level security;
create policy "leitura publica" on public.golos for select using (true);
create policy "criar golos" on public.golos for insert to authenticated with check (public.pode_editar_jogo(jogo_id));
create policy "editar golos" on public.golos for update to authenticated
  using (public.pode_editar_jogo(jogo_id)) with check (public.pode_editar_jogo(jogo_id));
create policy "apagar golos" on public.golos for delete to authenticated using (public.pode_editar_jogo(jogo_id));

revoke all on public.golos from anon, authenticated;
grant select on public.golos to anon;
grant select, insert, update, delete on public.golos to authenticated;

-- O público vê os marcadores a aparecer em tempo real.
alter publication supabase_realtime add table public.golos;

-- ===== 20261102000008_expulsoes.sql =====
-- =========================================================
-- Expulsões (cartões vermelhos) durante o jogo
-- =========================================================
-- Do lado do Fiães SC pode indicar-se o atleta (guardado sempre na forma curta, "João S.",
-- porque muitos atletas são menores). Do adversário regista-se só que houve expulsão.

create table public.expulsoes (
  id         uuid primary key default gen_random_uuid(),
  jogo_id    uuid not null references public.jogos(id) on delete cascade,
  lado       text not null check (lado in ('clube', 'adversario')),
  atleta     text check (atleta is null or char_length(atleta) between 1 and 40),
  minuto     smallint check (minuto between 1 and 130),
  criado_em  timestamptz not null default now()
);
create index expulsoes_jogo_idx on public.expulsoes (jogo_id);

create function public.expulsoes_antes_de_gravar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atleta := nullif(public.abreviar_nome(new.atleta), '');
  return new;
end;
$$;

create trigger expulsoes_antes_de_gravar
  before insert or update on public.expulsoes
  for each row execute function public.expulsoes_antes_de_gravar();

alter table public.expulsoes enable row level security;
create policy "leitura publica" on public.expulsoes for select using (true);
create policy "criar expulsoes" on public.expulsoes for insert to authenticated with check (public.pode_editar_jogo(jogo_id));
create policy "editar expulsoes" on public.expulsoes for update to authenticated
  using (public.pode_editar_jogo(jogo_id)) with check (public.pode_editar_jogo(jogo_id));
create policy "apagar expulsoes" on public.expulsoes for delete to authenticated using (public.pode_editar_jogo(jogo_id));

revoke all on public.expulsoes from anon, authenticated;
grant select on public.expulsoes to anon;
grant select, insert, update, delete on public.expulsoes to authenticated;

-- O público vê as expulsões a aparecer em tempo real.
alter publication supabase_realtime add table public.expulsoes;

-- ===== 20261102000009_restringir_funcoes.sql =====
-- =========================================================
-- Segurança (Security Advisor do Supabase): quem pode chamar as funções internas
-- =========================================================
-- As funções que verificam permissões são usadas pelas regras de acesso (RLS) do staff.
-- Quem não tem sessão não precisa delas: as regras públicas são só "leitura para todos".
revoke execute on function public.is_admin_ativo() from public, anon;
revoke execute on function public.is_super_admin() from public, anon;
revoke execute on function public.pode_editar_escalao(uuid) from public, anon;
revoke execute on function public.pode_editar_jogo(uuid) from public, anon;
grant execute on function public.is_admin_ativo() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.pode_editar_escalao(uuid) to authenticated;
grant execute on function public.pode_editar_jogo(uuid) to authenticated;

-- Função do trigger que cria o perfil quando alguém é convidado: corre sozinha, ninguém a chama.
revoke execute on function public.criar_perfil_novo_utilizador() from public, anon, authenticated;

-- ===== 20261102000010_adeptos.sql =====
-- =========================================================
-- Contas de adeptos/sócios (separadas do staff)
-- =========================================================
-- Qualquer pessoa pode criar conta de adepto (registo com email e palavra-passe).
-- Um adepto NÃO é staff: não tem perfil em public.perfis e não altera nada na app.
-- Só quem é CONVIDADO pelo clube (auth.users.invited_at preenchido) recebe perfil de staff.

create table public.adeptos (
  id            uuid primary key references auth.users(id) on delete cascade,
  nome          text not null check (char_length(nome) between 1 and 80),
  numero_socio  text check (numero_socio is null or char_length(numero_socio) between 1 and 20),
  -- Escalões que segue ("Os meus escalões"), pelo endereço (slug) de cada escalão.
  escaloes      text[] not null default '{}' check (cardinality(escaloes) <= 30),
  criado_em     timestamptz not null default now()
);

alter table public.adeptos enable row level security;
-- Cada adepto vê e altera só a sua conta; o super-admin vê todas (para ajudar sócios).
create policy "ver a sua conta" on public.adeptos for select to authenticated
  using (id = auth.uid() or public.is_super_admin());
create policy "alterar a sua conta" on public.adeptos for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

revoke all on public.adeptos from anon, authenticated;
grant select, update (nome, numero_socio, escaloes) on public.adeptos to authenticated;

-- ---------------------------------------------------------
-- Novo utilizador: staff (convidado) ou adepto (registo)
-- ---------------------------------------------------------
create or replace function public.criar_perfil_novo_utilizador() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  nome_ text := left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), split_part(new.email, '@', 1), 'Sem nome'), 80);
begin
  if new.invited_at is not null then
    insert into public.perfis (id, nome, email)
    values (new.id, coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), new.email, 'Sem nome'), new.email)
    on conflict (id) do nothing;
  else
    insert into public.adeptos (id, nome) values (new.id, nome_) on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

-- O Supabase pode marcar o convite (invited_at) logo a seguir a criar o utilizador:
-- nesse momento passa de adepto a staff.
create function public.promover_convidado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome, email)
  values (new.id, coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), new.email, 'Sem nome'), new.email)
  on conflict (id) do nothing;
  delete from public.adeptos where id = new.id;
  return new;
end;
$$;

create trigger promover_convidado
  after update of invited_at on auth.users
  for each row when (old.invited_at is null and new.invited_at is not null)
  execute function public.promover_convidado();

revoke execute on function public.criar_perfil_novo_utilizador() from public, anon, authenticated;
revoke execute on function public.promover_convidado() from public, anon, authenticated;

-- ===== 20261110000011_apagar_conta_adepto.sql =====
-- =========================================================
-- RGPD: o adepto pode apagar a sua própria conta
-- =========================================================
-- Apaga o utilizador em auth.users (o login); a linha em public.adeptos vai em cascata.
-- Só funciona para contas de ADEPTO e só para a conta de quem está com sessão:
-- o staff não se apaga por engano (isso fica a cargo do super-admin).

create function public.apagar_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
begin
  if eu is null then
    raise exception 'Sem sessão' using errcode = '42501';
  end if;
  if exists (select 1 from public.perfis where id = eu) then
    raise exception 'As contas do staff não se apagam aqui' using errcode = '42501';
  end if;
  if not exists (select 1 from public.adeptos where id = eu) then
    raise exception 'Conta de adepto não encontrada' using errcode = 'P0002';
  end if;
  delete from auth.users where id = eu;
end;
$$;

revoke execute on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

-- ===== 20261118000012_remover_escaloes.sql =====
-- Remover escalões Sub-12, Sub-12 B e Veteranos
-- Primeiro, remover dados relacionados (cascata automática)
delete from public.escaloes where nome in ('Sub-12', 'Sub-12 B', 'Veteranos');

-- ===== 20261118000013_torneios.sql =====
-- =========================================================
-- Tabelas para Torneios
-- =========================================================

create type public.formato_torneio as enum ('grupos', 'eliminatoria', 'grupos_eliminatoria', 'suico');
create type public.tipo_fase as enum ('grupo', 'eliminatoria');
create type public.criterio_classificacao as enum ('pontos', 'diferenca_golo', 'golo_marcado', 'confronto_direto', 'sorteio');
create type public.estado_torneio as enum ('planejamento', 'em_curso', 'fase_grupos', 'fase_eliminatoria', 'terminado');

create table public.torneios (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,
  descricao       text,
  data_inicio     date,
  data_fim        date,

  -- FORMATO
  formato         public.formato_torneio not null,
  num_grupos      smallint check (num_grupos > 0),
  equipas_por_grupo smallint check (equipas_por_grupo > 0),
  avancar_por_grupo smallint check (avancar_por_grupo > 0),

  -- REGRAS
  vitoria_pontos  smallint not null default 3,
  empate_pontos   smallint not null default 1,

  -- ESTADO
  estado          public.estado_torneio not null default 'planejamento',
  escalao_id      uuid references public.escaloes(id) on delete set null,

  -- METADATA
  criado_por      uuid not null references auth.users(id) on delete restrict,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create table public.criterios_torneio (
  id              uuid primary key default gen_random_uuid(),
  torneio_id      uuid not null references public.torneios(id) on delete cascade,

  ordem           smallint not null check (ordem > 0),
  criterio        public.criterio_classificacao not null,
  direcao         text not null default 'DESC' check (direcao in ('DESC', 'ASC')),

  unique (torneio_id, ordem)
);

create table public.fases_torneio (
  id              uuid primary key default gen_random_uuid(),
  torneio_id      uuid not null references public.torneios(id) on delete cascade,

  nome            text not null,
  tipo            public.tipo_fase not null,
  numero_grupo    smallint,

  estado          public.estado_torneio not null default 'planejamento',
  criado_em       timestamptz not null default now()
);

create table public.equipas_torneio (
  id              uuid primary key default gen_random_uuid(),
  torneio_id      uuid not null references public.torneios(id) on delete cascade,
  fase_torneio_id uuid not null references public.fases_torneio(id) on delete cascade,

  nome            text not null,
  escalao_id      uuid references public.escaloes(id) on delete set null,

  -- ESTATÍSTICAS (atualizadas automaticamente)
  jogos           smallint not null default 0 check (jogos >= 0),
  vitorias        smallint not null default 0 check (vitorias >= 0),
  empates         smallint not null default 0 check (empates >= 0),
  derrotas        smallint not null default 0 check (derrotas >= 0),
  golos_marcados  smallint not null default 0 check (golos_marcados >= 0),
  golos_sofridos  smallint not null default 0 check (golos_sofridos >= 0),
  pontos          smallint not null default 0,

  posicao_grupo   smallint,

  criado_em       timestamptz not null default now(),
  unique (torneio_id, fase_torneio_id, escalao_id)
);

create table public.jogos_torneio (
  id              uuid primary key default gen_random_uuid(),
  torneio_id      uuid not null references public.torneios(id) on delete cascade,
  fase_torneio_id uuid references public.fases_torneio(id) on delete set null,

  -- PODE REFERENCIAR UM JOGO NORMAL
  jogo_id         uuid references public.jogos(id) on delete set null,

  -- OU SER INDEPENDENTE
  equipa_1_id     uuid not null references public.equipas_torneio(id) on delete restrict,
  equipa_2_id     uuid not null references public.equipas_torneio(id) on delete restrict,

  golos_equipa_1  smallint check (golos_equipa_1 >= 0),
  golos_equipa_2  smallint check (golos_equipa_2 >= 0),

  data_hora       timestamptz,
  local_id        uuid references public.locais(id) on delete set null,

  estado          public.estado_jogo not null default 'agendado',

  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),

  check (equipa_1_id != equipa_2_id)
);

-- =========================================================
-- Triggers para auto-calcular estatísticas
-- =========================================================

create function public.atualizar_stats_equipa_torneio() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_jogos integer;
  v_vitorias integer;
  v_empates integer;
  v_derrotas integer;
  v_gm integer;
  v_gs integer;
  v_pontos integer;
begin
  -- Calcular estatísticas para equipa_1
  select
    count(*) filter (where estado = 'final'),
    count(*) filter (where estado = 'final' and golos_equipa_1 > golos_equipa_2),
    count(*) filter (where estado = 'final' and golos_equipa_1 = golos_equipa_2),
    count(*) filter (where estado = 'final' and golos_equipa_1 < golos_equipa_2),
    coalesce(sum(golos_equipa_1) filter (where estado = 'final'), 0),
    coalesce(sum(golos_equipa_2) filter (where estado = 'final'), 0)
  into v_jogos, v_vitorias, v_empates, v_derrotas, v_gm, v_gs
  from public.jogos_torneio
  where equipa_1_id = new.equipa_1_id and estado = 'final';

  v_pontos := (v_vitorias * (select vitoria_pontos from public.torneios where id = new.torneio_id))
            + (v_empates * (select empate_pontos from public.torneios where id = new.torneio_id));

  update public.equipas_torneio
  set jogos = v_jogos, vitorias = v_vitorias, empates = v_empates, derrotas = v_derrotas,
      golos_marcados = v_gm, golos_sofridos = v_gs, pontos = v_pontos
  where id = new.equipa_1_id;

  -- Mesmo para equipa_2
  select
    count(*) filter (where estado = 'final'),
    count(*) filter (where estado = 'final' and golos_equipa_2 > golos_equipa_1),
    count(*) filter (where estado = 'final' and golos_equipa_2 = golos_equipa_1),
    count(*) filter (where estado = 'final' and golos_equipa_2 < golos_equipa_1),
    coalesce(sum(golos_equipa_2) filter (where estado = 'final'), 0),
    coalesce(sum(golos_equipa_1) filter (where estado = 'final'), 0)
  into v_jogos, v_vitorias, v_empates, v_derrotas, v_gm, v_gs
  from public.jogos_torneio
  where equipa_2_id = new.equipa_2_id and estado = 'final';

  v_pontos := (v_vitorias * (select vitoria_pontos from public.torneios where id = new.torneio_id))
            + (v_empates * (select empate_pontos from public.torneios where id = new.torneio_id));

  update public.equipas_torneio
  set jogos = v_jogos, vitorias = v_vitorias, empates = v_empates, derrotas = v_derrotas,
      golos_marcados = v_gm, golos_sofridos = v_gs, pontos = v_pontos
  where id = new.equipa_2_id;

  return new;
end;
$$;

create trigger atualizar_stats_jogo_torneio
  after insert or update on public.jogos_torneio
  for each row execute function public.atualizar_stats_equipa_torneio();

-- ===== 20261118000014_adicionar_eliminatoria.sql =====
-- Adicionar campos para configuração da fase eliminatória

alter table public.torneios
  add column tem_terceiro_lugar boolean not null default false;

-- Atualizar a descrição dos comentários para clareza
comment on column public.torneios.tem_terceiro_lugar is 'Se o torneio tem jogo por terceiro lugar na fase eliminatória';

-- ===== 20261118000015_regras_qualificacao.sql =====
-- =========================================================
-- Reformulação: Suporte a Regras de Qualificação Flexíveis
-- =========================================================

-- Enums para tipos de qualificação
create type public.tipo_qualificacao as enum (
  'apuramento_direto',      -- Avança diretamente (ex: 1º de cada grupo)
  'disputa',                -- Disputa num outro formato (ex: 3º/4º lugares)
  'liga_secundaria',        -- Liga de consolação/prata (ex: 5º-8º vão para liga de prata)
  'eliminatoria',           -- Vai direto para eliminatória
  'melhores_terceiros'      -- Melhores 3º classificados
);

create type public.criterio_seleção_equipas as enum (
  'posicao',                -- Por posição no grupo (1º, 2º, 3º, etc.)
  'melhores_terceiros',     -- Melhores 3º classificados
  'todos_de_posicao',       -- Todos de uma posição específica
  'manual'                  -- Manual, escolhido pelo admin
);

-- Tabela para armazenar as regras de qualificação de um torneio
create table public.regras_qualificacao_torneio (
  id              uuid primary key default gen_random_uuid(),
  torneio_id      uuid not null references public.torneios(id) on delete cascade,

  -- Identificação
  nome            text not null,                    -- ex: "Campeões de Grupo", "Liga de Ouro"
  descricao       text,                             -- ex: "1º classificado de cada grupo"
  ordem           smallint not null check (ordem > 0),

  -- Tipo de qualificação
  tipo            public.tipo_qualificacao not null,
  criterio        public.criterio_seleção_equipas not null,

  -- Configuração de seleção
  num_equipas     smallint not null check (num_equipas > 0),
  posicoes        smallint[] default '{}',          -- ex: [1, 2] para 1º e 2º

  -- Fase/Grupo de destino
  fase_destino_id uuid references public.fases_torneio(id) on delete set null,

  -- Metadados
  criado_em       timestamptz not null default now(),

  unique (torneio_id, ordem)
);

-- Tabela para registar o apuramento de equipas (qual equipa foi apurada por qual regra)
create table public.apuramentos_torneio (
  id              uuid primary key default gen_random_uuid(),
  torneio_id      uuid not null references public.torneios(id) on delete cascade,
  regra_id        uuid not null references public.regras_qualificacao_torneio(id) on delete cascade,
  equipa_id       uuid not null references public.equipas_torneio(id) on delete cascade,

  -- Metadados
  criado_em       timestamptz not null default now(),

  unique (torneio_id, equipa_id, regra_id)
);

-- Tabela para armazenar confrontos diretos entre equipas (para critério de desempate)
create table public.confrontos_diretos (
  id              uuid primary key default gen_random_uuid(),
  torneio_id      uuid not null references public.torneios(id) on delete cascade,
  fase_id         uuid not null references public.fases_torneio(id) on delete cascade,

  equipa_1_id     uuid not null references public.equipas_torneio(id) on delete restrict,
  equipa_2_id     uuid not null references public.equipas_torneio(id) on delete restrict,

  resultado       text,                             -- ex: "1-0", "2-2", null se não jogado

  criado_em       timestamptz not null default now(),

  check (equipa_1_id != equipa_2_id)
);

-- Campo na tabela de fases para indicar se é uma fase eliminatória bloqueada
alter table public.fases_torneio
  add column bloqueada boolean not null default false,
  add column tipo_jogo text default 'normal' check (tipo_jogo in ('normal', 'penalti', 'disputa_terceiro'));

-- ===== 20261119000020_webhooks.sql =====
-- Create webhooks table
create table if not exists public.webhooks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamp not null default now(),
  updated_at timestamp not null default now(),
  created_by uuid not null references auth.users(id) on delete cascade,

  event_type text not null,
  url text not null,
  secret text,
  active boolean default true,

  constraint webhook_url_format check (url ~ '^https?://')
);

-- Enable RLS
alter table public.webhooks enable row level security;

-- Create RLS policy for super admins only
create policy "Only super admins can manage webhooks"
on public.webhooks
for all to authenticated
using (public.is_super_admin()) with check (public.is_super_admin());

-- Create webhook logs table
create table if not exists public.webhook_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamp not null default now(),
  webhook_id uuid not null references public.webhooks(id) on delete cascade,

  event_type text not null,
  event_data jsonb not null,
  response_status integer,
  response_body text,
  error_message text,
  success boolean,

  constraint webhook_logs_success_check check (success in (true, false))
);

-- Enable RLS
alter table public.webhook_logs enable row level security;

-- Create RLS policy for super admins only
create policy "Only super admins can view webhook logs"
on public.webhook_logs
for select to authenticated
using (public.is_super_admin());

-- Create indexes
create index webhook_logs_webhook_id_idx on public.webhook_logs(webhook_id);
create index webhook_logs_event_type_idx on public.webhook_logs(event_type);
create index webhooks_active_idx on public.webhooks(active) where active = true;

-- ===== 20261120170146_rls_policy_fix.sql =====
-- Habilitar RLS
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;

-- Apagar policies antigas
DROP POLICY IF EXISTS "PERMISSIVE ALL" ON public.perfis;
DROP POLICY IF EXISTS "ver perfil" ON public.perfis;

-- Criar policy correta
CREATE POLICY "ver perfil" ON public.perfis
FOR SELECT TO authenticated
USING (id::text = auth.uid()::text);

-- ===== 20261121113246_adicionar_admin.sql =====
-- Atualizar admin Gabriel
UPDATE public.perfis
SET
  papel = 'super_admin',
  ativo = true
WHERE id = 'edb7bf11-e952-446e-877b-49e7c21cc582'::uuid;

-- ===== 20261121114341_remover_policy_problematica.sql =====
-- Remover a policy problemática que bloqueia tudo
DROP POLICY IF EXISTS "gerir perfis" ON public.perfis;

-- ===== 20261121114442_permitir_super_admin_ler_tudo.sql =====
-- Permitir que super_admin leia todos os perfis
CREATE POLICY "super_admin_ler_tudo" ON public.perfis
FOR SELECT TO authenticated
USING (
  papel = 'super_admin'
  OR (id)::text = (auth.uid())::text
);

-- ===== 20261121114542_desabilitar_rls.sql =====
-- Desabilitar RLS na tabela perfis (temp solução enquanto arranjamos o problema)
ALTER TABLE public.perfis DISABLE ROW LEVEL SECURITY;

-- ===== 20261121120000_corrigir_admin_id.sql =====
-- Corrigir o ID do admin (a migração anterior tinha o ID errado)
UPDATE public.perfis
SET
  papel = 'super_admin',
  ativo = true
WHERE id = 'edb7bff1-e952-446e-877b-49e7c21cc582'::uuid;

-- ===== 20261121121500_fix_perfis_admin_access.sql =====
-- Fix perfis table: remove broken FK constraint
-- The original FK constraint was pointing to a non-existent or inaccessible users table
-- We need to allow perfis to be created without that constraint

-- Drop the broken foreign key constraint
ALTER TABLE public.perfis DROP CONSTRAINT IF EXISTS perfis_id_fkey;

-- (3/12/2026) Esta migração também criava o super-admin com um id fixo e o email pessoal escrito aqui.
-- Isso já foi aplicado na base de dados remota; numa instalação do zero não faz sentido (o perfil ficava
-- sem conta em auth.users) e o repositório é público, por isso o INSERT foi retirado.
-- A ligação perfis -> auth.users volta em 20261203120000_repor_ligacao_perfis_auth.sql.
-- O primeiro super-admin de uma instalação nova cria-se a partir de uma conta real
-- (supabase/promover-super-admin.sql, ver README).

-- ===== 20261121150000_grant_service_role.sql =====
-- Grant necessárias ao service_role para operações do servidor
-- O service_role ignora RLS, por isso é essencial para operações administrativas

grant select on public.escaloes to service_role;
grant select on public.jogos to service_role;
grant select on public.torneios to service_role;
grant select on public.locais to service_role;
grant select on public.clube_config to service_role;
grant select on public.perfis to service_role;
grant select on public.perfis_escaloes to service_role;
grant select on public.classificacoes to service_role;

-- Tabelas adicionais: só se existirem (marcadores, jornadas, regras_qualificacao e eliminatoria
-- nunca existiram; sem esta verificação a migração falhava numa instalação do zero).
do $$
declare t text;
begin
  foreach t in array array['marcadores', 'jornadas', 'regras_qualificacao', 'equipas_torneio', 'eliminatoria', 'adeptos'] loop
    if to_regclass('public.' || t) is not null then
      execute format('grant select on public.%I to service_role', t);
    end if;
  end loop;
end $$;

-- Permissões de escrita para operações administrativas
grant insert, update, delete on public.jogos to service_role;
grant insert, update, delete on public.escaloes to service_role;
grant insert, update, delete on public.torneios to service_role;
grant insert, update, delete on public.locais to service_role;
grant insert, update, delete on public.perfis to service_role;

-- ===== 20261121180000_adicionar_nome_gabriel.sql =====
-- Garantir que a conta Gabriel tem o nome preenchido
UPDATE public.perfis
SET nome = 'Gabriel Couto'
WHERE id = 'edb7bff1-e952-446e-877b-49e7c21cc582'::uuid AND (nome IS NULL OR nome = '');

-- ===== 20261121190000_permitir_service_role_perfis.sql =====
-- Permitir ao service_role ler todos os perfis (ignora RLS)
-- Adicionar policy para service_role
CREATE POLICY "service_role_lê_tudo" ON public.perfis
FOR SELECT TO service_role
USING (true);

-- Garantir que service_role pode atualizar perfis
GRANT SELECT, INSERT, UPDATE, DELETE ON public.perfis TO service_role;

-- ===== 20261121200000_fix_perfil_ativo.sql =====
-- Corrigir perfil para ativo = true
UPDATE public.perfis SET ativo = true WHERE id = 'edb7bf1f-e952-446e-877b-49e7c21cc582';

-- ===== 20261121210000_alinhar_remoto.sql =====
-- =========================================================
-- Alinhar a base de dados remota com o projeto + fechar acessos dos torneios
-- =========================================================
-- Contexto (21/11/2026): as migrações 20261102000008 a 20261121200000 nunca correram pelo CLI;
-- parte foi feita à mão no SQL Editor. Esta migração cria só o que falta (é idempotente) e
-- as anteriores ficam marcadas como aplicadas com `supabase migration repair`.

-- ---------------------------------------------------------
-- 1. Torneios: RLS ligado, leitura pública, escrita só para staff ativo
-- ---------------------------------------------------------
-- Antes: RLS desligado; regras_qualificacao_torneio e apuramentos_torneio aceitavam
-- insert/update/delete de "anon" (qualquer visitante) e as outras tabelas de qualquer
-- utilizador com sessão (incluindo contas de adepto).
do $$
declare
  t text;
begin
  foreach t in array array[
    'torneios', 'criterios_torneio', 'fases_torneio', 'equipas_torneio', 'jogos_torneio',
    'regras_qualificacao_torneio', 'apuramentos_torneio'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "leitura publica" on public.%I', t);
    execute format('drop policy if exists "staff gere" on public.%I', t);
    execute format('create policy "leitura publica" on public.%I for select using (true)', t);
    execute format(
      'create policy "staff gere" on public.%I for all to authenticated
         using (public.is_admin_ativo()) with check (public.is_admin_ativo())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------
-- 2. Partes em falta da 20261118000015_regras_qualificacao
-- ---------------------------------------------------------
alter table public.fases_torneio
  add column if not exists bloqueada boolean not null default false,
  add column if not exists tipo_jogo text default 'normal';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fases_torneio_tipo_jogo_check') then
    alter table public.fases_torneio
      add constraint fases_torneio_tipo_jogo_check check (tipo_jogo in ('normal', 'penalti', 'disputa_terceiro'));
  end if;
end;
$$;

create table if not exists public.confrontos_diretos (
  id           uuid primary key default gen_random_uuid(),
  torneio_id   uuid not null references public.torneios(id) on delete cascade,
  fase_id      uuid not null references public.fases_torneio(id) on delete cascade,
  equipa_1_id  uuid not null references public.equipas_torneio(id) on delete restrict,
  equipa_2_id  uuid not null references public.equipas_torneio(id) on delete restrict,
  resultado    text,
  criado_em    timestamptz not null default now(),
  check (equipa_1_id <> equipa_2_id)
);
alter table public.confrontos_diretos enable row level security;
drop policy if exists "leitura publica" on public.confrontos_diretos;
drop policy if exists "staff gere" on public.confrontos_diretos;
create policy "leitura publica" on public.confrontos_diretos for select using (true);
create policy "staff gere" on public.confrontos_diretos for all to authenticated
  using (public.is_admin_ativo()) with check (public.is_admin_ativo());
revoke all on public.confrontos_diretos from anon, authenticated;
grant select on public.confrontos_diretos to anon;
grant select, insert, update, delete on public.confrontos_diretos to authenticated;

-- ---------------------------------------------------------
-- 3. Webhooks (20261119000020, com as policies corrigidas: perfis tem id/papel, não user_id/role)
-- ---------------------------------------------------------
create table if not exists public.webhooks (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamp not null default now(),
  updated_at  timestamp not null default now(),
  created_by  uuid not null references auth.users(id) on delete cascade,
  event_type  text not null,
  url         text not null,
  secret      text,
  active      boolean default true,
  constraint webhook_url_format check (url ~ '^https?://')
);
alter table public.webhooks enable row level security;
drop policy if exists "Only super admins can manage webhooks" on public.webhooks;
create policy "Only super admins can manage webhooks" on public.webhooks for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

create table if not exists public.webhook_logs (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamp not null default now(),
  webhook_id       uuid not null references public.webhooks(id) on delete cascade,
  event_type       text not null,
  event_data       jsonb not null,
  response_status  integer,
  response_body    text,
  error_message    text,
  success          boolean
);
alter table public.webhook_logs enable row level security;
drop policy if exists "Only super admins can view webhook logs" on public.webhook_logs;
create policy "Only super admins can view webhook logs" on public.webhook_logs for select to authenticated
  using (public.is_super_admin());

create index if not exists webhook_logs_webhook_id_idx on public.webhook_logs (webhook_id);
create index if not exists webhook_logs_event_type_idx on public.webhook_logs (event_type);
create index if not exists webhooks_active_idx on public.webhooks (active) where active = true;

revoke all on public.webhooks, public.webhook_logs from anon, authenticated;
grant select, insert, update, delete on public.webhooks to authenticated;
grant select on public.webhook_logs to authenticated;

-- ---------------------------------------------------------
-- 4. Auditoria e limite de tentativas (estavam em migrations/, fora do Supabase)
-- ---------------------------------------------------------
-- Só o servidor (service_role) escreve; o super-admin pode ler a auditoria.
create table if not exists public.audit_logs (
  id             bigserial primary key,
  user_id        uuid references auth.users(id) on delete set null,
  action         text not null,
  resource_type  text,
  resource_id    text,
  details        jsonb,
  ip_address     text,
  user_agent     text,
  status         text not null check (status in ('success', 'failure')),
  error_message  text,
  created_at     timestamptz default now()
);
create index if not exists idx_audit_logs_user_id on public.audit_logs (user_id);
create index if not exists idx_audit_logs_action on public.audit_logs (action);
create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_resource on public.audit_logs (resource_type, resource_id);
alter table public.audit_logs enable row level security;
drop policy if exists "Audit logs readable by admins only" on public.audit_logs;
create policy "Audit logs readable by admins only" on public.audit_logs for select to authenticated
  using (public.is_super_admin());
revoke all on public.audit_logs from anon, authenticated;
grant select on public.audit_logs to authenticated;

create table if not exists public.rate_limits (
  key         text primary key,
  attempts    integer not null default 1,
  reset_at    timestamptz not null,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists idx_rate_limits_reset_at on public.rate_limits (reset_at);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.cleanup_old_audit_logs() returns void
language sql security definer set search_path = '' as $$
  delete from public.audit_logs where created_at < now() - interval '90 days';
$$;
create or replace function public.cleanup_expired_rate_limits() returns void
language sql security definer set search_path = '' as $$
  delete from public.rate_limits where reset_at < now();
$$;
revoke execute on function public.cleanup_old_audit_logs() from public, anon, authenticated;
revoke execute on function public.cleanup_expired_rate_limits() from public, anon, authenticated;

-- ---------------------------------------------------------
-- 5. service_role: permissões normais do Supabase (só o servidor tem esta chave)
-- ---------------------------------------------------------
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- ===== 20261121220000_limpeza_automatica.sql =====
-- =========================================================
-- RGPD: prazos de conservação cumpridos automaticamente
-- =========================================================
-- As funções de limpeza já existiam (20261121210000) mas nada as corria.
-- pg_cron corre-as todas as noites (hora do servidor, UTC):
--   - audit_logs: apaga registos com mais de 90 dias (prazo da política de privacidade);
--   - rate_limits: apaga contadores de tentativas de login já expirados.

create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'limpar-auditoria-90-dias') then
    perform cron.unschedule('limpar-auditoria-90-dias');
  end if;
  if exists (select 1 from cron.job where jobname = 'limpar-tentativas-login') then
    perform cron.unschedule('limpar-tentativas-login');
  end if;
end;
$$;

select cron.schedule('limpar-auditoria-90-dias', '15 3 * * *', 'select public.cleanup_old_audit_logs()');
select cron.schedule('limpar-tentativas-login', '20 3 * * *', 'select public.cleanup_expired_rate_limits()');

-- ===== 20261121230000_repor_policies_perfis.sql =====
-- =========================================================
-- Repor as regras de acesso originais de public.perfis (20261028000002_rls.sql)
-- =========================================================
-- Em 21/11/2026, ao tentar resolver o "SEM ACESSO", foram apagadas à mão as policies do super-admin
-- ("gerir perfis" e o "ver perfil" com is_super_admin()). A causa real era outra (chave errada no env.ts).
-- Sem estas regras o super-admin só via o próprio perfil: a lista de Utilizadores ficava vazia
-- e não era possível editar o staff.
-- is_super_admin() é security definer, por isso não há recursão nas policies.

drop policy if exists "ver perfil" on public.perfis;
drop policy if exists "gerir perfis" on public.perfis;
drop policy if exists "super_admin_ler_tudo" on public.perfis;

create policy "ver perfil" on public.perfis for select to authenticated
  using (id = auth.uid() or public.is_super_admin());
create policy "gerir perfis" on public.perfis for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- A migração 20261121114542 desligou o RLS em perfis; no remoto foi religado à mão. Religar aqui
-- para uma instalação do zero ficar igual ao remoto.
alter table public.perfis enable row level security;

-- ===== 20261203120000_repor_ligacao_perfis_auth.sql =====
-- Repõe a ligação perfis.id -> auth.users(id), retirada em 20261121121500.
-- Sem ela, apagar uma conta em auth.users deixava o perfil de staff para trás (com o papel e o acesso).
-- Antes de ligar, apaga perfis sem conta (na base remota não havia nenhum a 3/12/2026; numa instalação
-- do zero não há nenhum).

delete from public.perfis p
where not exists (select 1 from auth.users u where u.id = p.id);

alter table public.perfis drop constraint if exists perfis_id_fkey;
alter table public.perfis
  add constraint perfis_id_fkey foreign key (id) references auth.users (id) on delete cascade;

-- ===== 20261215120000_mensagens_suporte.sql =====
-- Mensagens de suporte enviadas pelo site (/suporte): problemas, sugestões e pedidos de ajuda.
-- Qualquer visitante pode enviar, mas só pelo servidor (ação da página, com limite de envios):
-- anon e authenticated não escrevem diretamente na tabela. Só o super-admin lê, marca e apaga.

create table public.mensagens_suporte (
  id          uuid primary key default gen_random_uuid(),
  tipo        text not null check (tipo in ('problema', 'sugestao', 'ajuda')),
  mensagem    text not null check (char_length(btrim(mensagem)) between 10 and 2000),
  email       text check (email is null or (char_length(email) <= 254 and email like '%_@_%')),
  -- Conta de quem enviou, se tinha sessão iniciada (fica a null se a conta for apagada).
  user_id     uuid references auth.users (id) on delete set null,
  resolvida   boolean not null default false,
  criada_em   timestamptz not null default now()
);

create index mensagens_suporte_criada_em_idx on public.mensagens_suporte (criada_em desc);

alter table public.mensagens_suporte enable row level security;

revoke all on public.mensagens_suporte from anon, authenticated;
grant select, update, delete on public.mensagens_suporte to authenticated;
grant all on public.mensagens_suporte to service_role;

create policy "super-admin lê mensagens de suporte" on public.mensagens_suporte
  for select to authenticated using (public.is_super_admin());

create policy "super-admin marca mensagens de suporte" on public.mensagens_suporte
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

create policy "super-admin apaga mensagens de suporte" on public.mensagens_suporte
  for delete to authenticated using (public.is_super_admin());

-- ===== 20261216120000_classificacao_5_8.sql =====
-- Jogos de classificação do 5.º ao 8.º lugar na eliminatória dos torneios.
-- O 3.º e o 4.º de cada grupo cruzam (3.º A × 4.º B e 3.º B × 4.º A); os vencedores jogam
-- o 5.º/6.º lugar e os derrotados o 7.º/8.º.

alter table public.torneios
  add column if not exists tem_quinto_lugar boolean not null default false,
  add column if not exists tem_setimo_lugar boolean not null default false;

comment on column public.torneios.tem_quinto_lugar is
  'Se a eliminatória tem os cruzamentos 3.º×4.º dos grupos e o jogo do 5.º/6.º lugar';
comment on column public.torneios.tem_setimo_lugar is
  'Se a eliminatória tem o jogo do 7.º/8.º lugar (só com tem_quinto_lugar)';

-- Que jogo da eliminatória é. Fica a null nos jogos dos grupos e nos jogos criados antes desta coluna.
alter table public.jogos_torneio
  add column if not exists disputa text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'jogos_torneio_disputa_check') then
    alter table public.jogos_torneio
      add constraint jogos_torneio_disputa_check
      check (disputa in ('meia_final', 'final', 'terceiro', 'cruzamento_5_8', 'quinto', 'setimo'));
  end if;
end;
$$;

-- ===== 20261218120000_penaltis_eliminatoria.sql =====
-- Desempate por penáltis nos jogos da eliminatória dos torneios.
-- Só se preenchem quando o jogo acaba empatado; o vencedor é quem marcou mais penáltis.

alter table public.jogos_torneio
  add column if not exists penaltis_equipa_1 integer,
  add column if not exists penaltis_equipa_2 integer;

comment on column public.jogos_torneio.penaltis_equipa_1 is
  'Penáltis marcados pela equipa 1 no desempate (só em jogos da eliminatória empatados)';
comment on column public.jogos_torneio.penaltis_equipa_2 is
  'Penáltis marcados pela equipa 2 no desempate (só em jogos da eliminatória empatados)';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'jogos_torneio_penaltis_check') then
    alter table public.jogos_torneio
      add constraint jogos_torneio_penaltis_check check (
        (penaltis_equipa_1 is null and penaltis_equipa_2 is null)
        or (
          penaltis_equipa_1 >= 0 and penaltis_equipa_2 >= 0
          and penaltis_equipa_1 <> penaltis_equipa_2
          and golos_equipa_1 is not null and golos_equipa_1 = golos_equipa_2
        )
      );
  end if;
end;
$$;

-- ===== 20261218140000_classificacao_direta.sql =====
-- Eliminatória com jogos de classificação diretos entre 2 grupos (sem meias-finais):
-- 1.º A × 1.º B = final, 2.º × 2.º = 3.º/4.º lugar, 3.º × 3.º = 5.º/6.º, 4.º × 4.º = 7.º/8.º.

alter table public.torneios
  add column if not exists classificacao_direta boolean not null default false;

comment on column public.torneios.classificacao_direta is
  'Se a eliminatória são só jogos entre as mesmas posições dos 2 grupos (1.º×1.º final, 2.º×2.º 3.º lugar, ...), sem meias-finais';

-- ===== Registo das migrações (para a CLI do Supabase saber o que já está aplicado) =====
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261028000001', 'esquema', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261028000002', 'rls', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261028000003', 'realtime', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261028000004', 'permissoes', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261028000005', 'perfis_email', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261028000006', 'substituir_classificacao', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261029000007', 'fiaes_e_golos', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261102000008', 'expulsoes', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261102000009', 'restringir_funcoes', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261102000010', 'adeptos', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261110000011', 'apagar_conta_adepto', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261118000012', 'remover_escaloes', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261118000013', 'torneios', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261118000014', 'adicionar_eliminatoria', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261118000015', 'regras_qualificacao', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261119000020', 'webhooks', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261120170146', 'rls_policy_fix', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121113246', 'adicionar_admin', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121114341', 'remover_policy_problematica', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121114442', 'permitir_super_admin_ler_tudo', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121114542', 'desabilitar_rls', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121120000', 'corrigir_admin_id', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121121500', 'fix_perfis_admin_access', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121150000', 'grant_service_role', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121180000', 'adicionar_nome_gabriel', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121190000', 'permitir_service_role_perfis', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121200000', 'fix_perfil_ativo', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121210000', 'alinhar_remoto', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121220000', 'limpeza_automatica', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261121230000', 'repor_policies_perfis', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261203120000', 'repor_ligacao_perfis_auth', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261215120000', 'mensagens_suporte', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261216120000', 'classificacao_5_8', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261218120000', 'penaltis_eliminatoria', '{}') on conflict (version) do nothing;
insert into supabase_migrations.schema_migrations (version, name, statements) values ('20261218140000', 'classificacao_direta', '{}') on conflict (version) do nothing;
notify pgrst, 'reload schema';
