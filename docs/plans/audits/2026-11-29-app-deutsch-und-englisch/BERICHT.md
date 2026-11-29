# Bericht: App und Demo auf Deutsch und Englisch (J62, M7), zweiter Anlauf

Stand 29.11.2026. Bilder liegen nicht im Repo (Regel BILDER.md), nur dieser Bericht.

## Was gebaut wurde

1. **Wortfolge.** Der Wächter `uebersetzungen.test.ts` findet jetzt Sätze, die zur
   Laufzeit aus Stücken entstehen (Vorlage mit `${…}`, Text und `{…}` im selben
   JSX-Element), und Zeichenketten in JSX-Bedingungen (`{ok ? 'Anmelden' : …}`) und
   unter dem Schlüssel `gruppe`. 250 Sätze der Shell, der Bibliothek und der Werkstatt
   stehen jetzt als Ganzes mit Platzhaltern in `src/lib/sprache/saetze/` (längster Satz
   zuerst, `{}` je Wert, eingesetzte Werte laufen durch Wörterbuch und Muster).
   58 JSX-Stellen wurden zu einem Textknoten umgebaut. Der Wächter läuft mit den
   Frontend-Tests in der CI. Auf dem gebauten Demo-DOM (`demo/abnahme.mjs --sammeln`)
   bleiben nur Musterdaten deutsch.
2. **Orin, Sprachwahl** (probe-admin, 29.11.2026): Browser en-US ohne Wahl zeigt
   Englisch; Wahl Deutsch wird am Nutzer gespeichert (`sprache: de`) und gilt in einem
   neuen Browser mit en-US; Wahl English gilt in einem neuen Browser mit de-DE; am Ende
   wieder Deutsch, Farbschema hell.
3. **Demo** ausgeliefert nach `arasul-demo.vercel.app` (Vercel-Projekt `arasul-demo`).
   `demo/abnahme.mjs` gegen die Auslieferung: grün in Deutsch (Browser de-DE) und
   Englisch (Browser en-US), vier Breiten.
4. **Bildabnahme** 1920x1080, 1440x900, 390x844, Deutsch und Englisch, hell, dunkel
   bei 1440 und 390; Orin (Start, Einstellungen, Verwaltung Apps, Verwaltung Gerät)
   und Demo (Start, Einstellungen, zwei Fach-Apps). Je Runde 80 Bilder, zwei
   unabhängige Prüfer, die nur Bilder und die Wording-Regeln bekamen.

## Runden

| Runde | Orin | Demo |
| ----- | ---- | ---- |
| 1 | nicht bestanden: „unbegrenzt“ deutsch, „Back to As of …“, „previous level“, holprige Sätze | nicht bestanden: Verwaltungsbilder zeigten die Startseite (die Demo hat keine Verwaltung), „Angebote“ unübersetzt, Gruppen „Arbeit“/„Betrieb“ deutsch (vorher am Orin gefunden) |
| 2 | nicht bestanden: „Stand“ mitten im englischen Satz | nicht bestanden: „Angebote“ unübersetzt. Ursache: die Auslieferung war beim Bildnehmen veraltet (Vercel-Link zeigte auf ein falsches Projekt, siehe unten) |
| 3 | nicht bestanden: ein mittlerer Befund, „version“ doppelt in „The previous version (version of …)“ | **bestanden**, nur niedrige Anmerkungen |

Nach Runde 3 am Orin behoben: Stand-Datum ohne Dopplung („The previous version
(02/10/2026) can be restored.“, Knopf „Back to the 02/10/2026 version“), dazu die
niedrigen Anmerkungen (Satzbau „sign in to“, „fails its health check“, „nothing is
waiting for your approval“, deutscher Satz zu „Transparenz reduzieren“ klarer). Eine
vierte Bildrunde gibt es nach der Vorgabe (höchstens drei) nicht; die Behebung ist
am Orin und in der Demo am Text geprüft, nicht von einem Bildprüfer abgenommen.

## Offen und bewusst nicht angefasst

- Bekannte Handy-Fälle bei 390 px: die schwebende Leiste überdeckt das Seitenende,
  das runde X der Demo steht über Text, der App-Titel in der Kopfzeile ist gekürzt.
  Die Handy-Navigation wird nach Klickentwurf 8 neu gebaut, an der Schale nichts
  umgebaut.
- Englisches Datum dd/mm/yyyy (britisch, wie die Beispiel-Apps); ein Prüfer fand es
  mehrdeutig, es bleibt Beschluss.
- Daten, die als Wert in Sätze fließen und deutsch formatiert sind („Montag, 5. Oktober“),
  und Freitexte des Backends bleiben deutsch.
- Zähler wie „waiting for 1 day“ sind grammatisch richtig, aber nicht elegant.

## Unterwegs gefunden

- Ein zweites `vercel deploy` in einem neu gebauten `dist-demo/` ohne erneutes
  `vercel link` legte das Projekt `dist-demo` an (die Auslieferung ging dorthin, nicht
  nach `arasul-demo`). Es wurde sofort wieder entfernt (`vercel project rm dist-demo`),
  `arasul-demo` neu ausgeliefert. Merke: nach jedem `demo:bauen` neu `vercel link`.
- Die Abnahme der Demo setzte Browsersprache en-US für beide Läufe; seit diesem
  Anlauf folgt sie der Sprache des Laufs und belegt damit die Vorgabe aus dem Browser.
