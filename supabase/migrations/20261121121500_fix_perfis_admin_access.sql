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
