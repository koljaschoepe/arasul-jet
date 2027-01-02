/**
 * Der Export für die Hilfe (J85), Oberfläche: herunterladen kann erst, wer die
 * Datei vor sich hat, und gespeichert wird Zeichen für Zeichen, was dort steht.
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Hilfe } from '../Hilfe';

const api = { get: vi.fn() };
vi.mock('@/hooks/useApi', () => ({ useApi: () => api }));

const EXPORT = {
  dateiname: 'arasul-hilfe-20270102-1000.txt',
  text: 'Arasul: Export für die Hilfe\n\n== Gerät ==\nFassung: 0.20.0\n',
  enthaelt: ['Zustand der Dienste'],
  enthaeltNicht: ['Zeilen aus den Protokollen'],
};

const zeige = () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Hilfe />
    </QueryClientProvider>
  );
  return userEvent.setup();
};

beforeEach(() => {
  vi.restoreAllMocks();
  api.get.mockReset().mockResolvedValue({ data: EXPORT });
});

it('zeigt die ganze Datei vor dem Herunterladen und speichert genau sie', async () => {
  const blobs: Blob[] = [];
  URL.createObjectURL = vi.fn((b: Blob) => (blobs.push(b), 'blob:x'));
  URL.revokeObjectURL = vi.fn();
  const klick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  const nutzer = zeige();
  expect(api.get).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Herunterladen' })).not.toBeInTheDocument();

  await nutzer.click(screen.getByRole('button', { name: 'Export ansehen' }));
  const text = await screen.findByTestId('hilfe-export-text');
  expect(text.textContent).toBe(EXPORT.text);
  expect(screen.getByText('Zustand der Dienste')).toBeInTheDocument();
  expect(screen.getByText('Zeilen aus den Protokollen')).toBeInTheDocument();
  expect(klick).not.toHaveBeenCalled();

  await nutzer.click(screen.getByRole('button', { name: 'Herunterladen' }));
  expect(api.get).toHaveBeenCalledTimes(1);
  const gespeichert = await new Promise(fertig => {
    const leser = new FileReader();
    leser.onload = () => fertig(leser.result);
    leser.readAsText(blobs[0]!);
  });
  expect(gespeichert).toBe(EXPORT.text);
  expect((klick.mock.instances[0] as unknown as HTMLAnchorElement).download).toBe(EXPORT.dateiname);
});

it('nennt den Weg am Gerät, wenn der Export scheitert', async () => {
  api.get.mockRejectedValue(new Error('aus'));
  const nutzer = zeige();
  await nutzer.click(screen.getByRole('button', { name: 'Export ansehen' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('export-support-logs.sh');
  expect(screen.queryByTestId('hilfe-export-text')).not.toBeInTheDocument();
});
