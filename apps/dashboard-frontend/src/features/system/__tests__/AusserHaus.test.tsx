/**
 * Das Ziel außer Haus in der Oberfläche (J76): in Schritten eintragen, den
 * Ausfall sehen, den Code einmal wegschließen, und vom Ziel zurückholen.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AusserHaus } from '../sicherung/AusserHaus';
import { Zurueckholen } from '../sicherung/Zurueckholen';
import type { ZielZustand } from '../sicherung/useSicherung';

const apiMock = { get: vi.fn(), post: vi.fn(), put: vi.fn() };
vi.mock('@/hooks/useApi', () => ({ useApi: () => apiMock }));

const ZIEL: ZielZustand = {
  eingerichtet: true,
  ziel: { art: 'sftp', host: 'ablage.example.de', port: 22, benutzer: 'firma' },
  status: 'ok',
  letzte: { zeitpunkt: '2026-12-31T02:10:00Z', stand: null, dauerSekunden: 30 },
  staende: 9,
  fehler: null,
  veraltet: false,
  schluesselVerwahrt: true,
};

function zeige(ziel: ZielZustand, was = <AusserHaus />) {
  apiMock.get.mockImplementation(async (pfad: string) =>
    pfad === '/backup/status' ? { data: { ausserhalb: {}, ziel } } : { data: [] }
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>{was}</QueryClientProvider>);
}
const tippe = (id: string, value: string) =>
  fireEvent.change(screen.getByTestId(id), { target: { value } });

beforeEach(() => vi.clearAllMocks());

describe('Ziel außer Haus', () => {
  it('trägt ein SFTP-Ziel in Schritten ein: Fingerabdruck, Verbindung, Passwort', async () => {
    zeige({ eingerichtet: false });
    expect(await screen.findByTestId('ziel-keins')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('ziel-einrichten'));
    expect(screen.getByTestId('ziel-absenden')).toBeDisabled();
    tippe('ziel-host', 'ablage.example.de');
    tippe('ziel-benutzer', 'firma');
    tippe('ziel-zugangswort', 'geheim');

    apiMock.post.mockResolvedValueOnce({
      data: {
        erfolg: false,
        art: 'hostschluessel_bestaetigen',
        text: 'Vergleichen',
        fingerabdruck: 'SHA256:abc',
      },
    });
    fireEvent.click(screen.getByTestId('ziel-absenden'));
    expect(await screen.findByTestId('ziel-fingerabdruck')).toHaveTextContent('SHA256:abc');
    expect(screen.getByTestId('ziel-absenden')).toBeDisabled();

    apiMock.post.mockResolvedValueOnce({ data: { erfolg: true, staende: 0 } });
    fireEvent.click(screen.getByTestId('ziel-fingerabdruck-stimmt'));
    await screen.findByTestId('ziel-verbindung-steht');
    expect(apiMock.post.mock.calls[1]?.[1].ziel.fingerabdruck).toBe('SHA256:abc');

    tippe('ziel-passwort', 'mein-passwort');
    apiMock.put.mockResolvedValueOnce({ data: { wartet: false } });
    fireEvent.click(screen.getByTestId('ziel-absenden'));
    await waitFor(() => expect(apiMock.put).toHaveBeenCalled());
    expect(apiMock.put.mock.calls[0]?.[1]).toMatchObject({
      passwort: 'mein-passwort',
      ziel: { art: 'sftp', port: 22, passwort: 'geheim', fingerabdruck: 'SHA256:abc' },
    });
  });

  it('zeigt Stände eines anderen Schlüssels am Ziel, ohne Löschknopf (J87)', async () => {
    const ordner = 'arasul-sicherung/staende-00112233445566aa';
    zeige({
      ...ZIEL,
      fremde: {
        geprueft: '2027-01-02T02:00:00Z',
        liste: [
          {
            ordner,
            anzahl: 2,
            bytes: 2048,
            aeltester: '2026-06-01T00:00:00Z',
            neuester: '2026-09-26T00:00:00Z',
          },
        ],
      },
    });
    const hinweis = await screen.findByTestId('ziel-fremde');
    expect(hinweis).toHaveTextContent(ordner);
    // Die Überschrift hat eine Zeile; am Handy passen etwa 40 Zeichen hinein (J89).
    const titel = hinweis.querySelector('[data-slot="alert-title"]')?.textContent ?? '';
    expect(titel).toBe('Stände mit anderem Schlüssel');
    expect(hinweis).toHaveTextContent('in 2 Ständen');
    expect(hinweis.querySelector('button')).toBeNull();
  });

  it('ohne solche Stände steht dort nichts (J87)', async () => {
    zeige({ ...ZIEL, fremde: { geprueft: '2027-01-02T02:00:00Z', liste: [] } });
    await screen.findByTestId('ziel-aendern');
    expect(screen.queryByTestId('ziel-fremde')).toBeNull();
  });

  it('eine geänderte Angabe verlangt eine neue Prüfung', async () => {
    zeige({ eingerichtet: false });
    fireEvent.click(await screen.findByTestId('ziel-einrichten'));
    tippe('ziel-host', 'a.example.de');
    tippe('ziel-benutzer', 'firma');
    tippe('ziel-zugangswort', 'geheim');
    apiMock.post.mockResolvedValueOnce({ data: { erfolg: true, staende: 0 } });
    fireEvent.click(screen.getByTestId('ziel-absenden'));
    await screen.findByTestId('ziel-verbindung-steht');
    tippe('ziel-host', 'b.example.de');
    expect(screen.queryByTestId('ziel-verbindung-steht')).toBeNull();
    expect(screen.queryByTestId('ziel-passwort')).toBeNull();
  });

  it('zeigt Ziel, letzte Übertragung und den Fehler', async () => {
    zeige({
      ...ZIEL,
      status: 'fehler',
      fehler: { art: 'voll', text: 'Am Ziel ist kein Platz mehr.', zeitpunkt: 'x', seit: 'x' },
    });
    expect(await screen.findByTestId('ziel-fehler')).toHaveTextContent('kein Platz mehr');
    expect(screen.getByText('ablage.example.de')).toBeInTheDocument();
    expect(screen.getByText(/31\.12\.2026/)).toBeInTheDocument();
  });

  it('der Code: mit Passwort, und fertig erst mit dem Haken', async () => {
    zeige({ ...ZIEL, schluesselVerwahrt: false });
    fireEvent.click(await screen.findByTestId('ziel-schluessel-zeigen'));
    tippe('ziel-eigenes-passwort', 'mein-passwort');
    apiMock.post.mockResolvedValueOnce({ data: { code: 'ABCD-EFGH' } });
    fireEvent.click(screen.getByTestId('ziel-passwort-absenden'));
    expect(await screen.findByTestId('ziel-code')).toHaveTextContent('ABCD-EFGH');
    expect(screen.getByTestId('ziel-code-verwahrt')).toBeDisabled();
    fireEvent.click(screen.getByTestId('ziel-code-haken'));
    apiMock.post.mockResolvedValueOnce({ data: { erfolg: true } });
    fireEvent.click(screen.getByTestId('ziel-code-verwahrt'));
    await waitFor(() =>
      expect(apiMock.post.mock.calls[1]?.[0]).toBe('/backup/ziel/schluessel/bestaetigt')
    );
  });

  it('unbekannte Stände am Ziel: es wartet auf eine Entscheidung', async () => {
    zeige({ ...ZIEL, status: 'wartet', letzte: null });
    await screen.findByTestId('ziel-wartet');
    expect(screen.getByTestId('ziel-uebertragen')).toBeDisabled();
    apiMock.post.mockResolvedValueOnce({ data: { angestossen: true } });
    fireEvent.click(screen.getByTestId('ziel-fortsetzen'));
    await waitFor(() =>
      expect(apiMock.post.mock.calls[0]?.slice(0, 2)).toEqual([
        '/backup/ziel/uebertragen',
        { fortsetzen: true },
      ])
    );
  });

  it('leerer Server: Stände am Ziel mit dem Code, dann das ganze Gerät', async () => {
    zeige(ZIEL, <Zurueckholen />);
    fireEvent.click(await screen.findByTestId('zurueck-quelle-ziel'));
    expect(screen.queryByTestId('zurueck-quelle-extern')).toBeNull();
    fireEvent.click(screen.getByTestId('zurueck-code-oeffnen'));
    tippe('zurueck-code', 'ABCD-EFGH');
    const id = 'a'.repeat(64);
    apiMock.post.mockResolvedValueOnce({
      data: [
        {
          id,
          zeitpunkt: '2026-12-30T01:00:00Z',
          vorher: false,
          fuer: null,
          geschrieben: null,
          inhaltBekannt: true,
          apps: [],
          appDatenbanken: [],
          bereiche: [],
        },
      ],
    });
    fireEvent.click(screen.getByTestId('zurueck-ziel-lesen-knopf'));
    fireEvent.click(screen.getByTestId('zurueck-was-geraet'));
    fireEvent.click(await screen.findByTestId('zurueck-stand-aaaaaaaa'));
    fireEvent.click(screen.getByTestId('zurueck-weiter'));
    tippe('zurueck-wort', 'wiederherstellen');
    tippe('zurueck-passwort', 'p');
    apiMock.post.mockResolvedValueOnce({ data: { erfolg: true, apps: [] } });
    fireEvent.click(screen.getByTestId('zurueck-absenden'));
    await waitFor(() => expect(apiMock.post).toHaveBeenCalledTimes(2));
    expect(apiMock.post.mock.calls[1]?.[1]).toMatchObject({
      quelle: 'ziel',
      wiederherstellungscode: 'ABCD-EFGH',
    });
  });
});
