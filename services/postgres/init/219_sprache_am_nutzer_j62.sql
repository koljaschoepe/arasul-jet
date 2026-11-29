-- 219_sprache_am_nutzer_j62.sql -- die Sprache gehoert dem Menschen (J62, M7)
--
-- Wie das Theme (Migration 180): eine Spalte am Nutzer, kein localStorage als
-- Quelle. NULL heisst „nie gewaehlt": die Oberflaeche nimmt dann die Sprache
-- des Browsers (Englisch nur, wenn er Englisch meldet, sonst Deutsch).
--
-- Rollback (down):
--   ALTER TABLE public.admin_users DROP CONSTRAINT IF EXISTS admin_users_sprache_check;
--   ALTER TABLE public.admin_users DROP COLUMN IF EXISTS sprache;

ALTER TABLE public.admin_users ADD COLUMN IF NOT EXISTS sprache VARCHAR(2);
ALTER TABLE public.admin_users DROP CONSTRAINT IF EXISTS admin_users_sprache_check;
ALTER TABLE public.admin_users
  ADD CONSTRAINT admin_users_sprache_check CHECK (sprache IS NULL OR sprache IN ('de', 'en'));

COMMENT ON COLUMN public.admin_users.sprache IS
  'Sprache der Oberflaeche fuer diesen Menschen: de oder en; NULL = nach dem Browser.';
