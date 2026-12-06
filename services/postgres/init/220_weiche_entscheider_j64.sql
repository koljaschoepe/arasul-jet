-- 220_weiche_entscheider_j64.sql -- Weiche und Entscheider je Stufe (J64, Kontrakt 16)
--
-- Zwei Funde aus den Fremdtests 11 (Dentallabor) und 12 (Genossenschaft):
--
-- 1. WEICHE. Die erste Entscheidung in einem echten Ablauf ist oft keine
--    Freigabe, sondern eine Wahl zwischen benannten Ausgaengen („Labor oder
--    Praxis", „Hausmeister oder Handwerker"). Ein Freigabe-Schritt kann jetzt
--    zwei bis fuenf Ausgaenge tragen (`approvals.ausgaenge`); wer entscheidet,
--    waehlt einen (`approvals.ausgang`), und der Lauf traegt den zuletzt
--    gewaehlten (`flow_runs.ausgang`), damit die App ihn lesen und je Ausgang
--    einen anderen Folge-Flow starten kann. Ja/Nein bleibt der Sonderfall:
--    eine Anfrage ohne `ausgaenge` ist eine Freigabe wie bisher.
--
-- 2. ENTSCHEIDER JE STUFE. Die Standardperson (Migration 195) ist nur, wer
--    zuerst gefragt wird; jeder im Kreis kann uebernehmen. Ein Entscheider
--    (`app_stufen_entscheider`) ist, wer ALLEIN entscheidet: eine Person oder
--    die Rolle `admin`, gesetzt vom Administrator je App und Stufe. Die Anfrage
--    traegt eine Abschrift (`approvals.stufe_entscheider`), und der Kreis wird
--    in `entscheider_ids` / `entscheider_rolle` enger gezogen -- dieselben
--    Spalten, die die Regel des Laufs schon fuehrt (Migration 185).
--
-- Rollback (down):
--   DROP TABLE IF EXISTS public.app_stufen_entscheider;
--   ALTER TABLE public.approvals DROP COLUMN IF EXISTS ausgaenge,
--     DROP COLUMN IF EXISTS ausgang, DROP COLUMN IF EXISTS stufe_entscheider;
--   ALTER TABLE flow_runs DROP COLUMN IF EXISTS ausgang;

ALTER TABLE public.approvals ADD COLUMN IF NOT EXISTS ausgaenge JSONB DEFAULT NULL;
ALTER TABLE public.approvals ADD COLUMN IF NOT EXISTS ausgang TEXT DEFAULT NULL;
ALTER TABLE public.approvals ADD COLUMN IF NOT EXISTS stufe_entscheider JSONB DEFAULT NULL;

COMMENT ON COLUMN public.approvals.ausgaenge IS
  'Benannte Ausgaenge einer Weiche [{name, bezeichnung}], 2 bis 5; NULL = Freigabe ja/nein. Migration 220.';
COMMENT ON COLUMN public.approvals.ausgang IS
  'Der gewaehlte Ausgang (name aus ausgaenge), gesetzt beim Bestaetigen. Migration 220.';
COMMENT ON COLUMN public.approvals.stufe_entscheider IS
  'Abschrift des Entscheiders der Stufe beim Anlegen: {konto} oder {rolle}. Migration 220.';

-- `flow_runs` steht je nach Vorgeschichte in `arasul` oder `public`
-- (Migration 185): unqualifiziert, ueber den Suchpfad, wie der Code sie liest.
ALTER TABLE flow_runs ADD COLUMN IF NOT EXISTS ausgang TEXT DEFAULT NULL;
COMMENT ON COLUMN flow_runs.ausgang IS
  'Der zuletzt gewaehlte Ausgang einer Weiche dieses Laufs; NULL = keine Weiche. Migration 220.';

CREATE TABLE IF NOT EXISTS public.app_stufen_entscheider (
  app_id       TEXT        NOT NULL REFERENCES public.apps(id) ON DELETE CASCADE,
  stufe        TEXT        NOT NULL,
  -- Genau eines von beiden. Geht der Mensch, geht die Zeile mit: die Stufe
  -- faellt dann auf „jeder im Kreis" zurueck, statt bei niemandem zu liegen.
  user_id      BIGINT      REFERENCES public.admin_users(id) ON DELETE CASCADE,
  rolle        TEXT,
  gesetzt_von  BIGINT      REFERENCES public.admin_users(id) ON DELETE SET NULL,
  gesetzt_am   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (app_id, stufe),
  CONSTRAINT app_stufen_entscheider_eines_chk
    CHECK ((user_id IS NULL) <> (rolle IS NULL)),
  CONSTRAINT app_stufen_entscheider_rolle_chk
    CHECK (rolle IS NULL OR rolle IN ('admin'))
);

COMMENT ON TABLE public.app_stufen_entscheider IS
  'Entscheider je App und Freigabestufe: nur diese Person oder Rolle entscheidet. Migration 220.';
