# CLAUDE.md — Dashboard Frontend

> React 19 SPA for the Arasul Platform. This file is the contract an AI agent
> follows when writing code under `apps/dashboard-frontend/`. For a feature
> overview, read `README.md` in this folder.

## Stack

React 19 · Vite 6 · TypeScript (strict) · Tailwind v4 · shadcn/ui ·
React Router v7 · TanStack Query v5 · Vitest · ESLint.

Path aliases (both in `tsconfig.json` and `vite.config.ts`):

- `@/* → src/*`
- `@marken → ../../packages/marken/src` — **das Designsystem**, geteilt mit
  **jeder App** auf dem Gerät. Ein Pfad-Alias und **kein npm-Paket**: die
  Bibliothek wird mit der Shell übersetzt, steht in keinem Lockfile und hat
  kein `dist/`, das jemand vergessen könnte. Drei Sätze plus Tokens:
  - **Primitive** (`src/primitive/`, 47 Stück, auf Radix + Tailwind): Button,
    Input, Select, Dialog, Sheet, Tabs, Card, Table, Calendar, Chart, Command,
    Sidebar, … **Der einzige Ort dafür** — ein zweiter Button in der Shell ist
    ein Befund (`scripts/test/bausteine.py`). `Drawer` und `Sonner` gibt es
    bewusst nicht: das eine ist `Sheet side="bottom"`, das andere `Toast`.
  - **Muster** (`src/muster/`, 12 Stück): `Blatt` (Einzelheiten und
    Formulare, am Rechner daneben, am Handy von unten, J53), Datenliste, Suchauswahl,
    Dateiablage, Seitenleiste, Formularseite mit Feldgruppe, Leerzustand,
    Ladezustand, `Dialogform`, `Bestaetigung` (auf `AlertDialog`),
    `Kennzahl`/`Kennzahlen`, `Freigabe` (Liste, Einzelansicht, Bestätigen,
    Ablehnen mit Pflichtgrund, wer entschied, Frist — die Form, in der eine App
    eine Freigabe zeigt, J36), `Dokumentanzeige` (PDF via pdf.js als
    nachgeladener Chunk, CSP-konform ohne eval, plus Bilder mit
    Seitenblättern/Zoom/Vollbild — als einziges Muster auf reinem CSS, läuft
    auch in einer App ohne Bau). Ein Muster ist eine Zusammensetzung aus
    Primitiven, die eine Aufgabe löst und trotzdem nichts von Arasul weiß.
  - **Bausteine** (Kopf, Liste, Karte, Formular/Feld/Knopf, Meldung, Menü):
    reines CSS, laufen in einer App **ohne** Bau. `useSchmalesFenster` (die
    eine Schwelle des Produkts, 900 px) liegt hier, weil `Sidebar` und
    `Datenliste` ihn brauchen und ein Baustein der Bibliothek nicht aus der
    Shell importieren darf.
  - `cn()` — liegt bei den Primitiven; `@/lib/utils` gibt es nicht mehr.
  - `theme.css` — die Tokens (`@theme`, `@theme inline`, `:root`,
    `[data-theme='dark']`). `index.css` holt sie mit einem `@import`
    **ohne Schicht** (ein `@theme` in `layer(...)` wäre keins) und zeigt
    Tailwind mit `@source` auf `packages/marken/src`, sonst fände es die
    Klassen der Primitive nicht. `marken.css` kommt in `index.css` als
    relativer `@import … layer(components)` herein (unlayered CSS gewinnt
    gegen jede Schicht, auch gegen die Utilities).

  **Zur Laufzeit** liefert das Gerät die Bibliothek unter `/marken/<haupt>/`
  aus (alle drei Sätze, React, fertig übersetztes `marken.css`): `npm run
build` baut sie nach der Shell mit `packages/marken/laufzeit.config.mjs` nach
  `dist/marken/`, `nginx.conf` setzt die Cache-Köpfe. Eine App mit
  `"marken": "6"` lädt von dort (`docs/features/APPS.md`).

  Details, Versionsstand und wie die Bibliothek entstanden ist (Phasen
  H1 bis H7): [`packages/marken/README.md`](../../packages/marken/README.md),
  [`docs/development/DESIGN.md`](../../docs/development/DESIGN.md),
  [`docs/plans/HISTORIE.md`](../../docs/plans/HISTORIE.md).

