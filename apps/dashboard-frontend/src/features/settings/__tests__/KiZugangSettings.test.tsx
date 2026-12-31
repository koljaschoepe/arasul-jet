/**
 * Seite „KI-Zugang" (J68): der Satz, an wen Inhalte gehen, und was mit dem
 * Schlüssel geschieht. Behalten, entfernen und ersetzen sind drei verschiedene
 * Wünsche an das Gerät; verwechselt man sie, rechnet es mit dem falschen.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { KiZugangSettings } from '../KiZugangSettings';
import { andererServer, serverVon } from '../kizugang/useKiZugang';

const api = { get: vi.fn(), post: vi.fn(), put: vi.fn(), del: vi.fn() };
vi.mock('@/hooks/useApi', () => ({ useApi: () => api }));
vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }),
}));

const ZUGANG = {
  name: 'Beispiel KI',
  basis_url: 'https://ki.example.com/v1',
  modell_text: 'text-1',
  modell_bild: null,
  gleichzeitig: 4,
  endet_auf: 'wxyz',
  schluessel_hinterlegt: true,
};

function zeige(zugang: typeof ZUGANG | null) {
  api.get.mockResolvedValue({ data: { zugang, lokale_ki: false } });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <KiZugangSettings />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.put.mockResolvedValue({});
  api.del.mockResolvedValue({});
  api.post.mockResolvedValue({
    data: { ok: true, geprueft: [{ modell: 'text-1', ok: true, fehler: null, dauer_ms: 5 }] },
  });
});

test('ohne Zugang: der Satz sagt es, nach dem Speichern wird gleich geprüft', async () => {
  const nutzer = userEvent.setup();
  zeige(null);
  expect(await screen.findByTestId('ki-zugang-satz')).toHaveTextContent(
    'Kein KI-Modell eingerichtet'
  );
  expect(screen.getByTestId('ki-zugang-speichern')).toBeDisabled();
  await nutzer.type(screen.getByLabelText('Name des Anbieters'), 'Beispiel KI');
  await nutzer.type(screen.getByLabelText(/^Adresse/), 'https://ki.example.com/v1');
  await nutzer.type(screen.getByLabelText('Schlüssel'), 'geheim-1');
  await nutzer.type(screen.getByLabelText('Modell für Text'), 'text-1');
  expect(screen.getByTestId('ki-zugang-vorschau')).toHaveTextContent(
    'gehen Inhalte aus Apps und Flows an „Beispiel KI“ (ki.example.com)'
  );
  await nutzer.click(screen.getByTestId('ki-zugang-speichern'));
  expect(api.put).toHaveBeenCalledWith('/ki-zugang', {
    name: 'Beispiel KI',
    basis_url: 'https://ki.example.com/v1',
    modell_text: 'text-1',
    modell_bild: null,
    gleichzeitig: 4,
    schluessel: 'geheim-1',
  });
  await waitFor(() =>
    expect(api.post).toHaveBeenCalledWith('/ki-zugang/pruefen', undefined, expect.anything())
  );
});

test('mit Zugang: der Satz nennt Anbieter und Server, die Prüfung zeigt den Fehler', async () => {
  const nutzer = userEvent.setup();
  api.post.mockResolvedValue({
    data: {
      ok: false,
      geprueft: [{ modell: 'text-1', ok: false, fehler: 'Schlüssel abgelehnt.', dauer_ms: 5 }],
    },
  });
  zeige(ZUGANG);
  expect(await screen.findByText(/gehen an „Beispiel KI“ \(ki\.example\.com\)/)).toBeVisible();
  expect(screen.getByTestId('ki-zugang-ohne-bild')).toBeInTheDocument();
  await nutzer.click(screen.getByTestId('ki-zugang-pruefen'));
  const ergebnis = await screen.findByTestId('ki-zugang-pruefung');
  expect(ergebnis).toHaveAttribute('data-ok', 'false');
  expect(ergebnis).toHaveTextContent('Schlüssel abgelehnt.');
});

test('derselbe Server: ohne neue Angabe bleibt der Schlüssel, das Feld fehlt im Aufruf', async () => {
  const nutzer = userEvent.setup();
  zeige(ZUGANG);
  await nutzer.click(await screen.findByTestId('ki-zugang-bearbeiten'));
  expect(screen.getByText(/Hinterlegt, endet auf wxyz/)).toBeInTheDocument();
  await nutzer.click(screen.getByTestId('ki-zugang-speichern'));
  expect(api.put.mock.calls[0]?.[1]).not.toHaveProperty('schluessel');
});

test('ein anderer Server: der alte Schlüssel gilt nicht, leer heißt ausdrücklich keiner', async () => {
  const nutzer = userEvent.setup();
  zeige(ZUGANG);
  await nutzer.click(await screen.findByTestId('ki-zugang-bearbeiten'));
  const adresse = screen.getByLabelText(/^Adresse/);
  await nutzer.clear(adresse);
  await nutzer.type(adresse, 'http://10.0.0.5:8000/v1');
  expect(screen.getByText(/zeigt auf einen anderen Server/)).toBeInTheDocument();
  expect(screen.getByTestId('ki-zugang-http')).toBeInTheDocument();
  await nutzer.click(screen.getByTestId('ki-zugang-speichern'));
  expect(api.put.mock.calls[0]?.[1]).toMatchObject({ schluessel: null });
});

test('Entfernen fragt vorher', async () => {
  const nutzer = userEvent.setup();
  zeige(ZUGANG);
  await nutzer.click(await screen.findByTestId('ki-zugang-entfernen'));
  expect(api.del).not.toHaveBeenCalled();
  expect(await screen.findByText('KI-Zugang entfernen?')).toBeInTheDocument();
  const knoepfe = screen.getAllByRole('button', { name: 'Entfernen' });
  await nutzer.click(knoepfe[knoepfe.length - 1]!);
  expect(api.del).toHaveBeenCalledWith('/ki-zugang');
});

test('Server einer Adresse und Umzug', () => {
  expect(serverVon(' https://a.example/v1 ')).toBe('a.example');
  expect(serverVon('a.example')).toBeNull();
  expect(andererServer('https://a.example/v1', 'https://a.example/v2')).toBe(false);
  expect(andererServer('https://a.example/v1', 'https://b.example/v1')).toBe(true);
  expect(andererServer('https://a.example/v1', 'http://a.example/v1')).toBe(true);
  expect(andererServer(undefined, 'https://b.example/v1')).toBe(false);
});
