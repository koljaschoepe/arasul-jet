/**
 * Die Schlüssel für das Ara-Kit (J83), Oberfläche: der aus der Einrichtung fällt
 * auf, widerrufen wird erst nach einer Rückfrage, ersetzt nur, was jemand wählt,
 * und den Klartext gibt es genau einmal.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { KitSchluessel } from '../KitSchluessel';

const api = { get: vi.fn(), post: vi.fn(), del: vi.fn() };
vi.mock('@/hooks/useApi', () => ({ useApi: () => api }));
const toast = { success: vi.fn(), error: vi.fn() };
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => toast }));

const EINRICHTUNG = {
  id: 1,
  praefix: 'aras_1111111',
  name: 'Ara-Kit (Erstinstallation)',
  bereiche: ['app:deploy'],
  fuer_kit: true,
  herkunft: 'einrichtung',
  konto: 'admin',
  angelegt_am: '2026-12-01T10:00:00Z',
  zuletzt_benutzt_am: null,
  laeuft_ab_am: null,
};
const MELDUNGEN = {
  ...EINRICHTUNG,
  id: 2,
  praefix: 'aras_2222222',
  name: 'Werkstatt',
  bereiche: ['feedback:agent'],
  herkunft: 'geraet',
  zuletzt_benutzt_am: '2026-12-24T09:30:00Z',
};
const KLARTEXT = 'aras_0123456789abcdef0123456789abcdef';

const zeige = async (liste: unknown[]) => {
  api.get.mockResolvedValue({ data: liste });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <KitSchluessel />
    </QueryClientProvider>
  );
  await waitFor(() => expect(api.get).toHaveBeenCalledWith('/kit-schluessel', expect.anything()));
  return userEvent.setup();
};

beforeEach(() => vi.clearAllMocks());

describe('Schlüssel für das Ara-Kit', () => {
  it('zeigt jeden mit Herkunft und letzter Nutzung, den aus der Einrichtung als Hinweis', async () => {
    await zeige([EINRICHTUNG, MELDUNGEN]);
    const erster = await screen.findByTestId('kit-schluessel-1');
    expect(erster).toHaveTextContent('bei der Einrichtung entstanden');
    expect(erster).toHaveTextContent('noch nie benutzt');
    expect(erster).toHaveTextContent('läuft nicht ab');
    const zweiter = screen.getByTestId('kit-schluessel-2');
    expect(zweiter).toHaveTextContent('Rückmeldungen lesen');
    expect(zweiter).toHaveTextContent('am Gerät angelegt');
    expect(zweiter).toHaveTextContent(/zuletzt benutzt 24\.12\.2026/);
    expect(screen.getByTestId('kit-schluessel-einrichtung')).toBeInTheDocument();
  });

  it('ohne ihn kein Hinweis, ohne Schlüssel ein Satz', async () => {
    await zeige([MELDUNGEN]);
    await screen.findByTestId('kit-schluessel-2');
    expect(screen.queryByTestId('kit-schluessel-einrichtung')).not.toBeInTheDocument();
  });

  it('zeigt auch einen ohne Bereich des Kits, getrennt und zum Widerrufen', async () => {
    const nutzer = await zeige([
      { ...EINRICHTUNG, id: 3, name: 'Automatik', bereiche: ['flow:run'], fuer_kit: false },
    ]);
    const uebrige = await screen.findByTestId('kit-schluessel-uebrige');
    expect(within(uebrige).getByTestId('kit-schluessel-3')).toHaveTextContent('flow:run');
    expect(screen.queryByTestId('kit-schluessel-liste')).not.toBeInTheDocument();
    // Ersetzen kann ihn ein Schlüssel für das Kit nicht.
    await nutzer.click(screen.getByTestId('kit-schluessel-neu'));
    expect(screen.queryByTestId('kit-schluessel-ersetzen')).not.toBeInTheDocument();
  });

  it('widerruft erst nach der Rückfrage', async () => {
    api.del.mockResolvedValue({});
    const nutzer = await zeige([EINRICHTUNG]);
    await nutzer.click(await screen.findByTestId('kit-schluessel-widerrufen-1'));
    await nutzer.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Abbrechen' })
    );
    expect(api.del).not.toHaveBeenCalled();
    await nutzer.click(screen.getByTestId('kit-schluessel-widerrufen-1'));
    await nutzer.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Widerrufen' })
    );
    expect(api.del).toHaveBeenCalledWith('/kit-schluessel/1');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
  });

  it('ein neuer bietet an, den alten zu ersetzen; ohne Wahl bleibt er', async () => {
    api.post.mockResolvedValue({ data: { name: 'Neu', schluessel: KLARTEXT, ersetzt: null } });
    const nutzer = await zeige([EINRICHTUNG, MELDUNGEN]);
    await nutzer.click(await screen.findByTestId('kit-schluessel-neu'));
    expect(screen.getByTestId('kit-schluessel-anlegen')).toBeDisabled();
    await nutzer.type(screen.getByLabelText('Name'), 'Neu');
    // Nur was denselben Zweck hat, steht zur Wahl.
    const wahl = screen.getByTestId('kit-schluessel-ersetzen');
    expect(wahl).toHaveTextContent('Ara-Kit (Erstinstallation)');
    expect(wahl).not.toHaveTextContent('Werkstatt');
    expect(screen.getByLabelText('Nein, alle bisherigen gelten weiter')).toBeChecked();
    await nutzer.click(screen.getByTestId('kit-schluessel-anlegen'));
    expect(api.post).toHaveBeenCalledWith('/kit-schluessel', {
      name: 'Neu',
      bereich: 'app:deploy',
    });
  });

  it('„Ersetzen“ am Hinweis wählt den aus der Einrichtung, der Klartext steht einmal da', async () => {
    api.post.mockResolvedValue({
      data: { name: 'Neu', schluessel: KLARTEXT, ersetzt: { name: EINRICHTUNG.name } },
    });
    const nutzer = await zeige([EINRICHTUNG]);
    await nutzer.click(await screen.findByTestId('kit-schluessel-einrichtung-ersetzen'));
    await nutzer.type(screen.getByLabelText('Name'), 'Neu');
    expect(screen.getByTestId('kit-schluessel-anlegen')).toHaveTextContent('Anlegen und ersetzen');
    await nutzer.click(screen.getByTestId('kit-schluessel-anlegen'));
    expect(api.post).toHaveBeenCalledWith('/kit-schluessel', {
      name: 'Neu',
      bereich: 'app:deploy',
      ersetzt: 1,
    });
    expect(await screen.findByTestId('kit-schluessel-wert')).toHaveTextContent(KLARTEXT);
    expect(screen.getByTestId('kit-schluessel-ersetzt')).toBeInTheDocument();
    await nutzer.keyboard('{Escape}');
    expect(screen.getByTestId('kit-schluessel-wert')).toBeInTheDocument();
    await nutzer.click(screen.getByTestId('kit-schluessel-fertig'));
    expect(screen.queryByText(KLARTEXT)).not.toBeInTheDocument();
  });
});