## Folder convention

Der ausführliche Baum mit allen Dateien und Gründen steht in
[`docs/development/frontend-struktur.md`](../../docs/development/frontend-struktur.md).
Wohin etwas gehört:

- **`features/<name>/`**: ein Ordner je Ansicht oder Aufgabe. Was genau ein
  Feature braucht, bleibt darin.
- **`features/workspace/`** ist die Shell. Offen ist genau eine Ansicht, sie
  steht vollständig in der Adresse und wird nirgends gespeichert. Wer eine
  Ansicht nur für Admin oder Entwickler zeigt, trägt sie im `workspaceStore` ein
  (`nurFuerAdmin`, `nurFuerEntwickler`); das blendet nur aus, entscheiden muss
  das Backend.
- **`features/settings/`** ist die Verwaltung, nur für Admins (der Name ist alt).
  Persönliches für alle gehört nach **`features/einstellungen/`**.
- Die Bereiche der Verwaltung stehen einmal in `settings/sections.tsx`. Ein
  Bereich ist eine Seite (`<Bereich>Settings.tsx`) mit eigenem Unterordner, ohne
  zweite Reiterstufe.
- **Jede Funktion hat in der Verwaltung eine Stelle:** Läufe nur in `laeufe/`,
  Rechte auf Ordnern nur in `firmenordner/`, Flows und Verbindungen nur in
  `apps/`, Sicherung, Auskunft, das Löschen von Personen und der
  Werksreset nur in `daten/`, die Fassung nur in `geraet/`. Andere Seiten verlinken dorthin, statt die Liste zu wiederholen.
- Rot ist in `daten/` im Ruhezustand nur der Rahmen „Löschen und Zurücksetzen“.
- **`features/apps/`** ist die Sicht der Nutzer auf Apps, `settings/apps/` die
  der Verwaltung.
- Am iframe in `AppRahmen` steht kein `sandbox`, es nähme der App das
  Sitzungscookie. Das Theme gehört weder in den `key` noch in die Adresse,
  beides lüde die App neu.
- **`features/freigaben/`** zeigt nur, was bei mir liegt. Nach jeder Mutation
  wird die Liste entwertet, auch nach einem Fehler, denn ein 409 heißt, dass sie
  veraltet ist.
- **`features/modelle/`** und **`features/system/`** tragen Modelle, Anmeldung,
  Systemzustand und Sicherung; die Verwaltung bindet sie ein.
- **`features/entwickler/`** ist die Schauseite der Bibliothek und steht in
  keinem Menü. Rückmeldungen liest man in der App `apps/werkstatt/`, nicht hier.
- **`components/ui/`** enthält nur, was dieses Gerät kennt (`AuthCard`,
  `Skeleton`, `NichtGefunden`, `ErrorBoundary`). Alles Allgemeine kommt aus
  `@marken`, auch `cn()` und `useSchmalesFenster`.
- **`components/`** und **`hooks/`** nehmen auf, was mehrere Features brauchen,
  **`contexts/`** globalen Zustand, **`stores/`** zustand, **`utils/`** reine
  Funktionen, **`types/`** geteilte Typen. Das Theme des Angemeldeten steht am
  Konto, nicht im `localStorage`.
- **Vor der Shell** stehen in `App.tsx` nur Anmeldung, `CreateAdmin`,
  `PasswortWechseln` und `ZweiterFaktorPflicht`, kein Einrichtungsassistent.

**Rule of placement:** if it's used by exactly one feature → live there.
If it's used by ≥2 features → promote to `components/ui/` or `hooks/`.
A component in `features/X/` must not be imported from `features/Y/`.

Die **einzige** Stelle, die quer zusammensetzt, ist `features/workspace/` — die
Shell. Wenn zwei Features auf einer Seite stehen sollen (D2: Übersicht plus
offene Freigaben), reicht die Shell das eine als **Prop** in das andere hinein
(`<Uebersicht freigaben={<OffeneFreigaben />} />`), statt einen Querimport
aufzumachen. Ein Slot kostet eine Zeile und hält die Regel; ein Querimport
kostet nichts und hebt sie auf.

## Non-negotiable patterns

### 1. Every API call goes through `useApi`

