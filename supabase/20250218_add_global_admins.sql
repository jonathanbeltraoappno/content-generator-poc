-- Incremental migration: global_admins table
-- Safe to run multiple times in Supabase SQL editor.

-- 1) Create global_admins table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_name = 'global_admins'
      AND table_schema = 'public'
  ) THEN
    CREATE TABLE public.global_admins (
      user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  END IF;
END $$;

-- 2) Enable RLS
DO $$
BEGIN
  PERFORM 1
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename = 'global_admins';

  IF FOUND THEN
    ALTER TABLE public.global_admins ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- 3) Policy: only global admins can see/manage global_admins
-- (or just use service_role in server actions and skip RLS policies here)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'global_admins'
      AND policyname = 'global_admins_select_self'
  ) THEN
    CREATE POLICY global_admins_select_self ON public.global_admins
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END $$;
