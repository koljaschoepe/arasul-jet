/**
 * Läuft die Sitzung, in der ich gerade sitze, über den Fernzugriff?
 * (Plan 023 J5)
 *
 * Der Schalter „Fernzugriff" kappt beim Ausschalten Tailscale. Sitzt der Nutzer gerade über Tailscale
 * auf dem Gerät, kappt er damit die Leitung unter sich selbst weg: die Seite
 * ist danach nicht mehr erreichbar, und wieder heran kommt er nur noch im
 * lokalen Netz. Das darf man tun, aber man muss es wissen.
 *
 * Entschieden wird an der Adresse, die im Browser steht — die einzige Angabe,
 * die wirklich sagt, worüber diese Sitzung läuft. Der Server weiß es nicht
 * besser: hinter Traefik sieht er nur die interne Adresse.
 */

/** Woran ein Tailnet-Name zu erkennen ist, unabhängig vom eigenen Tailnet. */
const TAILNET_ENDUNG = '.ts.net';

export interface FernzugriffAdresse {
  /** Der MagicDNS-Name, etwa `arasul.tailnetname.ts.net`. */
  dnsName?: string | null;
  /** Die Tailscale-IP, etwa `100.64.1.2`. */
  ip?: string | null;
}

/**
 * @param aktuellerHost `window.location.hostname`
 * @param status Was der Fernzugriff über sich selbst weiß
 * @returns true, wenn diese Sitzung über den Fernzugriff läuft
 */
export function sitzungLaeuftUeberFernzugriff(
  aktuellerHost: string,
  status: FernzugriffAdresse | null | undefined
): boolean {
  const host = String(aktuellerHost || '')
    .trim()
    .toLowerCase()
    // Eine IPv6-Adresse steht in der URL in eckigen Klammern.
    .replace(/^\[|\]$/g, '');
  if (!host) {
    return false;
  }

  // Jeder Name im Tailnet zählt, auch ein anderer als der gemeldete: der
  // Nutzer kann über einen Alias oder ein zweites Gerät hereinkommen.
  if (host.endsWith(TAILNET_ENDUNG)) {
    return true;
  }

  const dns = String(status?.dnsName || '')
    .trim()
    .toLowerCase()
    .replace(/\.$/, '');
  if (dns && (host === dns || host === dns.split('.')[0])) {
    return true;
  }

  const ip = String(status?.ip || '').trim();
  if (ip && host === ip) {
    return true;
  }

  // 100.64.0.0/10 ist der Bereich, aus dem Tailscale seine Adressen vergibt.
  // Auch ohne gemeldete IP ist eine Adresse daraus ein Fernzugriff.
  const teile = host.split('.');
  if (teile.length === 4 && teile.every(t => /^\d{1,3}$/.test(t))) {
    const [a, b] = teile.map(Number);
    if (a === 100 && b !== undefined && b >= 64 && b <= 127) {
      return true;
    }
  }

  return false;
}

/** Wer das Gerät erreicht; `null` auf einem Gerät von vor 0.11.0. */
export type Zugang = 'firmennetz' | 'privat' | 'oeffentlich' | null;

/**
 * Der Satz, der vor dem Trennen erscheint. Auf einem Server mit privatem Netz
 * gibt es kein Firmennetz als Rückfall: ist Tailscale das einzige private Netz,
 * bleibt nur der Weg über den Server selbst.
 */
export function trennFrage(
  ueberFernzugriff: boolean,
  zugang: Zugang = null
): {
  title: string;
  message: string;
  confirmText: string;
} {
  if (zugang === 'privat') {
    return {
      title: ueberFernzugriff
        ? 'Fernzugriff ausschalten und diese Sitzung verlieren?'
        : 'Fernzugriff ausschalten?',
      message:
        'Dieses Gerät ist nur im privaten Netz erreichbar. Ist Tailscale das einzige, ' +
        'erreicht es danach niemand mehr, und einschalten geht nur noch auf dem Server ' +
        'selbst, mit „sudo tailscale up“.',
      confirmText: ueberFernzugriff ? 'Trotzdem ausschalten' : 'Ausschalten',
    };
  }
  if (ueberFernzugriff) {
    return {
      title: 'Fernzugriff ausschalten und diese Sitzung verlieren?',
      message:
        'Sie sind gerade ÜBER den Fernzugriff angemeldet. Danach ist diese Seite ' +
        'nicht mehr erreichbar, und Sie kommen nur noch im Firmennetz an das ' +
        'Gerät. Einschalten geht dann nur dort.',
      confirmText: 'Trotzdem ausschalten',
    };
  }
  return {
    title: 'Fernzugriff ausschalten?',
    message:
      'Das Gerät ist danach von unterwegs nicht mehr erreichbar. Im Firmennetz ' +
      'bleibt alles, wie es ist, und einschalten geht jederzeit.',
    confirmText: 'Ausschalten',
  };
}
