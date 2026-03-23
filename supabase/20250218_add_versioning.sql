-- Incremental migration: add versioning support for content_variants
-- Safe to run multiple times.

DO $$
BEGIN
  -- Add version column if not exists
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'content_variants'
      AND column_name = 'version'
  ) THEN
    ALTER TABLE content_variants
      ADD COLUMN version INTEGER DEFAULT 1;
  END IF;

  -- Add parent_variant_id column if not exists
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'content_variants'
      AND column_name = 'parent_variant_id'
  ) THEN
    ALTER TABLE content_variants
      ADD COLUMN parent_variant_id UUID REFERENCES content_variants(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create index for version queries (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'idx_content_variants_parent'
  ) THEN
    CREATE INDEX idx_content_variants_parent
      ON content_variants(parent_variant_id);
  END IF;
END $$;

-- Extend variant_review_events with version metadata and content snapshot
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'variant_review_events'
      AND column_name = 'version_number'
  ) THEN
    ALTER TABLE variant_review_events
      ADD COLUMN version_number INTEGER;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'variant_review_events'
      AND column_name = 'content_snapshot'
  ) THEN
    ALTER TABLE variant_review_events
      ADD COLUMN content_snapshot TEXT;
  END IF;
END $$;

