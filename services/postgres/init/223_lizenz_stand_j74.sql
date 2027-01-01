-- 223_lizenz_stand_j74.sql -- welche Lizenz dieses Geraet zuletzt trug (J74)
--
-- Nach Ablauf und Nachfrist steht das Geraet nur zum Lesen bereit (J63). Das
-- haengt am Vertrag und nicht daran, ob die Lizenzdatei noch da liegt oder zum
-- Geraet passt: deshalb steht die Laufzeit hier, neben den Daten, um die es geht.
--
-- WANN SIE GILT, steht im Backend (`services/app/lizenzStand.js` und
-- `licenseService.js`): nur, wenn keine gueltige Lizenz am Geraet liegt. Ein
-- Geraet, das nie ein Abo trug, hat keine Zeile und bleibt, wie es ist.
--
-- EINE ZEILE: `id` ist immer 1. Nichts Geheimes, nur Firma und Laufzeit.
--
-- Idempotent. Rueckweg:
--   DROP TABLE IF EXISTS public.lizenz_stand;

CREATE TABLE IF NOT EXISTS public.lizenz_stand (
  id            SMALLINT     PRIMARY KEY DEFAULT 1,
  art           TEXT         NOT NULL,
  firma         TEXT,
  gilt_ab       TEXT,
  gilt_bis      TIMESTAMPTZ  NOT NULL,
  geaendert_am  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CONSTRAINT lizenz_stand_eine_zeile CHECK (id = 1),
  CONSTRAINT lizenz_stand_art CHECK (art IN ('abo', 'lizenz'))
);

COMMENT ON TABLE public.lizenz_stand IS
  'Die zuletzt am Geraet gueltige Lizenz (J74), hoechstens eine Zeile. Zaehlt nur ohne gueltige Lizenzdatei.';
COMMENT ON COLUMN public.lizenz_stand.gilt_ab IS
  'issued_at der Lizenz, unveraendert, nur fuer die Anzeige.';
COMMENT ON COLUMN public.lizenz_stand.gilt_bis IS
  'expires_at der Lizenz, ohne Nachfrist.';
