-- ============================================================
-- SCHEMA COMPLETO - Content Generator POC
-- Execute este arquivo no SQL Editor do Supabase
-- ============================================================

-- ============================================================
-- 1. APPROVED CONTENT (Base Content)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.approved_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  campaign TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. BRANDS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  target_audience TEXT,
  brand_tone TEXT,
  key_categories TEXT[],
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 3. BRAND MEMBERS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.brand_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'editor', 'creator', 'reviewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(brand_id, user_id)
);

-- ============================================================
-- 4. CONTENT VARIANTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.content_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  approved_content_id UUID NOT NULL REFERENCES public.approved_content(id) ON DELETE CASCADE,
  parent_variant_id UUID REFERENCES public.content_variants(id) ON DELETE SET NULL,
  version INTEGER NOT NULL DEFAULT 1,
  channel TEXT NOT NULL,
  audience TEXT NOT NULL,
  tone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'draft')),
  generated_text TEXT NOT NULL,
  last_review_feedback TEXT,
  last_review_score INTEGER CHECK (last_review_score >= 1 AND last_review_score <= 5),
  last_reviewed_by UUID REFERENCES auth.users(id),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 5. VARIANT REVIEW EVENTS (History)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.variant_review_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES public.content_variants(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES auth.users(id),
  action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'requested_changes', 'regenerated', 'commented')),
  feedback TEXT,
  score INTEGER CHECK (score >= 1 AND score <= 5),
  version_number INTEGER,
  content_snapshot TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 6. GLOBAL ADMINS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.global_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 7. INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_approved_content_user ON public.approved_content(user_id);
CREATE INDEX IF NOT EXISTS idx_approved_content_brand ON public.approved_content(brand_id);
CREATE INDEX IF NOT EXISTS idx_content_variants_approved_content ON public.content_variants(approved_content_id);
CREATE INDEX IF NOT EXISTS idx_content_variants_parent ON public.content_variants(parent_variant_id);
CREATE INDEX IF NOT EXISTS idx_content_variants_status ON public.content_variants(status);
CREATE INDEX IF NOT EXISTS idx_variant_review_events_variant ON public.variant_review_events(variant_id);
CREATE INDEX IF NOT EXISTS idx_brand_members_brand ON public.brand_members(brand_id);
CREATE INDEX IF NOT EXISTS idx_brand_members_user ON public.brand_members(user_id);

-- ============================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE public.approved_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.variant_review_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_admins ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES: APPROVED_CONTENT
-- ============================================================
DROP POLICY IF EXISTS approved_content_select ON public.approved_content;
CREATE POLICY approved_content_select ON public.approved_content
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS approved_content_insert ON public.approved_content;
CREATE POLICY approved_content_insert ON public.approved_content
  FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS approved_content_update ON public.approved_content;
CREATE POLICY approved_content_update ON public.approved_content
  FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS approved_content_delete ON public.approved_content;
CREATE POLICY approved_content_delete ON public.approved_content
  FOR DELETE USING (user_id = auth.uid());

-- ============================================================
-- RLS POLICIES: BRANDS
-- ============================================================
DROP POLICY IF EXISTS brands_select ON public.brands;
CREATE POLICY brands_select ON public.brands
  FOR SELECT USING (created_by = auth.uid());

DROP POLICY IF EXISTS brands_insert ON public.brands;
CREATE POLICY brands_insert ON public.brands
  FOR INSERT WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS brands_update ON public.brands;
CREATE POLICY brands_update ON public.brands
  FOR UPDATE USING (created_by = auth.uid());

DROP POLICY IF EXISTS brands_delete ON public.brands;
CREATE POLICY brands_delete ON public.brands
  FOR DELETE USING (created_by = auth.uid());

-- ============================================================
-- RLS POLICIES: BRAND_MEMBERS
-- ============================================================
DROP POLICY IF EXISTS brand_members_select ON public.brand_members;
CREATE POLICY brand_members_select ON public.brand_members
  FOR SELECT USING (user_id = auth.uid());

-- INSERT/UPDATE/DELETE são controlados via service_role no código

-- ============================================================
-- RLS POLICIES: CONTENT_VARIANTS
-- ============================================================
DROP POLICY IF EXISTS content_variants_select ON public.content_variants;
CREATE POLICY content_variants_select ON public.content_variants
  FOR SELECT USING (
    approved_content_id IN (
      SELECT id FROM public.approved_content WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS content_variants_insert ON public.content_variants;
CREATE POLICY content_variants_insert ON public.content_variants
  FOR INSERT WITH CHECK (
    approved_content_id IN (
      SELECT id FROM public.approved_content WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS content_variants_update ON public.content_variants;
CREATE POLICY content_variants_update ON public.content_variants
  FOR UPDATE USING (
    approved_content_id IN (
      SELECT id FROM public.approved_content WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS content_variants_delete ON public.content_variants;
CREATE POLICY content_variants_delete ON public.content_variants
  FOR DELETE USING (
    approved_content_id IN (
      SELECT id FROM public.approved_content WHERE user_id = auth.uid()
    )
  );

-- ============================================================
-- RLS POLICIES: VARIANT_REVIEW_EVENTS
-- ============================================================
DROP POLICY IF EXISTS variant_review_events_select ON public.variant_review_events;
CREATE POLICY variant_review_events_select ON public.variant_review_events
  FOR SELECT USING (
    variant_id IN (
      SELECT cv.id FROM public.content_variants cv
      JOIN public.approved_content ac ON ac.id = cv.approved_content_id
      WHERE ac.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS variant_review_events_insert ON public.variant_review_events;
CREATE POLICY variant_review_events_insert ON public.variant_review_events
  FOR INSERT WITH CHECK (reviewer_id = auth.uid());

-- ============================================================
-- RLS POLICIES: GLOBAL_ADMINS
-- ============================================================
DROP POLICY IF EXISTS global_admins_select_self ON public.global_admins;
CREATE POLICY global_admins_select_self ON public.global_admins
  FOR SELECT USING (user_id = auth.uid());

-- ============================================================
-- FUNÇÕES AUXILIARES
-- ============================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar updated_at
DROP TRIGGER IF EXISTS update_approved_content_updated_at ON public.approved_content;
CREATE TRIGGER update_approved_content_updated_at
  BEFORE UPDATE ON public.approved_content
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_brands_updated_at ON public.brands;
CREATE TRIGGER update_brands_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- VERIFICAÇÃO
-- ============================================================
SELECT 'Schema criado com sucesso!' as status;

-- Listar tabelas criadas
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'approved_content', 
    'brands', 
    'brand_members', 
    'content_variants', 
    'variant_review_events', 
    'global_admins'
  )
ORDER BY table_name;
