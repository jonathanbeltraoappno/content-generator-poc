-- Incremental migration: brands and brand_members with roles
-- Safe to run multiple times in Supabase SQL editor.

-- 1) Create brands table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_name = 'brands'
      AND table_schema = 'public'
  ) THEN
    CREATE TABLE public.brands (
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
  END IF;
END $$;

-- 2) Create brand_members table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_name = 'brand_members'
      AND table_schema = 'public'
  ) THEN
    CREATE TABLE public.brand_members (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('admin', 'creator', 'reviewer')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX brand_members_brand_user_unique
      ON public.brand_members(brand_id, user_id);
  END IF;
END $$;

-- 3) Add brand_id to approved_content for linking content to brands
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'approved_content'
      AND column_name = 'brand_id'
  ) THEN
    ALTER TABLE public.approved_content
      ADD COLUMN brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 4) Enable RLS
DO $$
BEGIN
  PERFORM 1
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename = 'brands';

  IF FOUND THEN
    ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
  END IF;

  PERFORM 1
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename = 'brand_members';

  IF FOUND THEN
    ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- 5) Policies for brands
DO $$
BEGIN
  -- Select brands where user is creator or member
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brands'
      AND policyname = 'brands_select_own'
  ) THEN
    CREATE POLICY brands_select_own ON public.brands
      FOR SELECT USING (
        created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.brand_members bm
          WHERE bm.brand_id = brands.id
            AND bm.user_id = auth.uid()
        )
      );
  END IF;

  -- Insert: user can create brands they own
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brands'
      AND policyname = 'brands_insert_own'
  ) THEN
    CREATE POLICY brands_insert_own ON public.brands
      FOR INSERT WITH CHECK (created_by = auth.uid());
  END IF;

  -- Update: creator or admin member
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brands'
      AND policyname = 'brands_update_own'
  ) THEN
    CREATE POLICY brands_update_own ON public.brands
      FOR UPDATE USING (
        created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.brand_members bm
          WHERE bm.brand_id = brands.id
            AND bm.user_id = auth.uid()
            AND bm.role = 'admin'
        )
      );
  END IF;

  -- Delete: creator or admin member
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brands'
      AND policyname = 'brands_delete_own'
  ) THEN
    CREATE POLICY brands_delete_own ON public.brands
      FOR DELETE USING (
        created_by = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.brand_members bm
          WHERE bm.brand_id = brands.id
            AND bm.user_id = auth.uid()
            AND bm.role = 'admin'
        )
      );
  END IF;
END $$;

-- 6) Policies for brand_members
DO $$
BEGIN
  -- Select members: allow if you're the brand creator OR if you're a member yourself
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brand_members'
      AND policyname = 'brand_members_select_own'
  ) THEN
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
  END IF;

  -- Insert: only brand creator can add members (no recursion)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brand_members'
      AND policyname = 'brand_members_insert_admin'
  ) THEN
    CREATE POLICY brand_members_insert_admin ON public.brand_members
      FOR INSERT WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.brands b
          WHERE b.id = brand_members.brand_id
            AND b.created_by = auth.uid()
        )
      );
  END IF;

  -- Update: only brand creator can change roles
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brand_members'
      AND policyname = 'brand_members_update_admin'
  ) THEN
    CREATE POLICY brand_members_update_admin ON public.brand_members
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM public.brands b
          WHERE b.id = brand_members.brand_id
            AND b.created_by = auth.uid()
        )
      );
  END IF;

  -- Delete: only brand creator can remove members
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'brand_members'
      AND policyname = 'brand_members_delete_admin'
  ) THEN
    CREATE POLICY brand_members_delete_admin ON public.brand_members
      FOR DELETE USING (
        EXISTS (
          SELECT 1 FROM public.brands b
          WHERE b.id = brand_members.brand_id
            AND b.created_by = auth.uid()
        )
      );
  END IF;
END $$;

