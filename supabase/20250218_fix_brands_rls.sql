-- Fix para RLS de brands: remover recursão infinita
-- Execute este SQL no Supabase SQL Editor

-- Drop todas as policies antigas de brand_members
DROP POLICY IF EXISTS brand_members_insert_admin ON public.brand_members;
DROP POLICY IF EXISTS brand_members_select_own ON public.brand_members;
DROP POLICY IF EXISTS brand_members_update_admin ON public.brand_members;
DROP POLICY IF EXISTS brand_members_delete_admin ON public.brand_members;

-- SELECT: permitir ver membros de brands que você pertence
-- SEM recursão: usa o fato de que o usuário já existe na tabela
CREATE POLICY brand_members_select_own ON public.brand_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR
    EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id = brand_members.brand_id
        AND b.created_by = auth.uid()
    )
  );

-- INSERT: permitir adicionar membros APENAS se você é o criador da brand
-- Remove a verificação recursiva de brand_members
CREATE POLICY brand_members_insert_admin ON public.brand_members
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id = brand_members.brand_id
        AND b.created_by = auth.uid()
    )
  );

-- UPDATE: permitir atualizar roles APENAS se você é o criador da brand
CREATE POLICY brand_members_update_admin ON public.brand_members
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id = brand_members.brand_id
        AND b.created_by = auth.uid()
    )
  );

-- DELETE: permitir remover membros APENAS se você é o criador da brand
CREATE POLICY brand_members_delete_admin ON public.brand_members
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.brands b
      WHERE b.id = brand_members.brand_id
        AND b.created_by = auth.uid()
    )
  );

-- Verificar se as tabelas existem
SELECT 'brands table exists' as status, COUNT(*) as count
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'brands';

SELECT 'brand_members table exists' as status, COUNT(*) as count
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name = 'brand_members';

-- Verificar RLS
SELECT 'brands RLS status' as info, relrowsecurity as enabled
FROM pg_class
WHERE relname = 'brands' AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');

SELECT 'brand_members RLS status' as info, relrowsecurity as enabled
FROM pg_class
WHERE relname = 'brand_members' AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');

-- Listar policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename IN ('brands', 'brand_members')
ORDER BY tablename, policyname;
