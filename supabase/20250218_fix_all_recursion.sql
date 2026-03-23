-- FIX DEFINITIVO: Controle de acesso via código (service_role)
-- Execute este SQL no Supabase SQL Editor

-- ============================================================
-- PASSO 1: Desabilitar RLS e remover todas as policies
-- ============================================================

-- Desabilitar RLS temporariamente para limpar
ALTER TABLE public.brands DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_members DISABLE ROW LEVEL SECURITY;

-- Remover todas as policies antigas
DROP POLICY IF EXISTS brands_select_own ON public.brands;
DROP POLICY IF EXISTS brands_insert_own ON public.brands;
DROP POLICY IF EXISTS brands_update_own ON public.brands;
DROP POLICY IF EXISTS brands_delete_own ON public.brands;

DROP POLICY IF EXISTS brand_members_select_own ON public.brand_members;
DROP POLICY IF EXISTS brand_members_insert_admin ON public.brand_members;
DROP POLICY IF EXISTS brand_members_insert_own ON public.brand_members;
DROP POLICY IF EXISTS brand_members_update_admin ON public.brand_members;
DROP POLICY IF EXISTS brand_members_update_own ON public.brand_members;
DROP POLICY IF EXISTS brand_members_delete_admin ON public.brand_members;
DROP POLICY IF EXISTS brand_members_delete_own ON public.brand_members;

-- ============================================================
-- PASSO 2: Reabilitar RLS com policies simples
-- ============================================================

ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;

-- BRANDS: Apenas SELECT para membros (INSERT/UPDATE/DELETE via service_role no código)
CREATE POLICY brands_select ON public.brands
  FOR SELECT USING (
    created_by = auth.uid()
  );

CREATE POLICY brands_insert ON public.brands
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY brands_update ON public.brands
  FOR UPDATE USING (created_by = auth.uid());

CREATE POLICY brands_delete ON public.brands
  FOR DELETE USING (created_by = auth.uid());

-- BRAND_MEMBERS: Apenas SELECT (INSERT/UPDATE/DELETE via service_role no código)
CREATE POLICY brand_members_select ON public.brand_members
  FOR SELECT USING (user_id = auth.uid());

-- INSERT/UPDATE/DELETE de membros será controlado no código usando service_role

-- ============================================================
-- VERIFICAÇÃO
-- ============================================================
SELECT 'RLS configurado com sucesso!' as status;

-- Verificar RLS
SELECT c.relname as tablename, 
       CASE WHEN c.relrowsecurity THEN 'ENABLED' ELSE 'DISABLED' END as rls_status
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' 
  AND c.relname IN ('brands', 'brand_members');

-- Listar policies criadas
SELECT schemaname, tablename, policyname, cmd 
FROM pg_policies 
WHERE schemaname = 'public'
  AND tablename IN ('brands', 'brand_members')
ORDER BY tablename, policyname;
