/** Der zweite Faktor in den Einstellungen (J75): einrichten, Codes, ausschalten. */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMockApi } from '../../../__tests__/helpers/renderWithProviders';

const mockApi = createMockApi();
vi.mock('../../../hooks/useApi', () => ({
  useApi: () => mockApi,
  default: () => mockApi,
}));

const checkAuth = vi.fn();
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ checkAuth }) }));

import { ZweiterFaktor } from '../ZweiterFaktor';

const GEHEIMNIS = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
const CODES = ['aaaa-bbbb-cccc-dddd', 'eeee-ffff-gggg-hhhh'];

let stand = {
  aktiv: false,
  aktivSeit: null as string | null,
  codesUebrig: 0,
  firmenordner: true,
  pflicht: false,
};

function zeige() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ZweiterFaktor />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  stand = { aktiv: false, aktivSeit: null, codesUebrig: 0, firmenordner: true, pflicht: false };
  vi.mocked(mockApi.get).mockImplementation(() => Promise.resolve({ data: stand }));
});

const an = () => {
  stand = { ...stand, aktiv: true, aktivSeit: '2027-01-01T08:00:00Z', codesUebrig: 9 };
};

it('richtet ein: Passwort, QR-Code und Geheimnis, erster Code, Wiederherstellungscodes', async () => {
  const user = userEvent.setup();
  vi.mocked(mockApi.post).mockImplementation((weg: string) => {
    if (weg.endsWith('/einrichten')) {
      return Promise.resolve({
        data: { geheimnis: GEHEIMNIS, adresse: `otpauth://totp/Arasul:x?secret=${GEHEIMNIS}` },
      });
    }
    an();
    return Promise.resolve({ data: { codes: CODES } });
  });
  zeige();

  await user.type(await screen.findByLabelText('Ihr Passwort'), 'geheim');
  await user.click(screen.getByRole('button', { name: 'Einrichten' }));
  expect(await screen.findByTestId('zweiter-faktor-qr')).toBeInTheDocument();
  expect(screen.getByTestId('zweiter-faktor-geheimnis')).toHaveTextContent('GEZD GNBV');

  await user.type(screen.getByLabelText('Code aus der App'), '123456');
  await user.click(screen.getByRole('button', { name: 'Einschalten' }));
  expect(await screen.findByTestId('zweiter-faktor-codes')).toHaveTextContent(CODES[1]!);
  expect(mockApi.post).toHaveBeenLastCalledWith(
    '/auth/zweiter-faktor/aktivieren',
    { einmalcode: '123456' },
    expect.anything()
  );

  await user.click(screen.getByTestId('zweiter-faktor-fertig'));
  expect(await screen.findByTestId('zweiter-faktor-an')).toBeInTheDocument();
  expect(screen.queryByText(CODES[0]!)).not.toBeInTheDocument();
});

it('sagt, wenn der Code nicht stimmt, und lässt den QR-Code stehen', async () => {
  const user = userEvent.setup();
  vi.mocked(mockApi.post)
    .mockResolvedValueOnce({ data: { geheimnis: GEHEIMNIS, adresse: 'otpauth://totp/x' } })
    .mockRejectedValueOnce(
      Object.assign(new Error('Der Code stimmt nicht oder wurde schon benutzt.'), { status: 403 })
    );
  zeige();
  await user.type(await screen.findByLabelText('Ihr Passwort'), 'geheim');
  await user.click(screen.getByRole('button', { name: 'Einrichten' }));
  await user.type(await screen.findByLabelText('Code aus der App'), '000000');
  await user.click(screen.getByRole('button', { name: 'Einschalten' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/Code stimmt nicht/);
  expect(screen.getByTestId('zweiter-faktor-qr')).toBeInTheDocument();
});

it('schaltet mit Passwort und Code aus', async () => {
  const user = userEvent.setup();
  an();
  vi.mocked(mockApi.post).mockImplementation(() => {
    stand = { ...stand, aktiv: false };
    return Promise.resolve({ data: { aktiv: false } });
  });
  zeige();
  await user.click(await screen.findByTestId('zweiter-faktor-aus'));
  const knopf = screen.getByRole('button', { name: 'Ausschalten' });
  expect(knopf).toBeDisabled();
  await user.type(screen.getByLabelText('Ihr Passwort'), 'geheim');
  await user.type(screen.getByLabelText('Code aus der App'), '123456');
  await user.click(knopf);
  expect(await screen.findByRole('button', { name: 'Einrichten' })).toBeInTheDocument();
  expect(mockApi.post).toHaveBeenCalledWith(
    '/auth/zweiter-faktor/aus',
    { passwort: 'geheim', einmalcode: '123456' },
    expect.anything()
  );
});

it('zeigt das Ordner-Passwort einmal, und ohne Firmenordner gar nicht', async () => {
  const user = userEvent.setup();
  an();
  vi.mocked(mockApi.post).mockResolvedValue({ data: { passwort: 'nur-fuer-den-ordner' } });
  const { unmount } = zeige();
  await user.click(await screen.findByTestId('zweiter-faktor-ordner-passwort'));
  await user.type(screen.getByLabelText('Ihr Passwort'), 'geheim');
  await user.type(screen.getByLabelText('Code aus der App'), '123456');
  await user.click(screen.getByRole('button', { name: 'Passwort erzeugen' }));
  expect(await screen.findByTestId('zweiter-faktor-ordnerpasswort')).toHaveTextContent(
    'nur-fuer-den-ordner'
  );
  unmount();

  stand = { ...stand, firmenordner: false };
  zeige();
  await screen.findByTestId('zweiter-faktor-an');
  await waitFor(() =>
    expect(screen.queryByTestId('zweiter-faktor-ordner-passwort')).not.toBeInTheDocument()
  );
});

it('auf einem öffentlichen Gerät ist er Pflicht: Ausschalten führt zur Einrichtung (J71)', async () => {
  const user = userEvent.setup();
  an();
  stand = { ...stand, pflicht: true };
  vi.mocked(mockApi.post).mockResolvedValue({ data: { aktiv: false } });
  zeige();

  expect(await screen.findByText(/für Administratoren Pflicht/)).toBeInTheDocument();
  expect(screen.queryByText(/Freiwillig/)).not.toBeInTheDocument();
  await user.click(screen.getByTestId('zweiter-faktor-aus'));
  await user.type(screen.getByLabelText('Ihr Passwort'), 'geheim');
  await user.type(screen.getByLabelText('Code aus der App'), '123456');
  await user.click(screen.getByRole('button', { name: 'Ausschalten' }));
  await waitFor(() => expect(checkAuth).toHaveBeenCalled());
});
