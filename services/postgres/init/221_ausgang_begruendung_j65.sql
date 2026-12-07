-- 221_ausgang_begruendung_j65.sql -- Begruendung zum gewaehlten Ausgang (J65, Kontrakt 17)
--
-- Fund aus den Fremdtests 11 und 12 (K35): wer eine Weiche entscheidet, will
-- sagen, WARUM er „Labor" und nicht „Praxis" gewaehlt hat; ein Nein gibt es in
-- der Weiche nicht. Die Begruendung steht an der Anfrage (`approvals.begruendung`,
-- die Spalte gibt es seit dem Ablehnen) und jetzt auch am Lauf, damit die App
-- sie mit dem Ausgang an EINER Stelle liest.
--
-- Rollback (down):
--   ALTER TABLE flow_runs DROP COLUMN IF EXISTS ausgang_begruendung;

-- `flow_runs` steht je nach Vorgeschichte in `arasul` oder `public`
-- (Migration 185): unqualifiziert, ueber den Suchpfad, wie der Code sie liest.
ALTER TABLE flow_runs ADD COLUMN IF NOT EXISTS ausgang_begruendung TEXT DEFAULT NULL;
COMMENT ON COLUMN flow_runs.ausgang_begruendung IS
  'Die Begruendung, die zum zuletzt gewaehlten Ausgang mitkam (freiwillig); NULL = keine. Migration 221.';
