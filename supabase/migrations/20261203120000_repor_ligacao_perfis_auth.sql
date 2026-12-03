-- Repõe a ligação perfis.id -> auth.users(id), retirada em 20261121121500.
-- Sem ela, apagar uma conta em auth.users deixava o perfil de staff para trás (com o papel e o acesso).
-- Antes de ligar, apaga perfis sem conta (na base remota não havia nenhum a 3/12/2026; numa instalação
-- do zero não há nenhum).

delete from public.perfis p
where not exists (select 1 from auth.users u where u.id = p.id);

alter table public.perfis drop constraint if exists perfis_id_fkey;
alter table public.perfis
  add constraint perfis_id_fkey foreign key (id) references auth.users (id) on delete cascade;
