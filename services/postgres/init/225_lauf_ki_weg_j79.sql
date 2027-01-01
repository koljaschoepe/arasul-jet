-- 225_lauf_ki_weg_j79.sql -- Ein Lauf merkt sich, wo er rechnet (J79)
--
-- Ein Lauf kann tagelang auf eine Freigabe warten. Traegt ein Administrator in
-- der Zeit einen KI-Anbieter ein, gilt das fuer neue Laeufe; ein wartender geht
-- nicht von selbst dorthin. Dafuer steht am Lauf, wo er begonnen hat:
--
--   {"ort": "lokal",  "modell": "gemma4:e4b"}            an diesem Geraet
--   {"ort": "extern", "server": "https://ki.example"}    bei diesem Anbieter
--   {"ort": "ohne"}                                      er brauchte keine KI
--   NULL                                                 nicht festgehalten
--
-- Geschrieben beim Start (`runStore.merkeKiWeg`), gelesen bei der Wiederaufnahme
-- (`services/llm/modellWeg.waehleWeiter`). Kein Schluessel, kein Inhalt.
--
-- Rollback (down):
--   ALTER TABLE flow_runs DROP COLUMN IF EXISTS ki_weg;

-- `flow_runs` steht je nach Vorgeschichte in `arasul` oder `public`
-- (Migration 185): unqualifiziert, ueber den Suchpfad, wie der Code sie liest.
ALTER TABLE flow_runs ADD COLUMN IF NOT EXISTS ki_weg JSONB DEFAULT NULL;
COMMENT ON COLUMN flow_runs.ki_weg IS
  'Wo der Lauf rechnet, festgehalten beim Start: ort (lokal, extern, ohne), dazu modell oder server; NULL = nicht festgehalten, dann geht er an keinen Anbieter. Migration 225.';

-- Laeufe, die beim Update schon warten. Ein Anbieter wird nur nachgetragen, wenn
-- belegt ist, dass der Lauf bei ihm begann; sonst bleibt NULL.

-- 1. Der Anbieter stand schon am Flow: er geht jeder anderen Wahl vor.
UPDATE flow_runs r
   SET ki_weg = jsonb_build_object('ort', 'extern', 'server',
         regexp_replace(
           regexp_replace(substring(lower(e.extern_basis_url) from '^https?://[^/?#]+'),
                          '^(https://.*):443$', '\1'),
           '^(http://.*):80$', '\1'))
  FROM public.flow_settings e
 WHERE r.status = 'wartend' AND r.fortsetzung IS NOT NULL AND r.ki_weg IS NULL
   AND e.app_id = r.app_id AND e.flow_name = r.flow_name
   AND e.extern_anbieter IS NOT NULL
   AND e.geaendert_am < r.created_at;

-- 2. Der Zugang des Geraets stand schon da, und es hatte nie lokale KI: mit ihr
--    haette der Zugang geruht. Ein Modell in der Tabelle heisst, es gab sie.
UPDATE flow_runs r
   SET ki_weg = jsonb_build_object('ort', 'extern', 'server',
         regexp_replace(
           regexp_replace(substring(lower(z.basis_url) from '^https?://[^/?#]+'),
                          '^(https://.*):443$', '\1'),
           '^(http://.*):80$', '\1'))
  FROM public.ki_zugang z
 WHERE r.status = 'wartend' AND r.fortsetzung IS NOT NULL AND r.ki_weg IS NULL
   AND z.geaendert_am < r.created_at
   AND NOT EXISTS (SELECT 1 FROM public.llm_installed_models);
