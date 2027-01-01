/**
 * Alles löschen vor der Weitergabe (J81), Oberfläche: kein Auslöser ohne
 * Übersicht, keiner ohne Name, Passwort UND Haken, und nach dem Start die
 * Kennung im Store, an der `App.tsx` den Bericht zeigt.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Weitergabe } from '../daten/Weitergabe';
import { useWeitergabeStore } from '@/stores/weitergabeStore';

const get = vi.fn();
const post = vi.fn();
const api = { get, post };
vi.mock('@/hooks/useApi', () => ({ useApi: () => api }));

let lokal = true;
vi.mock('../kizugang/useKiZugang', () => ({
  useKiLage: () => ({ laedt: false, lokal, zugang: null }),
}));

const UEBERSICHT = {
  geraetename: 'orin-vorfuehrer',
  geht: ['Firmenordner mit allen Dateien'],
  bleibt: ['Kopien auf Datenträgern und am Ziel außer Haus'],
  moeglich: true,
  grund: null,
};

beforeEach(() => {
  lokal = true;
  get.mockReset().mockResolvedValue(UEBERSICHT);
  post.mockReset().mockResolvedValue({ kennung: 'k'.repeat(64) });
  useWeitergabeStore.setState({ kennung: null });
});

async function oeffne() {
  const nutzer = userEvent.setup();
  render(<Weitergabe />);
  expect(screen.queryByRole('button', { name: /endgültig löschen/i })).not.toBeInTheDocument();
  await nutzer.click(screen.getByRole('button', { name: /Zeigen, was gelöscht wird/i }));
  return nutzer;
}

test('der Auslöser braucht Name, Passwort und Haken', async () => {
  const nutzer = await oeffne();
  const knopf = await screen.findByRole('button', { name: /endgültig löschen/i });
  expect(screen.getByText('Firmenordner mit allen Dateien')).toBeInTheDocument();
  expect(screen.getByText(/am Ziel außer Haus/)).toBeInTheDocument();
  expect(screen.getByText(/Gelöscht heißt nicht überschrieben/)).toBeInTheDocument();

  await nutzer.type(screen.getByLabelText(/Gerätenamen eintippen/i), 'orin-vorfuehrer');
  expect(knopf).toBeDisabled();
  await nutzer.type(screen.getByLabelText('Ihr Passwort'), 'geheim');
  expect(knopf).toBeDisabled();
  await nutzer.click(screen.getByRole('checkbox', { name: /Wiederherstellungscode/i }));
  expect(knopf).toBeEnabled();

  await nutzer.click(knopf);
  expect(post).toHaveBeenCalledWith('/werksreset/weitergabe', {
    bestaetigung: 'orin-vorfuehrer',
    passwort: 'geheim',
    kopienVerstanden: true,
    modelleLoeschen: false,
  });
  await waitFor(() => expect(useWeitergabeStore.getState().kennung).toBe('k'.repeat(64)));
});

test('nach einer Ablehnung läuft nichts, und das Passwort ist neu zu tippen', async () => {
  post.mockRejectedValue(new Error('Passwort stimmt nicht'));
  const nutzer = await oeffne();
  await nutzer.type(await screen.findByLabelText(/Gerätenamen eintippen/i), 'orin-vorfuehrer');
  await nutzer.type(screen.getByLabelText('Ihr Passwort'), 'falsch');
  await nutzer.click(screen.getByRole('checkbox', { name: /Wiederherstellungscode/i }));
  await nutzer.click(screen.getByRole('button', { name: /endgültig löschen/i }));
  await waitFor(() => expect(screen.getByLabelText('Ihr Passwort')).toHaveValue(''));
  expect(useWeitergabeStore.getState().kennung).toBeNull();
});

test('geht der Weg hier nicht, steht der Befehl da und kein Auslöser', async () => {
  get.mockResolvedValue({ ...UEBERSICHT, moeglich: false, grund: 'Am Gerät selbst löschen.' });
  await oeffne();
  expect(await screen.findByText('Am Gerät selbst löschen.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /endgültig löschen/i })).not.toBeInTheDocument();
});

test('ohne lokale KI fragt der Weg nicht nach Modellen', async () => {
  lokal = false;
  await oeffne();
  await screen.findByRole('button', { name: /endgültig löschen/i });
  expect(screen.queryByRole('checkbox', { name: /Modelle/i })).not.toBeInTheDocument();
});
