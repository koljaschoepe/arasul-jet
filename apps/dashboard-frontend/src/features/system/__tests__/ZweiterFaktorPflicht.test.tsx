/** Öffentliches Gerät: erst der zweite Faktor, dann die Shell (J71). */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMockApi } from '../../../__tests__/helpers/renderWithProviders';

const mockApi = createMockApi();
vi.mock('../../../hooks/useApi', () => ({
  useApi: () => mockApi,
  default: () => mockApi,
}));

import ZweiterFaktorPflicht from '../ZweiterFaktorPflicht';
import { EinrichtungGesperrt } from '../CreateAdmin';

it('führt durch die Einrichtung und erst nach dem Sichern der Codes weiter', async () => {
  const user = userEvent.setup();
  const onFertig = vi.fn();
  const onAbmelden = vi.fn();
  vi.mocked(mockApi.post).mockImplementation((weg: string) =>
    Promise.resolve({
      data: weg.endsWith('/einrichten')
        ? { geheimnis: 'GEZDGNBV', adresse: 'otpauth://totp/Arasul:x?secret=GEZDGNBV' }
        : { codes: ['aaaa-bbbb-cccc-dddd'] },
    })
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ZweiterFaktorPflicht onFertig={onFertig} onAbmelden={onAbmelden} />
    </QueryClientProvider>
  );

  await user.click(screen.getByRole('button', { name: 'Abmelden' }));
  expect(onAbmelden).toHaveBeenCalledTimes(1);

  await user.type(screen.getByLabelText('Ihr Passwort'), 'geheim');
  await user.click(screen.getByRole('button', { name: 'Einrichten' }));
  await user.type(await screen.findByLabelText('Code aus der App'), '123456');
  await user.click(screen.getByRole('button', { name: 'Einschalten' }));
  expect(await screen.findByText('aaaa-bbbb-cccc-dddd')).toBeInTheDocument();
  expect(onFertig).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Abmelden' })).not.toBeInTheDocument();

  await user.click(screen.getByTestId('zweiter-faktor-fertig'));
  expect(onFertig).toHaveBeenCalledTimes(1);
});

it('bietet auf einem öffentlichen Gerät kein Formular für das erste Konto', () => {
  render(<EinrichtungGesperrt />);
  expect(screen.getByText('./arasul zugang privat')).toBeInTheDocument();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
