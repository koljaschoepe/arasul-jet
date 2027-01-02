/**
 * Die Fußzeile „Über Arasul“ auf Englisch (J88): kein deutsches Wort bleibt
 * stehen, auch nicht in der Laufzeit, die erst das Gerät nennt.
 */
import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { uebersetzeText } from '@/lib/sprache/uebersetzen';
import { UeberArasul } from '../UeberArasul';

const api = { get: vi.fn() };
vi.mock('@/hooks/useApi', () => ({ useApi: () => api }));

const TAG = 86400;

function englisch(wurzel: Element): string {
  const gang = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
  let text = '';
  for (let k = gang.nextNode(); k; k = gang.nextNode()) {
    text += uebersetzeText(k.nodeValue ?? '') ?? k.nodeValue;
  }
  return text.replace(/\s+/g, ' ');
}

afterEach(() => vi.clearAllMocks());

it.each([
  [12 * TAG, '12 days'],
  [TAG + 3600, '1 day, 1 hour'],
  [2 * TAG + 5 * 3600, '2 days, 5 hours'],
  [90, '1 minute'],
])('nach %i Sekunden steht dort „%s“', async (sekunden, dauer) => {
  api.get.mockResolvedValue({
    version: '0.21.0',
    hostname: 'werkstatt',
    jetpack_version: '',
    uptime_seconds: sekunden,
    build_hash: 'abc1234',
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <UeberArasul />
    </QueryClientProvider>
  );
  await screen.findByText('werkstatt');
  const text = englisch(screen.getByTestId('ueber-arasul'));
  expect(text).toContain(`running for ${dauer}.`);
  expect(text).toContain('Support: info@arasul.de');
  expect(text).not.toMatch(/Unterstützung|Tage?\b|Stunden?|läuft|Gerät/);
});
