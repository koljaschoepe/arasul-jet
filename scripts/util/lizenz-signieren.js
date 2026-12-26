#!/usr/bin/env node
/**
 * Signiert eine Lizenz fuer ein Arasul-Geraet (Auftrag J32, 23.09.2026).
 *
 * Das Gegenstueck zur Pruefseite in
 * `apps/dashboard-backend/src/services/app/licenseService.js`: dieselbe Form
 * (`base64(JSON-Nutzlast).base64(Signatur)`), dasselbe Verfahren (RSA-PSS
 * ueber sha256). Ohne Stripe, ohne Kauf, ohne Netz -- eine Lizenz ist eine
 * unterschriebene Zeile, und wer den privaten Schluessel hat, stellt sie aus.
 *
 * DER PRIVATE SCHLUESSEL BERUEHRT NIE DIE PLATTE. Er liegt in Bitwarden
 * (sichere Notiz `Arasul Lizenz privat`, Ordner Arasul, Inhalt die PEM-Datei
 * oder eine Zeile base64 davon) und liest sich am Mac des Inhabers mit
 * `geheim get "Arasul Lizenz privat" notiz` in den Speicher. Fehlt der
 * Eintrag dort, faellt das Werkzeug auf den macOS-Schluesselbund zurueck
 * (Konto `arasul`, Dienst `Arasul Lizenz privat`, J32). Ausgegeben wird er
 * nirgends. Wer anders arbeitet, reicht ihn ueber STDIN herein
 * (`--schluessel-stdin`) -- nie als Argument, denn Argumente stehen in `ps`
 * und in der Shell-Historie. Wie das Paar entsteht und wo es liegt:
 * `docs/ops/LIZENZ_SCHLUESSEL.md`.
 *
 * DAS ABO (J63, 30.11.2026): `--abo` stellt die Datei fuer das Abo aus --
 * Firma, Laufzeit, unbegrenzt Apps, Nutzer nach der Stufe, und PFLICHTGEMAESS
 * an das Geraet der Firma gebunden (`--geraet`); ohne Bindung lehnt das Geraet
 * eine Abo-Datei ab. Die Stufe (Beschluss 26.12.2026) nennt `--stufe`: `start`
 * bis 5 Nutzer, `team` bis 25, `firma` ohne Grenze. Ohne Angabe gilt `firma`,
 * wie auf der Website (`STUFE_OHNE_ANGABE`). Die Nutzlast ist dieselbe wie dort
 * (arasul-website, `lib/license.ts`). Die Laufzeit endet mit `--bis JJJJ-MM-TT` (Ende des bezahlten
 * Zeitraums, 23:59:59 UTC) oder nach `--tage`. Verlaengert wird, indem die
 * neue Datei vor dem Ablauf eingespielt wird: sie ersetzt die alte sofort.
 *
 * GEPRUEFT WIRD, BEVOR AUSGEGEBEN WIRD: die fertige Lizenz muss gegen
 * `config/public_license_key.pem` bestehen, den Schluessel, den jedes Geraet
 * traegt. Ein falscher privater Schluessel ergaebe sonst eine Zeile, die erst
 * beim Kunden mit "Signatur ungueltig" zurueckkommt.
 *
 * Aufruf:
 *   node scripts/util/lizenz-signieren.js --abo --kunde "Muster GmbH" \
 *     --stufe team --geraet <hardwareFingerprint> --bis 2027-12-31 --aus muster.arasul-lizenz
 *   node scripts/util/lizenz-signieren.js --kunde "Muster GmbH" \
 *     --stufe professional [--max-apps 5] [--max-konten 10] --tage 365 \
 *     [--geraet <hardwareFingerprint>] [--aus lizenz.key]
 *   Nur fuer Abnahmen: `--abgelaufen-seit <tage>` (eine schon abgelaufene Datei).
 *
 * Ohne `--aus` steht die Lizenz auf STDOUT (eine Zeile), alles andere auf
 * STDERR -- so laesst sie sich direkt in eine Variable lesen.
 * `--geraet` bindet die Lizenz an ein Geraet (`GET /api/license/fingerprint`);
 * ohne gilt sie auf jedem Geraet dieses Produkts.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const WURZEL = path.resolve(__dirname, '..', '..');
// Dieselbe Variable wie im Dienst: der Test misst das Werkzeug mit einem
// Wegwerf-Paar (`scripts/test/lizenz-signatur.js`, Abschnitt 6).
const OEFFENTLICH =
  process.env.LICENSE_PUBLIC_KEY_PATH || path.join(WURZEL, 'config/public_license_key.pem');
const STUFEN = ['professional', 'enterprise'];
/** Die Stufen des Abos und ihre Nutzergrenze, -1 heisst ohne Grenze. */
const ABO_STUFEN = { start: 5, team: 25, firma: -1 };
const SCHLUESSELBUND = { dienst: 'Arasul Lizenz privat', konto: 'arasul' };
const BITWARDEN_EINTRAG = 'Arasul Lizenz privat';

