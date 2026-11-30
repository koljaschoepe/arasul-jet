/**
 * Die Schale am Handy (J60, Klickentwurf 8): Menü oben links, Plus oben
 * rechts, kein Dock, kein Knopf „Freigaben warten“ oben. Am Rechner bleibt
 * es beim Vogel und beim Dock (`Schale.test.tsx`).
 */
import { render, screen, fireEvent, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SchalenKopf } from '../SchalenKopf';
import { MenueBlatt } from '../MenueBlatt';
import { useWorkspaceStore } from '@/stores/workspaceStore';

vi.mock('@/contexts/AuthContext', () => import('@/__tests__/helpers/authMock'));
import { angemeldet } from '@/__tests__/helpers/authMock';

const get = vi.fn();
vi.mock('@/hooks/useApi', () => ({
  useApi: () => ({ get, put: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() }),
}));

const APPS = [
  {
    id: 'angebote',
    name: 'Angebote',
    beschreibung: null,
    abteilung: 'Vertrieb',
    live: { version: '1.0.0', pfad: '/apps/angebote/' },
    test: null,
  },
  {
    id: 'neu',
    name: 'Neue App',
    beschreibung: null,
    live: null,
    test: { version: '0.1.0', pfad: '/apps/neu/test/' },
  },
];

const echt = window.matchMedia;
function schmal(ja: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: ja,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function huelle(kinder: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>{kinder}</QueryClientProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  schmal(true);
  get.mockReset();
  get.mockImplementation(async (pfad: string) => {
    if (pfad === '/apps/meine') return { data: APPS };
    if (pfad === '/freigabe-anfragen') return { data: [{ id: 1 }, { id: 2 }, { id: 3 }] };
    return { data: [] };
  });
  angemeldet({ role: 'mitarbeiter', username: 'mia' });
  useWorkspaceStore.setState({
    ansicht: { type: 'dashboard' },
    neuOffen: false,
    menueOffen: false,
    leistenSlot: null,
  });
});
afterEach(() => {
  window.matchMedia = echt;
});

describe('Glasleiste am Handy', () => {
  it('auf Start: links das Menü, rechts Rückmeldung, Suche und Plus, kein Vogel', () => {
    huelle(<SchalenKopf />);
    expect(screen.queryByTestId('schale-vogel')).not.toBeInTheDocument();
    expect(screen.getByTestId('schale-menue')).toHaveAccessibleName('Menü: alle Apps und Seiten');
    expect(screen.getByTestId('rueckmeldung-knopf-schale')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('schale-plus'));
    expect(useWorkspaceStore.getState().neuOffen).toBe(true);
    fireEvent.click(screen.getByTestId('schale-menue'));
    expect(useWorkspaceStore.getState().menueOffen).toBe(true);
  });

  it('in einer App: der Zurück-Pfeil statt des Menüs, der Titel nicht doppelt', () => {
    useWorkspaceStore.setState({
      ansicht: { type: 'app', appId: 'angebote', stand: 'live', title: 'Angebote' },
    });
    huelle(<SchalenKopf />);
    expect(screen.queryByTestId('schale-menue')).not.toBeInTheDocument();
    expect(screen.queryByTestId('schale-titel')).not.toBeInTheDocument();
    // In einer App gehört die Rückmeldung dem Rahmen, nicht der Schale.
    expect(screen.queryByTestId('rueckmeldung-knopf-schale')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('schale-zurueck'));
    expect(useWorkspaceStore.getState().ansicht.type).toBe('dashboard');
  });

  it('am Rechner kein Plus und kein Menü in der Leiste', () => {
    schmal(false);
    huelle(<SchalenKopf />);
    expect(screen.getByTestId('schale-vogel')).toBeInTheDocument();
    expect(screen.queryByTestId('schale-plus')).not.toBeInTheDocument();
    expect(screen.queryByTestId('schale-menue')).not.toBeInTheDocument();
  });
});

describe('Menü am Handy', () => {
  it('nennt Seiten und Apps gruppiert, mit offenen Freigaben, Abteilung und Test', async () => {
    useWorkspaceStore.setState({ menueOffen: true });
    huelle(<MenueBlatt />);
    const blatt = screen.getByTestId('menue-blatt');
    expect(within(blatt).getByText('Seiten')).toBeInTheDocument();
    expect(await within(blatt).findByText('3 offen')).toBeInTheDocument();
    expect(await within(blatt).findByText('Vertrieb')).toBeInTheDocument();
    expect(within(blatt).getByText('Test')).toBeInTheDocument();
    // Verwaltung nur für Admins.
    expect(within(blatt).queryByTestId('menue-verwaltung')).not.toBeInTheDocument();
  });

  it('ein Eintrag öffnet die App und schließt das Blatt', async () => {
    useWorkspaceStore.setState({ menueOffen: true });
    huelle(<MenueBlatt />);
    fireEvent.click(await screen.findByTestId('menue-app-angebote'));
    expect(useWorkspaceStore.getState().ansicht).toMatchObject({ type: 'app', appId: 'angebote' });
    expect(useWorkspaceStore.getState().menueOffen).toBe(false);
  });

  it('„Rückmeldung geben“ schließt das Blatt und stößt das Formular an', async () => {
    vi.useFakeTimers();
    useWorkspaceStore.setState({ menueOffen: true, rueckmeldungAnstoss: 0 });
    huelle(<MenueBlatt />);
    fireEvent.click(screen.getByTestId('menue-rueckmeldung'));
    expect(useWorkspaceStore.getState().menueOffen).toBe(false);
    vi.advanceTimersByTime(300);
    expect(useWorkspaceStore.getState().rueckmeldungAnstoss).toBe(1);
    vi.useRealTimers();
  });

  it('dem Admin auch die Verwaltung', () => {
    angemeldet({ role: 'admin', username: 'ada' });
    useWorkspaceStore.setState({ menueOffen: true });
    huelle(<MenueBlatt />);
    expect(screen.getByTestId('menue-verwaltung')).toBeInTheDocument();
  });
});
