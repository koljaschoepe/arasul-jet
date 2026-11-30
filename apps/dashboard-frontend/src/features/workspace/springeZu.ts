/**
 * Zu einer Stelle der Startseite springen, sobald sie steht („Für Sie“,
 * „Zuletzt“): aus dem Dock am Rechner und aus dem Menü am Handy.
 */
export function springeZu(id: string) {
  const ruhig = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Die Startseite baut sich erst auf, wenn die Ansicht gewechselt hat.
  window.setTimeout(() => {
    const ziel = document.getElementById(id);
    ziel?.scrollIntoView?.({ behavior: ruhig ? 'auto' : 'smooth', block: 'start' });
    ziel?.focus({ preventScroll: true });
  }, 60);
}
