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
