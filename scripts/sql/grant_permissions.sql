-- Script antigo, de uma só vez (não é uma migração). As permissões do service_role estão nas migrações
-- 20261121150000_grant_service_role.sql e 20261121210000_alinhar_remoto.sql. Guardado só como referência.
-- Grant necessárias ao service_role
grant select on public.escaloes to service_role;
grant select on public.jogos to service_role;
grant select on public.torneios to service_role;
grant select on public.locais to service_role;
grant select on public.clube_config to service_role;
grant select on public.perfis to service_role;
grant select on public.perfis_escaloes to service_role;
grant select on public.classificacoes to service_role;
grant select on public.marcadores to service_role;
grant select on public.jornadas to service_role;
grant select on public.regras_qualificacao to service_role;
grant select on public.equipas_torneio to service_role;
grant select on public.eliminatoria to service_role;
grant select on public.adeptos to service_role;
grant insert, update, delete on public.jogos to service_role;
grant insert, update, delete on public.escaloes to service_role;
grant insert, update, delete on public.torneios to service_role;
grant insert, update, delete on public.locais to service_role;
grant insert, update, delete on public.perfis to service_role;
