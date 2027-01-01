/** Einmalcodes gegen die Pruefwerte aus RFC 6238, Anhang B (SHA-1), und die Herkunft (J75). */
const totp = require('../../src/utils/totp');
const { herkunftVonAdresse } = require('../../src/services/auth/anmeldeSchutz');

// Das Geheimnis des Anhangs, "12345678901234567890", als Base32.
const RFC = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

describe('TOTP (RFC 6238)', () => {
  test.each([
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130'],
  ])('Sekunde %i', (sekunde, acht) => {
    // Der Anhang nennt acht Ziffern; sechs sind deren Ende.
    expect(totp.codeFuer(RFC, totp.zaehlerJetzt(sekunde * 1000))).toBe(acht.slice(-6));
  });

  test('Base32 stimmt mit dem Anhang ueberein, ein Geheimnis hat 160 Bit', () => {
    expect(totp.base32(Buffer.from('12345678901234567890'))).toBe(RFC);
    expect(totp.neuesGeheimnis()).toMatch(/^[A-Z2-7]{32}$/);
  });

  test('ein Schritt Abweichung gilt, zwei nicht, und ein benutzter nie wieder', () => {
    const jetzt = 1234567890 * 1000;
    const z = totp.zaehlerJetzt(jetzt);
    expect(totp.findeZaehler(RFC, totp.codeFuer(RFC, z - 1), { jetzt })).toBe(z - 1);
    expect(totp.findeZaehler(RFC, totp.codeFuer(RFC, z + 1), { jetzt })).toBe(z + 1);
    expect(totp.findeZaehler(RFC, totp.codeFuer(RFC, z - 2), { jetzt })).toBeNull();
    // `pg` liefert BIGINT als Zeichenkette.
    expect(totp.findeZaehler(RFC, totp.codeFuer(RFC, z), { jetzt, letzter: String(z) })).toBeNull();
    expect(totp.findeZaehler(RFC, '', { jetzt })).toBeNull();
  });

  test('die Adresse fuer den QR-Code', () => {
    expect(
      totp.otpauthAdresse({ geheimnis: RFC, konto: 'a b@firma.de', aussteller: 'Arasul' })
    ).toBe(
      `otpauth://totp/Arasul:a%20b%40firma.de?secret=${RFC}&issuer=Arasul&algorithm=SHA1&digits=6&period=30`
    );
  });
});

describe('Herkunft einer Adresse', () => {
  test.each([
    ['192.0.2.1', 'ip:192.0.2.1'],
    ['::ffff:192.0.2.1', 'ip:192.0.2.1'],
    ['2001:db8:1:2:3:4:5:6', 'ip:2001:db8:1:2::/64'],
    ['2001:DB8:1:2::9', 'ip:2001:db8:1:2::/64'],
    ['2001:db8::9', 'ip:2001:db8:0:0::/64'],
    ['fe80::1%eth0', 'ip:fe80:0:0:0::/64'],
    ['::1', 'ip:0:0:0:0::/64'],
    [undefined, 'ip:unbekannt'],
  ])('%s', (adresse, soll) => {
    expect(herkunftVonAdresse(adresse)).toBe(soll);
  });
});
