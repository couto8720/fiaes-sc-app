-- Eliminatória com jogos de classificação diretos entre 2 grupos (sem meias-finais):
-- 1.º A × 1.º B = final, 2.º × 2.º = 3.º/4.º lugar, 3.º × 3.º = 5.º/6.º, 4.º × 4.º = 7.º/8.º.

alter table public.torneios
  add column if not exists classificacao_direta boolean not null default false;

comment on column public.torneios.classificacao_direta is
  'Se a eliminatória são só jogos entre as mesmas posições dos 2 grupos (1.º×1.º final, 2.º×2.º 3.º lugar, ...), sem meias-finais';
