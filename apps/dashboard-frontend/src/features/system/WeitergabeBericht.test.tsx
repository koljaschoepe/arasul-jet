/**
 * Der Bericht nach dem Löschen vor der Weitergabe (J81). Teuer wäre hier nur
 * eines: „leer" zu sagen, ohne dass es gemessen ist.
 */
import { act, render, screen } from '@testing-library/react';
import { WeitergabeBericht } from './WeitergabeBericht';

const post = vi.fn();
const api = { post };
vi.mock('@/hooks/useApi', () => ({ useApi: () => api }));

const KENNUNG = 'a'.repeat(64);
const PUNKT = { ok: true, was: 'Firmenordner', gemessen: 'Dateien gelöscht: 12' };

beforeEach(() => {
  post.mockReset();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

const warte = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test('zeigt erst den Schritt, dann das Gemessene, und gibt dem Gerät Bescheid', async () => {
  post.mockResolvedValueOnce({
    status: 'laeuft',
    schritt: 'Das Gerät wird angehalten',
    punkte: [],
  });
  post.mockResolvedValueOnce({ status: 'fertig', schritt: '', punkte: [PUNKT] });
  post.mockResolvedValue({ ok: true });
  render(<WeitergabeBericht kennung={KENNUNG} />);
  await warte(0);
  expect(screen.getByText('Das Gerät wird angehalten')).toBeInTheDocument();
  expect(screen.queryByText('Das Gerät ist leer')).not.toBeInTheDocument();
  await warte(2000);
  expect(screen.getByText('Das Gerät ist leer')).toBeInTheDocument();
  expect(screen.getByText('Dateien gelöscht: 12')).toBeInTheDocument();
  expect(post).toHaveBeenLastCalledWith(
    '/werksreset/weitergabe/abgeholt',
    { kennung: KENNUNG },
    { showError: false }
  );
  await warte(20_000);
  expect(post).toHaveBeenCalledTimes(3);
});

test('ein Rest heißt nicht leer', async () => {
  post.mockResolvedValue({
    status: 'unvollstaendig',
    schritt: '',
    punkte: [PUNKT, { ok: false, was: 'Zertifikate und ihre Schlüssel', gemessen: 'noch da: x' }],
  });
  render(<WeitergabeBericht kennung={KENNUNG} />);
  await warte(0);
  expect(screen.getByText('Nicht alles ist gelöscht')).toBeInTheDocument();
  expect(screen.getByText(/Geben Sie das Gerät so nicht weiter/)).toBeInTheDocument();
  expect(screen.getByLabelText('Noch da')).toBeInTheDocument();
});

test('reißt die Verbindung ab, behauptet die Seite nichts', async () => {
  post.mockRejectedValue(new Error('weg'));
  render(<WeitergabeBericht kennung={KENNUNG} />);
  await warte(61_000);
  expect(screen.getByText(/WEITERGABE-BERICHT\.txt/)).toBeInTheDocument();
  expect(screen.queryByText('Das Gerät ist leer')).not.toBeInTheDocument();
});
