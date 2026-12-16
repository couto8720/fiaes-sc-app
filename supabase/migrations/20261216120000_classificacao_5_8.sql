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