```typescript
import { useApi } from '@/hooks/useApi';
import type { Flow } from '@/types/flows';

function FlowList() {
  const api = useApi();
  const load = async () => {
    const res = await api.get<{ flows: Flow[] }>('/flows');
    // ...
  };
}
```

`useApi` provides `get / post / put / patch / del / request`, auto-handles
auth headers, CSRF token, JSON parsing, 30 s timeout, 401-redirect, and
toast errors. It also normalizes the backend error envelope
(`{ error: { code, message, details } }`) into a flat `ApiError` with
`.status`, `.code`, `.details`. **Never call `fetch()` directly.**

### 2. TypeScript only — `.tsx` / `.ts`

`tsconfig.json` runs `strict: true` and `noUncheckedIndexedAccess`. New code
must be TypeScript. Don't add `.js` files; if you find one, prefer migrating
it as part of your task only when it's the file you need to edit.

### 3. Server state → React Query, client state → Context or local

- **Server data** that you read across re-renders: `useQuery` /
  `useMutation` against `lib/queryClient.ts`. Cache key = the API path.
- **Cross-page session state** (auth, toasts, downloads):
  one of the contexts in `src/contexts/`.
- **Page-local state**: `useState` / `useReducer`. Don't reach for context.

### 4. Theming — CSS variables, never hex literals

The whole color system lives in `packages/marken/src/theme.css` as Tailwind
v4 `@theme` tokens (`--color-primary-*`, `--color-bg-*`, `--color-text-*`, …)
plus shadcn's CSS variables — nicht in `index.css`, weil eine App sie genauso
braucht wie die Shell. Das gilt auch für die Alpha-Skalen, Schatten, Verläufe
und Status-Farben der Shell: seit dem 04.10.2026 steht **kein** Farbwert (Hex,
`rgb()`, `hsl()`) mehr in `index.css`, `bausteine.py` meldet jeden. Dort stehen
nur noch `var(--…)` und `color-mix()`. Always reference via
Tailwind utilities (`bg-bg-card`, `text-text-primary`, `border-border-subtle`)
or `var(--…)` in `style={}`. **Never** inline `#1a2330` etc. — that bypasses
the theme and breaks light-mode / future re-skins.

Es gibt zwei Themes: `:root` ist **Hell** (die Vorgabe), `[data-theme='dark']`
auf `<html>` überschreibt. Es gibt keine Klasse `.light` mehr —
`check-design-system.js` schlägt fehl, sobald eine auftaucht. Die Klasse
`dark` bleibt, sie hält die `dark:`-Utilities am Leben. Eine neue Farbe gehört
in **beide** Blöcke. `packages/marken/src/marken.css` hat dieselbe Form,
damit eine App im iframe dem Theme folgen kann: jeder `--ara-*`-Wert dort ist
eine **Kopie** des Tokens aus `theme.css` (`var(--token, <Rückfall>)`), und in
der Shell gewinnt immer der Token — eine veraltete Kopie fällt hier nie auf,
nur in einer App ohne Bau. Wer einen Token ändert, ändert den Rückfall mit —
`scripts/test/marken.py` hält beides aneinander.

**Kein Farbliteral in einem Primitiv** — weder ein Hex noch ein `rgb()` noch
eine Klasse aus Tailwinds eingebauter Palette (`bg-black/50`, `text-red-500`),
die Palette folgt keinem Thema. Der Schleier unter jedem Dialog ist deshalb
ein Token (`bg-backdrop`). Wie es zu dieser Form kam (Phasen H1–H3):
[`docs/plans/HISTORIE.md`](../../docs/plans/HISTORIE.md).

### 5. Primitive kommen aus `@marken` — und **nur** von dort

```typescript
import { Button, Dialog, DialogContent, Input, Label } from '@marken';
```

Sie liegen in `packages/marken/src/primitive/`, nicht unter `components/ui`.
Wer einen Namen, den `@marken` schon ausgibt, in der Shell noch einmal
erklärt, wird von `scripts/test/bausteine.py` gemeldet: zwei Bausteine unter
einem Namen sind die Verwechslung selbst.

Ein neues Primitiv:

```bash
cd apps/dashboard-frontend && npx shadcn@latest add switch
```

