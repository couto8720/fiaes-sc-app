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