function abbruch(meldung) {
  process.stderr.write(`lizenz-signieren: ${meldung}\n`);
  process.exit(2);
}

function argumente(argv) {
  const a = { tage: 365, schluesselStdin: false };
  for (let i = 0; i < argv.length; i += 1) {
    const name = argv[i];
    const wert = () => {
      if (i + 1 >= argv.length) {
        abbruch(`${name} braucht einen Wert`);
      }
      i += 1;
      return argv[i];
    };
    switch (name) {
      case '--kunde':
        a.kunde = wert();
        break;
      case '--stufe':
        a.stufe = wert();
        break;
      case '--max-apps':
        a.maxApps = wert();
        break;
      case '--max-konten':
        a.maxUsers = wert();
        break;
      case '--tage':
        a.tage = wert();
        break;
      case '--bis':
        a.bis = wert();
        break;
      case '--abo':
        a.abo = true;
        break;
      case '--abgelaufen-seit':
        a.abgelaufenSeit = wert();
        break;
      case '--geraet':
        a.geraet = wert();
        break;
      case '--aus':
        a.aus = wert();
        break;
      case '--schluessel-stdin':
        a.schluesselStdin = true;
        break;
      case '-h':
      case '--hilfe':
        process.stderr.write(
          fs
            .readFileSync(__filename, 'utf8')
            .split('*/')[0]
            .replace(/^\/\*\*|^ \* ?/gm, '')
        );
        process.exit(0);
        break;
      default:
        abbruch(`unbekanntes Argument ${name} (--hilfe)`);
    }
  }
  if (!a.kunde) {
    abbruch('--kunde fehlt: eine Lizenz nennt, fuer wen sie gilt');
  }
  a.stufe = a.stufe ?? (a.abo ? 'firma' : 'professional');
  const erlaubt = a.abo ? Object.keys(ABO_STUFEN) : STUFEN;
  if (!erlaubt.includes(a.stufe)) {
    abbruch(`--stufe ${a.stufe} gibt es ${a.abo ? 'im Abo ' : ''}nicht (${erlaubt.join(', ')})`);
  }
  // Beide Grenzen duerfen in der Nutzlast stehen und muessen nicht (J35):
  // ohne sie gilt die Vorgabe der Stufe, und die ist fuer professional und
  // enterprise unbegrenzt.
  for (const [feld, schalter] of [
    ['maxApps', '--max-apps'],
    ['maxUsers', '--max-konten'],
  ]) {
    if (a[feld] === undefined) {
      continue;
    }
    const zahl = Number(a[feld]);
    if (!Number.isInteger(zahl) || (zahl < 1 && zahl !== -1)) {
      abbruch(`${schalter} ${a[feld]}: eine ganze Zahl ab 1, oder -1 fuer unbegrenzt`);
    }
    a[feld] = zahl;
  }
  if (a.abo) {
    // Das Abo gilt nur auf dem Geraet der Firma, die es bezahlt, und seine
    // Grenzen kommen allein aus der Stufe.
    if (!a.geraet) {
      abbruch('--abo braucht --geraet: eine Abo-Lizenz ohne Bindung lehnt das Geraet ab');
    }
    if (a.maxApps !== undefined || a.maxUsers !== undefined) {
      abbruch(
        '--abo nimmt die Grenzen aus --stufe (start, team, firma); --max-apps und --max-konten passen nicht'
      );
    }
    a.aboStufe = a.stufe;
    a.stufe = 'professional';
  }
  if (a.bis !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.bis) || Number.isNaN(Date.parse(`${a.bis}T23:59:59Z`))) {
      abbruch(`--bis ${a.bis}: ein Tag als JJJJ-MM-TT`);
    }
    a.bisDatum = new Date(`${a.bis}T23:59:59Z`);
    if (a.bisDatum <= new Date()) {
      abbruch(`--bis ${a.bis} liegt nicht in der Zukunft`);
    }
  }
  // NUR FUER ABNAHMEN (`scripts/test/abo-lizenz-abnahme.sh`): eine Datei,
  // die schon seit N Tagen abgelaufen ist, um Nachfrist und nur lesen am
  // echten Geraet zu messen. Sie schaltet nichts frei, was nicht ohnehin galt.
  if (a.abgelaufenSeit !== undefined) {
    const n = Number(a.abgelaufenSeit);
    if (!Number.isInteger(n) || n < 1 || a.bis !== undefined) {
      abbruch('--abgelaufen-seit: eine ganze Zahl ab 1, und nicht zusammen mit --bis');
    }
    a.bisDatum = new Date(Date.now() - n * 86400_000);
  }
  const tage = Number(a.tage);
  if (!Number.isInteger(tage) || tage < 1) {
    abbruch(`--tage ${a.tage}: eine ganze Zahl ab 1`);
  }
  a.tage = tage;
  if (a.geraet !== undefined && !/^[0-9a-f]{32}$/.test(a.geraet)) {
    abbruch('--geraet: 32 Hexzeichen, wie GET /api/license/fingerprint sie nennt');
  }
  return a;
}