`components.json` zeigt mit `ui: "@marken/primitive"` und
`css: "../../packages/marken/src/theme.css"` dorthin. Danach: in
`primitive/index.ts` eintragen, ein Schaustück auf `/entwickler/bausteine`
(sonst ist `bausteine.py` rot), `src/fassung.ts` heben.

App-spezifische **Zusammensetzungen** — `AuthCard`, `SkeletonList`,
`NichtGefunden`, `ErrorBoundary` — bleiben in `components/ui/`. Die Grenze ist
zweistufig: ein **Primitiv** weiß nichts von Arasul, ein **Muster** auch
nicht (es ist nur aus mehreren gemacht), und was eine Route, einen Endpunkt,
einen Benutzer oder die Marke kennt, bleibt in der Shell. Wer eine
Zusammensetzung dort einträgt, prüft zuerst, ob sie diesen Test besteht —
`Modal`, `FilterBar` und `StatTile` bestanden ihn nicht und sind seither in
`@marken` gewandert.

### 5a. Symbole nur über die Bibliothek, Glas nur, wo es schwebt

Seit der Bibliothek 5.7.0 (Karte glas-grundton-bibliothek, 20.11.2026) gilt,
was `company/gestaltung.md` des Überordners im Abschnitt „Produkt“ vorgibt:

- **Symbole** kommen aus `@marken/symbole`, gezeichnet mit `Icon` aus
  `@marken` in drei Größen (`klein` 14, `mittel` 16, `gross` 20 px) und einer
  Strichstärke (1,75 px). Ein freier Import von `lucide-react` außerhalb von
  `packages/marken/` ist ein Befund (`bausteine.py`, Regel 10).
- **Glas** (`.glas`, `--glas-*`) nur auf schwebenden Bedienflächen: die
  Aktivitätsleiste und die Leiste am Handy (`.glas-grund`, dünner, weil nur
  der Verlauf darunter liegt), die Kapsel, Menüs, Aufklappfelder, kurze
  Meldungen, der Schleier unter Dialog und Blatt.
  Karten, Tabellen, Formulare und der Inhalt eines Dialogs bleiben deckend.
  „Transparenz reduzieren“ steht je Person in den Einstellungen
  (Erscheinungsbild) und kommt als `data-transparenz="reduziert"` an das
  `<html>` der Shell und jeder App im Rahmen; die Systemwünsche gelten ohne
  Zutun.
- **Knöpfe** kompakt: 32 px mit Text, 28 px als Icon-Knopf ohne Rahmen,
  Felder 32 px, in Pixeln (die Wurzelschrift ist 17 px). Bei grobem Zeiger
  wächst beim Knopf, bei Checkbox, Radio und Schalter nur die Trefferfläche
  auf 44 px, Eingabe und Auswahl werden 44 px hoch (Bibliothek 5.11.0). Hauptknopf blau ohne Verlauf, Rot
  nur für Löschen.
- **Schrift** Inter aus der Bibliothek, Farben der Marke hell und dunkel
  (Tabelle in `docs/development/DESIGN.md`).

### 6. Code-splitting for non-critical routes

`App.tsx` lazy-loads every secondary route via `React.lazy(() => import(...))`
inside a `<Suspense fallback={...}>` boundary. New top-level features should
follow that pattern; the Login and the shell are eagerly imported.

### 7. Errors — wrap routes with `RouteErrorBoundary`, components with `ComponentErrorBoundary`

Both come from `components/ui/ErrorBoundary`. Never let a thrown render
error crash the SPA — at minimum wrap each route element.

### 8. Gestalt und Sprache — vier Sätze, die ein Wächter hält

`scripts/test/bausteine.py` (Regeln 7 bis 9) und
`apps/dashboard-backend/__tests__/unit/umlaute.test.js` schlagen im CI fehl bei:

- **Farben** außerhalb der Tokens: Hex, `rgb()`, `hsl()` oder eine Klasse aus
  Tailwinds Palette im TSX; jeder Farbwert in einem CSS außer `theme.css`.
- **Drei Größen, zwei Gewichte** im TSX der Shell: `text-xs` (12 px, Badges und
  Metadaten), `text-sm` (13 px, Text und Beschriftung), `text-lg` (16 px, Titel
  eines Abschnitts); `font-normal` und `font-medium`. Kein `text-ui-*`,
  `text-base`, `text-[11px]`, `font-semibold`, `font-bold`. `font-mono` nur für
  Pfade, Befehle und Zahlen — das prüft der Mensch, nicht der Wächter.
