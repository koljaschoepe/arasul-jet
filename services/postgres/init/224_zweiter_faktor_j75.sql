-- 224_zweiter_faktor_j75.sql -- zweiter Faktor und Fehlversuche je Herkunft (J75)
--
-- `zweiter_faktor`: hoechstens eine Zeile je Mensch. Ohne Zeile, oder solange
-- `aktiv_seit` leer ist, fragt die Anmeldung keinen Code. Das Geheimnis liegt
-- als AES-256-GCM-Blob (`utils/tokenCrypto.js`), wie bei `ki_zugang` (222).
-- `letzter_zaehler` ist der Zeitschritt (RFC 6238) des zuletzt angenommenen
-- Codes: nur ein spaeterer gilt, also jeder Code einmal.
--
-- `zweiter_faktor_codes`: die Wiederherstellungscodes, nur als SHA-256. Sie
-- sind Zufall mit 79 Bit, kein Passwort. Ein benutzter Code faellt weg.
--
-- `anmelde_sperren`: Fehlversuche je Konto UND Herkunft (Adresse oder bekannter
-- Browser), siehe `services/auth/anmeldeSchutz.js`. Die Spalten
-- `login_attempts` und `locked_until` an `admin_users` bleiben stehen: eine
-- aeltere Fassung, auf die ein Geraet zurueckgeht, rechnet noch mit ihnen.
--
-- `firmenordner_nutzer.passwort_davor_moeglich`: das letzte Setzen im Dienst
-- ging nicht, dort gilt womoeglich noch das Passwort davor. Wird nachgeholt,
-- wenn das Passwort der Anmeldung dort nicht gelten soll (`trenneUebrige`).
-- Bestand: wer nicht gespiegelt ist und einen offenen Vermerk traegt.
--
-- Idempotent. Rueckweg:
--   DROP TABLE IF EXISTS public.zweiter_faktor_codes, public.zweiter_faktor,
--     public.anmelde_sperren;
--   ALTER TABLE public.firmenordner_nutzer DROP COLUMN IF EXISTS passwort_davor_moeglich;

CREATE TABLE IF NOT EXISTS public.zweiter_faktor (
  user_id          BIGINT       PRIMARY KEY REFERENCES public.admin_users(id) ON DELETE CASCADE,
  geheimnis        BYTEA        NOT NULL,
  aktiv_seit       TIMESTAMPTZ,
  letzter_zaehler  BIGINT       NOT NULL DEFAULT 0,
  angelegt_am      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.zweiter_faktor_codes (
  user_id     BIGINT  NOT NULL REFERENCES public.zweiter_faktor(user_id) ON DELETE CASCADE,
  pruefsumme  TEXT    NOT NULL,
  PRIMARY KEY (user_id, pruefsumme)
);

CREATE TABLE IF NOT EXISTS public.anmelde_sperren (
  konto         TEXT         NOT NULL,
  herkunft      TEXT         NOT NULL,
  fehlversuche  INTEGER      NOT NULL DEFAULT 1,
  zuletzt       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  PRIMARY KEY (konto, herkunft)
);

CREATE INDEX IF NOT EXISTS idx_anmelde_sperren_zuletzt ON public.anmelde_sperren(zuletzt);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'firmenordner_nutzer'
       AND column_name = 'passwort_davor_moeglich'
  ) THEN
    ALTER TABLE public.firmenordner_nutzer
      ADD COLUMN passwort_davor_moeglich BOOLEAN NOT NULL DEFAULT false;
    UPDATE public.firmenordner_nutzer SET passwort_davor_moeglich = true
     WHERE NOT passwort_gespiegelt AND abgleich_offen IS NOT NULL;
  END IF;
END $$;

COMMENT ON COLUMN public.firmenordner_nutzer.passwort_davor_moeglich IS
  'Das letzte Setzen im Dienst ging nicht; dort gilt womoeglich noch das Passwort davor.';
COMMENT ON TABLE public.zweiter_faktor IS
  'Der zweite Faktor je Mensch (J75). Aktiv erst, wenn aktiv_seit gesetzt ist.';
COMMENT ON COLUMN public.zweiter_faktor.geheimnis IS
  'AES-256-GCM-Blob (IV || AuthTag || Ciphertext), via utils/tokenCrypto.js. Niemals Klartext.';
COMMENT ON COLUMN public.zweiter_faktor.letzter_zaehler IS
  'Zeitschritt des zuletzt angenommenen Codes; nur ein spaeterer gilt.';
COMMENT ON TABLE public.zweiter_faktor_codes IS
  'Wiederherstellungscodes als SHA-256, je einmal gueltig; benutzte fallen weg.';
COMMENT ON TABLE public.anmelde_sperren IS
  'Fehlversuche der Anmeldung je Konto und Herkunft (J75); nach einem Tag weggeraeumt.';