// PEM oder eine Zeile base64 der PEM -- so liegt er im Schluesselbund.
function alsPem(roh) {
  const text = roh.trim();
  if (text.includes('-----BEGIN')) {
    return text;
  }
  const entpackt = Buffer.from(text, 'base64').toString('utf8');
  if (!entpackt.includes('-----BEGIN')) {
    abbruch('der private Schluessel ist weder PEM noch base64 einer PEM-Datei');
  }
  return entpackt;
}

// Bitwarden ueber `geheim` (das Werkzeug des Inhabers, liest den Tresor). Leer, wenn
// `geheim` fehlt oder der Eintrag nicht da ist -- dann der Schluesselbund.
function ausBitwarden() {
  try {
    const roh = execFileSync('geheim', ['get', BITWARDEN_EINTRAG, 'notiz'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return roh.trim() ? roh : null;
  } catch {
    return null;
  }
}

function privaterSchluessel(ausStdin) {
  let roh;
  if (ausStdin) {
    roh = fs.readFileSync(0, 'utf8');
  } else if (process.env.LIZENZ_OHNE_BITWARDEN !== '1' && (roh = ausBitwarden())) {
    process.stderr.write(`lizenz-signieren: Schluessel aus Bitwarden (${BITWARDEN_EINTRAG})\n`);
  } else {
    if (process.platform !== 'darwin') {
      abbruch('kein macOS-Schluesselbund hier; den Schluessel ueber --schluessel-stdin reichen');
    }
    try {
      roh = execFileSync(
        'security',
        ['find-generic-password', '-s', SCHLUESSELBUND.dienst, '-a', SCHLUESSELBUND.konto, '-w'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
      );
    } catch {
      abbruch(
        `im Schluesselbund steht kein Eintrag "${SCHLUESSELBUND.dienst}" (Konto ${SCHLUESSELBUND.konto})`
      );
    }
  }
  try {
    return crypto.createPrivateKey(alsPem(roh));
  } catch (e) {
    // Die Meldung von OpenSSL nennt den Schluessel nicht; sie darf durch.
    return abbruch(`der private Schluessel laedt nicht: ${e.message}`);
  }
}

function signiere(privat, nutzlast) {
  const buf = Buffer.from(JSON.stringify(nutzlast), 'utf8');
  const sig = crypto.sign('sha256', buf, {
    key: privat,
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
  });
  return { lizenz: `${buf.toString('base64')}.${sig.toString('base64')}`, buf, sig };
}

function main() {
  const a = argumente(process.argv.slice(2));
  const jetzt = new Date();
  const ende = a.bisDatum || new Date(jetzt.getTime() + a.tage * 86400_000);
  const beginn = ende < jetzt ? new Date(ende.getTime() - a.tage * 86400_000) : jetzt;
  const nutzlast = {
    ...(a.abo ? { art: 'abo' } : {}),
    customer: a.kunde,
    tier: a.stufe,
    issued_at: beginn.toISOString(),
    expires_at: ende.toISOString(),
  };
  if (a.abo) {
    nutzlast.maxApps = -1;
    nutzlast.maxUsers = ABO_STUFEN[a.aboStufe];
    nutzlast.stufe = a.aboStufe;
  }
  if (a.maxApps !== undefined) {
    nutzlast.maxApps = a.maxApps;
  }
  if (a.maxUsers !== undefined) {
    nutzlast.maxUsers = a.maxUsers;
  }
  if (a.geraet) {
    nutzlast.hardware_id = a.geraet;
  }

  const { lizenz, buf, sig } = signiere(privaterSchluessel(a.schluesselStdin), nutzlast);

  const besteht = crypto.verify(
    'sha256',
    buf,
    { key: fs.readFileSync(OEFFENTLICH, 'utf8'), padding: crypto.constants.RSA_PKCS1_PSS_PADDING },
    sig
  );
  if (!besteht) {
    abbruch(
      `die Lizenz besteht nicht gegen ${OEFFENTLICH} -- der private ` +
        'Schluessel gehoert nicht zu diesem Produkt. Nichts ausgegeben.'
    );
  }

  if (a.aus) {
    fs.writeFileSync(a.aus, `${lizenz}\n`, { mode: 0o600 });
  } else {
    process.stdout.write(`${lizenz}\n`);
  }
  process.stderr.write(
    `lizenz-signieren: ${a.abo ? `Abo ${a.aboStufe}, ` : ''}${nutzlast.tier}, ` +
      `maxApps ${nutzlast.maxApps ?? '(Vorgabe der Stufe)'}, ` +
      `maxUsers ${nutzlast.maxUsers ?? '(Vorgabe der Stufe)'}, ` +
      `fuer "${nutzlast.customer}", bis ${nutzlast.expires_at.slice(0, 10)}` +
      `${a.geraet ? `, gebunden an ${a.geraet}` : ', an kein Geraet gebunden'}` +
      `${a.aus ? ` -> ${a.aus}` : ''}\n`
  );
}

main();