- **Eine Stelle je Funktion** in der Navigation: eine Ansicht öffnet die
  Schale (`SchalenKopf`, `SchalenDock`, `Suche`). Jede weitere
  Datei mit `oeffne({ type: … })`, `navigate(` oder `<Link` steht mit Grund in
  `NAVIGATION_AUSNAHMEN`; benannte Ausnahme sind die Kacheln der Startseite.
- **Ersatzschreibung** (`fuer`, `ueber`, `Geraet`, `hoechstens`, `laeuft` …) in
  allem Sichtbaren: Frontend (`begriffe.test.ts`), Backend-Meldungen und die
  Prosa des Kontrakts (`umlaute.test.js`), `docs/ops/ADMIN_HANDBUCH.md`.
  Feldnamen wie `aenderungstext` bleiben, in Code- und Anführungszeichen sowie
  mit Unterstrich ebenfalls. Die Stammliste steht an zwei Orten
  (`__tests__/helpers/umlaute.js`, `begriffe.test.ts`); wer ergänzt, ergänzt
  beide. Prosa des Kontrakts zu verbessern erhöht `KONTRAKT_VERSION` nicht,
  nur der Fingerabdruck im Test zieht mit.

## Forbidden

- ❌ `fetch(...)` outside `useApi.ts` — every call goes through the hook.
- ❌ New `.js` files; don't write JSX without TypeScript.
- ❌ Hardcoded hex colors / pixel values when a theme token exists.
- ❌ Importing from `features/<other>/` — promote shared code first.
- ❌ Mutating data via `useEffect` chains when React Query covers it.
- ❌ `any` for return types from `api.get|post|...` — pass a type parameter.
- ❌ `console.log` left in shipping code.

## Testing

```bash
cd apps/dashboard-frontend
npm test                      # Vitest, src/__tests__/ + co-located *.test.tsx
npm run test:ci               # with coverage
npm run lint                  # ESLint (.ts/.tsx)
npm run knip                  # toter Code: Dateien, Exporte, Abhängigkeiten (CI-Job „Dead code")
```

Test setup: `src/setupTests.ts` (Vitest + jest-dom). Mock `useApi` via
`vi.mock('@/hooks/useApi', ...)`.

## When you change something

| You changed…                          | Also update                                                                                                                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A theme token / new color/radius/font | `packages/marken/src/theme.css` (dort stehen sie) + `docs/development/DESIGN.md`                                                                                                       |
| Ein neues Primitiv                    | `packages/marken/src/primitive/index.ts` + ein Schaustück auf `/entwickler/bausteine` + `src/fassung.ts` heben                                                                         |
| Ein neues Muster                      | `packages/marken/src/muster/index.ts` + ein Schaustück (`SchaustueckeMuster.tsx`) + `src/fassung.ts` heben                                                                             |
| A user-facing flow                    | `docs/ops/ADMIN_HANDBUCH.md`                                                                                                                                                           |
| Added a top-level route               | `App.tsx` lazy import + sidebar entry                                                                                                                                                  |
| Added a workspace view type           | `stores/workspaceStore.ts` (Typ + ansichtId/ansichtZuPfad/pfadZuAnsicht + `nurFuerAdmin`, wenn er der Verwaltung gehört) + `features/workspace/AnsichtInhalt.tsx` (Weiche/Lazy-Import) |
| Touched API typings                   | Keep the matching backend `schemas/` happy                                                                                                                                             |

## Deploy

```bash
docker compose up -d --build dashboard-frontend
```

Build runs `vite build` in the container; nginx serves the result. `npm run dev`
(Vite, proxies `/api` to a backend on `:3001`) is fine for a quick look;
acceptance happens on the device after a rebuild (root `CLAUDE.md` rule 4).

**Lockfile:** root-only (see root `CLAUDE.md` rule 7). There is no
`apps/dashboard-frontend/package-lock.json`. The Dockerfile installs from the
single root lock via `npm ci --workspace=arasul-dashboard-frontend --include-workspace-root`.
To add/upgrade a dependency, edit this `package.json` then run `npm install`
from the **repo root** so the root lock regenerates.
