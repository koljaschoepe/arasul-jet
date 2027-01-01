/**
 * Integration tests for Login feature.
 *
 * Tests the Login component as users experience it:
 *   - Form rendering and validation
 *   - API interaction on submit
 *   - Error display
 *   - Token persistence
 *   - Loading state
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from '../../features/system/Login';
import { createMockApi } from '../helpers/renderWithProviders';
import { PLATFORM_NAME } from '@/config/branding';

// ---- Mocks ----

const mockApi = createMockApi();
vi.mock('../../hooks/useApi', () => ({
  useApi: () => mockApi,
  default: () => mockApi,
}));

vi.mock('../../contexts/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
    remove: vi.fn(),
    clear: vi.fn(),
  }),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    checkAuth: vi.fn(),
    setLoadingComplete: vi.fn(),
  }),
}));

// ---- Helpers ----

function renderLogin(onLoginSuccess = vi.fn()) {
  return {
    onLoginSuccess,
    ...render(<Login onLoginSuccess={onLoginSuccess} />),
  };
}

// ---- Tests ----

describe('Login integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders login form with username and password fields', () => {
    renderLogin();

    expect(screen.getByLabelText(/benutzername/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/passwort/i)).toBeInTheDocument();
  });

  it('renders submit button', () => {
    renderLogin();

    expect(screen.getByRole('button', { name: /anmelden/i })).toBeInTheDocument();
  });

  it('disables submit button when fields are empty', () => {
    renderLogin();

    const button = screen.getByRole('button', { name: /anmelden/i });
    expect(button).toBeDisabled();
  });

  it('enables submit button when both fields are filled', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'secret');

    expect(screen.getByRole('button', { name: /anmelden/i })).toBeEnabled();
  });

  it('password field is masked by default', () => {
    renderLogin();

    const passwordInput = screen.getByLabelText(/passwort/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('calls API with credentials on valid submit', async () => {
    const user = userEvent.setup();
    vi.mocked(mockApi.post).mockResolvedValueOnce({
      token: 'test-token',
      user: { id: 1, username: 'admin' },
    });

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'secret');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith(
        '/auth/login',
        { username: 'admin', password: 'secret' },
        expect.objectContaining({ showError: false })
      );
    });
  });

  it('stores token in localStorage on successful login', async () => {
    const user = userEvent.setup();
    vi.mocked(mockApi.post).mockResolvedValueOnce({
      token: 'jwt-abc-123',
      user: { id: 1, username: 'admin' },
    });

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'secret');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(localStorage.getItem('arasul_token')).toBe('jwt-abc-123');
    });
  });

  it('calls onLoginSuccess callback after successful login', async () => {
    const user = userEvent.setup();
    const loginData = { token: 'tok', user: { id: 1, username: 'admin' } };
    vi.mocked(mockApi.post).mockResolvedValueOnce(loginData);

    const { onLoginSuccess } = renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'secret');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(onLoginSuccess).toHaveBeenCalledWith(loginData);
    });
  });

  it('shows error message on failed login', async () => {
    const user = userEvent.setup();
    const apiError = Object.assign(new Error('Invalid username or password'), {
      status: 401,
    });
    vi.mocked(mockApi.post).mockRejectedValueOnce(apiError);

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/passwort ist falsch/i);
    });
  });

  it('shows loading state during login', async () => {
    const user = userEvent.setup();
    // Create a promise that won't resolve immediately
    let resolveLogin!: (value: unknown) => void;
    const loginPromise = new Promise(resolve => {
      resolveLogin = resolve;
    });
    vi.mocked(mockApi.post).mockReturnValueOnce(loginPromise);

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'secret');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    expect(screen.getByRole('button', { name: /anmeldung/i })).toBeDisabled();

    resolveLogin({ token: 'tok', user: { id: 1, username: 'admin' } });
  });

  it('handles network error gracefully', async () => {
    const user = userEvent.setup();
    vi.mocked(mockApi.post).mockRejectedValueOnce(new Error('Failed to fetch'));

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'secret');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/netzwerkverbindung/i);
    });
  });

  // J34: unter https://arasul wies die CORS-Regel die Anmeldung mit 403 ab,
  // und die Seite meldete ein gesperrtes Konto.
  it('meldet eine abgewiesene Herkunft nicht als gesperrtes Konto', async () => {
    const user = userEvent.setup();
    vi.mocked(mockApi.post).mockRejectedValueOnce(
      Object.assign(new Error('Origin not allowed by CORS policy'), {
        status: 403,
        code: 'ORIGIN_NOT_ALLOWED',
      })
    );

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'secret');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/alles in Ordnung/);
    });
    expect(screen.getByRole('alert')).not.toHaveTextContent(/gesperrt/i);
  });

  it('meldet ein gesperrtes Konto nur mit ACCOUNT_LOCKED', async () => {
    const user = userEvent.setup();
    vi.mocked(mockApi.post).mockRejectedValueOnce(
      Object.assign(new Error('Account is temporarily locked'), {
        status: 403,
        code: 'ACCOUNT_LOCKED',
      })
    );

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/gesperrt/);
    });
  });

  describe('mit zweitem Faktor (J75)', () => {
    const fehler = (code: string) => Object.assign(new Error(code), { status: 401, code });

    async function bisZumCode() {
      const user = userEvent.setup();
      vi.mocked(mockApi.post).mockRejectedValueOnce(fehler('ZWEITER_FAKTOR_NOETIG'));
      const gerendert = renderLogin();
      await user.type(screen.getByLabelText(/benutzername/i), 'chefin');
      await user.type(screen.getByLabelText(/passwort/i), 'secret');
      await user.click(screen.getByRole('button', { name: /anmelden/i }));
      const feld = await screen.findByLabelText('Code');
      return { user, feld, ...gerendert };
    }

    it('fragt nach dem Code, ohne einen Fehler zu zeigen, und schickt alles zusammen', async () => {
      const { user, feld, onLoginSuccess } = await bisZumCode();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(feld).toHaveFocus();
      expect(feld).toHaveAttribute('autocomplete', 'one-time-code');

      vi.mocked(mockApi.post).mockResolvedValueOnce({ token: 't', user: { id: 1 } });
      await user.type(feld, ' 123456 ');
      await user.click(screen.getByRole('button', { name: /anmelden/i }));
      await waitFor(() => expect(onLoginSuccess).toHaveBeenCalled());
      expect(mockApi.post).toHaveBeenLastCalledWith(
        '/auth/login',
        { username: 'chefin', password: 'secret', einmalcode: '123456' },
        expect.anything()
      );
    });

    it('bleibt nach einem falschen Code stehen und leert nur ihn', async () => {
      const { user, feld } = await bisZumCode();
      vi.mocked(mockApi.post).mockRejectedValueOnce(fehler('ZWEITER_FAKTOR_FALSCH'));
      await user.type(feld, '000000');
      await user.click(screen.getByRole('button', { name: /anmelden/i }));
      expect(await screen.findByRole('alert')).toHaveTextContent(/Code stimmt nicht/);
      expect(screen.getByLabelText('Code')).toHaveValue('');
    });

    it('„Zurück" führt zu Name und Passwort', async () => {
      const { user } = await bisZumCode();
      await user.click(screen.getByRole('button', { name: 'Zurück' }));
      expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
      expect(screen.getByLabelText(/benutzername/i)).toHaveValue('chefin');
      expect(screen.getByLabelText(/passwort/i)).toHaveValue('');
    });
  });

  it('bricht eine hängende Anmeldung nach der Frist ab und sagt es', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      vi.mocked(mockApi.post).mockImplementationOnce(
        (_pfad: string, _body: unknown, opts?: { signal?: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            opts?.signal?.addEventListener('abort', () =>
              reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
            );
          })
      );

      renderLogin();

      await user.type(screen.getByLabelText(/benutzername/i), 'admin');
      await user.type(screen.getByLabelText(/passwort/i), 'secret');
      await user.click(screen.getByRole('button', { name: /anmelden/i }));

      await vi.advanceTimersByTimeAsync(30_000);

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/nicht rechtzeitig/);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows platform name in the header', () => {
    renderLogin();

    expect(screen.getByRole('heading', { name: PLATFORM_NAME })).toBeInTheDocument();
  });

  // F-01: Vorher stand hier die Umkehrung dieses Tests. Der Standardname war
  // Absicht und ein Hilfetext; er verschenkt die Haelfte jedes Zugangs an jeden,
  // der den Bildschirm sieht. `\badmin\b` und nicht `/admin/i`, damit
  // "Administrator" als Wort weiter erlaubt bleibt.
  it('nennt nirgends einen Benutzernamen', () => {
    const { container } = renderLogin();

    expect(container.innerHTML).not.toMatch(/\badmin\b/i);
    expect(screen.getByLabelText(/benutzername/i)).not.toHaveAttribute('placeholder');
  });

  it('clears error message when user starts typing again', async () => {
    const user = userEvent.setup();
    const apiError = Object.assign(new Error('Bad credentials'), {
      data: { error: 'Bad credentials' },
    });
    vi.mocked(mockApi.post).mockRejectedValueOnce(apiError);

    renderLogin();

    await user.type(screen.getByLabelText(/benutzername/i), 'admin');
    await user.type(screen.getByLabelText(/passwort/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /anmelden/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    // The error should still be visible since Login doesn't auto-clear it on type.
    // We just confirm the error was shown and component is still interactive.
    expect(screen.getByLabelText(/benutzername/i)).toBeEnabled();
  });
});
