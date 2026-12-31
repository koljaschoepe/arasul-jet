-- 222_ki_zugang_j67.sql -- ein externer KI-Zugang fuer das ganze Geraet (J67)
--
-- Seit J66 laeuft Arasul auch ohne lokale KI. Bis hierher liess sich ein
-- externes Modell nur je Flow eintragen (`flow_settings.extern_*`); alles, was
-- eine App sonst fragt (`llm/chat`, `document/extract-structured`), kannte nur
-- Modelle am Geraet. Diese Tabelle haelt EINEN Zugang fuer das Geraet.
--
-- WANN ER GILT, steht nicht hier, sondern an einer Stelle im Backend
-- (`services/llm/modellWeg.js`): nur auf einem Geraet OHNE lokale KI. Ein
-- Geraet mit lokaler KI benutzt ihn nie, auch nicht, wenn sie ausfaellt.
--
-- EINE ZEILE: `id` ist immer 1. Der Schluessel liegt als AES-256-GCM-Blob
-- (`utils/tokenCrypto.js`), nie im Klartext; `endet_auf` sind die letzten vier
-- Zeichen fuer die Anzeige. Dieselbe Zusage wie bei `flow_settings` (173).
--
-- Nicht `arasul.externe_modell_anbieter` (153): dort steht je Anbieter ein
-- Schluessel ohne Adresse und ohne Modell, aus der Zeit des Chats.
--
-- Idempotent. Rueckweg:
--   DROP TABLE IF EXISTS public.ki_zugang;

CREATE TABLE IF NOT EXISTS public.ki_zugang (
  id            SMALLINT     PRIMARY KEY DEFAULT 1,
  name          TEXT         NOT NULL,
  basis_url     TEXT         NOT NULL,
  schluessel    BYTEA,
  endet_auf     VARCHAR(8),
  modell_text   TEXT         NOT NULL,
  modell_bild   TEXT,
  gleichzeitig  SMALLINT     NOT NULL DEFAULT 4,
  geaendert_am  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  geaendert_von BIGINT       REFERENCES public.admin_users(id) ON DELETE SET NULL,
  CONSTRAINT ki_zugang_eine_zeile CHECK (id = 1),
  CONSTRAINT ki_zugang_gleichzeitig CHECK (gleichzeitig BETWEEN 1 AND 32)
);

COMMENT ON TABLE public.ki_zugang IS
  'Der externe KI-Zugang des Geraets (J67), hoechstens eine Zeile. Gilt nur ohne lokale KI.';
COMMENT ON COLUMN public.ki_zugang.basis_url IS
  'OpenAI-kompatible Adresse ohne /chat/completions.';
COMMENT ON COLUMN public.ki_zugang.schluessel IS
  'AES-256-GCM-Blob (IV || AuthTag || Ciphertext), via utils/tokenCrypto.js. Niemals Klartext.';
COMMENT ON COLUMN public.ki_zugang.modell_bild IS
  'Modell fuer Bilder beim Anbieter; NULL = keines eingetragen, Bilder werden abgewiesen.';
COMMENT ON COLUMN public.ki_zugang.gleichzeitig IS
  'Wie viele Anfragen zugleich an den Anbieter gehen; weitere warten.';
