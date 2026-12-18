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
