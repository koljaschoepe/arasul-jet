#!/usr/bin/env python3
"""Haelt das Designsystem an seiner Quelle (Phase D7, 28.08.2026).

Warum es diesen Waechter gibt
-----------------------------
`packages/marken/` hat zwei Ausgaenge und eine Quelle:

    die Shell   uebersetzt `src/` selbst (Vite-Alias `@marken`)
    eine App    laedt `browser/marken.js`, ein eingechecktes Buendel

Der zweite Ausgang ist der gefaehrliche. Ein Buendel ist eine Kopie, und eine
Kopie veraltet lautlos: wer einen Baustein aendert und nicht neu baut, sieht in
der Shell das Neue und in jeder App das Alte -- also genau die zwei
Erscheinungsbilder, gegen die diese Bibliothek gebaut wurde. Nichts an der
Oberflaeche wuerde davon rot.

Was geprueft wird
-----------------
1. Jeder Name, den `src/index.ts` und `src/browser.ts` ausgeben, steht auch im
   Buendel. Ein neuer Baustein ohne neuen Bau faellt damit auf.
2. Die Fassung aus `src/fassung.ts` steht im Buendel. Wer einen Baustein
   AENDERT, ohne einen neuen hinzuzufuegen, hebt sie -- und baut neu.
3. Jede `ara-`Klasse, die ein Baustein benutzt, steht in `marken.css`. Eine
   Klasse ohne Regel ist ein Baustein ohne Aussehen, und das sieht man erst
   im Browser.
4. Kein Baustein importiert aus der Shell (`@/`). Die Bibliothek gehoert
   beiden Seiten; was von der Shell abhaengt, gehoert nicht hinein.
5. Jeder Rueckfall in `marken.css` ist der Wert, den derselbe Token in
   `theme.css` traegt -- Hell gegen `:root`, Dunkel gegen
   `[data-theme='dark']`. Und kein Token, den `theme.css` im Dunkeln
   ueberschreibt, fehlt im Dunkel-Block der Bibliothek (Phase H2/H3).
6. Kein Farbliteral in einem Baustein -- weder ein Hex noch ein `rgb()` noch
   eine Klasse aus Tailwinds eingebauter Palette (`bg-black/50`). Eine Farbe
   steht in `theme.css` und wird als Token benutzt (Phase H3).
7. Kein Name zweimal. `index.ts` haengt seit H4 DREI Barrels aneinander
   (Bausteine, Primitive, Muster); gaeben zwei denselben Namen aus, gewaenne
   wortlos der letzte (Phase H3, um die Muster erweitert in H4).
8. Die Beispielapp nennt in ihrem `app.json` die Fassung, die sie wirklich
   bekommt. `scripts/test/beispielapp.sh` legt ihr das Buendel aus DIESEM
   Ordner daneben; steht in ihrem Manifest eine andere Zahl, meldet die
   Verwaltung des Geraets eine Fassung, die nirgends liegt -- und die eine
   Auskunft, die H6 eingefuehrt hat, waere ab dem ersten Tag falsch
   (Phase H6).
9. Text in Farbe haelt in beiden Themen 4,5:1 (WCAG AA): `--primary`,
   `--destructive` und `--muted-foreground` auf `--background`, `--card`,
   `--secondary` und auf ihrem eigenen 10-%-Wisch ueber Seite und Karte (so stehen sie in Badge,
   Knopf und Meldung), dazu `--primary-foreground` auf `--primary` -- die
   Schrift auf dem vollen Knopf (Auftrag marken-liste-auswahl-und-kontrast,
   26.09.2026). Das Audit des Kit-Geruests fand Blau bei 3,2:1 und Rot bei
   3,5:1 auf dem hellen Grund, und jede App erbt diese Werte. Seit dem
   Grundton der Marke (5.7.0) in beiden Themen und auf Glas: Text auf
   `--popover` zu `--glas-anteil` ueber Seite, Karte, Panel und Hauptknopf.
10. Was ins offene Ara-Kit gespiegelt wird, spricht nicht von innen: `src/`
   (ohne `__tests__/`) und `EINBAU.md`. In keinem Kommentar dort steht ein
   Kundenname, eine Phase (`Phase H3`, `H3`), ein Plan (`Plan 023`), ein
   Auftrag oder eine Auftragsnummer (`J35`, `M5`), eine Person oder der
   Ueberordner, und kein Gedankenstrich als Trenner (`—`, `–`, ` -- `).
   Kundenname, Person und Ueberordner duerfen auch im Code nicht stehen. In
   `EINBAU.md` gilt dasselbe fuer den ganzen Text, der Trenner ist dort der
   Geviertstrich zwischen zwei Woertern. Gemeldet wird Datei:Zeile, denn der
   Spiegel nimmt die Dateien, wie sie sind: was hier steht, liest die
   Oeffentlichkeit.
11. Der Kundenname steht nirgends im Repo, nicht in der Shell, nicht im
   Backend, nicht in Skripten, Tests, Migrationen oder Doku. Das Repo ist
   oeffentlich wie der Spiegel. Gefragt werden die Dateien, die git kennt;
   ausserhalb eines Checkouts alle unter der Wurzel. Person und Ueberordner
   bleiben bei Punkt 10: sie stehen zu Recht in `CLAUDE.md` und im Journal.
12. Der Inhaber bleibt im Repo ungenannt (J59): in keiner Textdatei stehen sein
   Vorname, sein Nachname, sein GitHub-Konto, ein Pfad aus einem Heimordner
   (`/Users/<name>/`) oder der Name seines Tailnets. Es heisst „der
   Inhaber“. Ausnahmen: `LICENSE` und eine Datei `impressum*` (dort steht
   der Name zu Recht), und die Adresse des Release-Repos
   (`<konto>/arasul-jet`), weil das Geraet dort die Fassungen holt. Der
   Waechter prueft sich zu Beginn selbst an einer Probe: schluege er an
   keiner an, faellt er durch.

Warum Punkt 5 (Phase H2, 29.08.2026)
------------------------------------
`marken.css` schreibt jeden Wert als `var(--token-der-shell, <Rueckfall>)`:
in der Shell gilt der Token, in einer App der Rueckfall. Das ist eine Kopie,
und eine Kopie veraltet lautlos -- dieselbe Klasse wie das Buendel oben, nur
dass es hier NICHT auffaellt, weil in der Shell immer der Token gewinnt. Wer
`--background` in `theme.css` aendert, sieht die Shell sofort nachziehen und
jede App ohne Bau auf dem alten Wert stehenbleiben. Seit H2 hat die Bibliothek zwei
Themen, also gibt es diese Kopie zweimal, und die Frage wird doppelt so
leicht falsch zu beantworten.

Was er NICHT kann
-----------------
Er vergleicht nicht Byte fuer Byte, ob das Buendel wirklich aus dieser Quelle
gebaut wurde -- dazu muesste er bauen, und ein Waechter, der einen Buendler
startet, ist keiner mehr. Er faengt die zwei Faelle, die vorkommen: ein neuer
Baustein und eine gehobene Fassung.

Aufruf:  python3 scripts/test/marken.py --wurzel .
Rueckgabe 0, wenn alles stimmt, sonst 1.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

# Namen, die zwar exportiert werden, aber keine Laufzeit-Werte sind: reine
# Typen verschwinden beim Uebersetzen und koennen im Buendel gar nicht stehen.
TYP_ZEILE = re.compile(r"^export\s+type\s")
EXPORT_ZEILE = re.compile(r"^export\s+(?:const\s+(\w+)|function\s+(\w+)|\{([^}]*)\})")


STERN_ZEILE = re.compile(r"""^export\s+\*\s+from\s+['"](\.[^'"]+)['"]""")


def namen_aus(quelle: Path, gesehen: set[Path] | None = None) -> set[str]:
    """Alles, was diese Datei als WERT ausgibt -- ueber `export *` hinweg.

    Seit H3 sind die Barrels geschachtelt: `browser.ts` gibt
    `export * from './bausteine'` aus, `index.ts` zusaetzlich
    `export * from './primitive'`. Ohne das Weiterlesen zaehlte der Waechter
    genau die drei Namen, die noch daneben stehen, und haette einen neuen
    Baustein ohne neuen Bau nie bemerkt -- also genau den Fall, fuer den es
    ihn gibt.
    """
    gesehen = gesehen if gesehen is not None else set()
    quelle = quelle.resolve()
    if quelle in gesehen or not quelle.is_file():
        return set()
    gesehen.add(quelle)
    namen: set[str] = set()
    for zeile in quelle.read_text(encoding="utf-8").splitlines():
        zeile = zeile.strip()
        stern = STERN_ZEILE.match(zeile)
        if stern:
            ziel = quelle.parent / stern.group(1)
            for endung in (".ts", ".tsx", "/index.ts"):
                kandidat = Path(str(ziel) + endung)
                if kandidat.is_file():
                    namen |= namen_aus(kandidat, gesehen)
                    break
            continue
        if TYP_ZEILE.match(zeile):
            continue
        treffer = EXPORT_ZEILE.match(zeile)
        if not treffer:
            continue
        einzeln, funktion, gruppe = treffer.groups()
        if einzeln:
            namen.add(einzeln)
        if funktion:
            namen.add(funktion)
        if gruppe:
            for teil in gruppe.split(","):
                teil = teil.strip()
                if not teil or teil.startswith("type "):
                    continue
                namen.add(teil.split(" as ")[-1].strip())
    return namen


ARA_MIT_VAR = re.compile(r"^(--ara-[\w-]+)\s*:\s*var\(\s*(--[\w-]+)\s*,(.*)\)$", re.S)


def ohne_kommentare(css: str) -> str:
    """CSS ohne `/* ... */`.

    Zuerst, und nicht nebenbei: ein Kommentar hinter einem Semikolon haengt
    sonst an der NAECHSTEN Deklaration, und die faellt dann lautlos aus der
    Buchfuehrung. In `index.css` steht hinter fast jeder Zeile der
    Dichte-Skala einer.
    """
    return re.sub(r"/\*.*?\*/", " ", css, flags=re.S)


def block(css: str, selektor: str) -> str:
    """Der Inhalt ALLER Bloecke mit diesem Selektor, aneinandergehaengt.

    Klammernzaehlend und nicht mit einem gierigen `.*?`: eine Regel wie
    `@media` in einem Block wuerde den Text sonst mitten im Block enden
    lassen, und die Werte danach fehlten lautlos. Und der Selektor muss
    unmittelbar vor der Klammer stehen -- `@theme` faende sonst auch
    `@theme inline`, und `[data-theme='dark']` faende sich selbst in einem
    Satz und lieferte den naechstbesten Block.
    """
    stuecke: list[str] = []
    for treffer in re.finditer(rf"(?:^|[\s}}]){re.escape(selektor)}\s*\{{", css):
        auf = treffer.end() - 1
        tiefe, i = 1, auf + 1
        while i < len(css) and tiefe:
            if css[i] == "{":
                tiefe += 1
            elif css[i] == "}":
                tiefe -= 1
            i += 1
        stuecke.append(css[auf + 1 : i - 1])
    return "\n".join(stuecke)


def deklarationen(text: str) -> dict[str, str]:
    """`--name: wert` aus einem Blockinhalt, Klammern und Zeilen egal."""
    werte: dict[str, str] = {}
    tiefe, teil = 0, []
    for zeichen in text:
        if zeichen == "(":
            tiefe += 1
        elif zeichen == ")":
            tiefe -= 1
        if zeichen == ";" and tiefe == 0:
            teil_text = "".join(teil).strip()
            teil = []
            if teil_text.startswith("--") and ":" in teil_text:
                name, wert = teil_text.split(":", 1)
                werte[name.strip()] = wert.strip()
            continue
        teil.append(zeichen)
    return werte


def gleich(a: str, b: str) -> bool:
    """Zwei CSS-Werte, ohne Ruecksicht auf Gross-/Kleinschreibung und Weissraum.

    Ein Kommentar zaehlt nicht mit: `marken.css` erklaert seine Rueckfaelle,
    `index.css` erklaert seine Werte, und die zwei Erklaerungen muessen nicht
    dieselben sein.
    """
    def sauber(wert: str) -> str:
        wert = re.sub(r"/\*.*?\*/", " ", wert, flags=re.S)
        return re.sub(r"\s+", " ", wert).strip().lower().rstrip(";")

    return sauber(a) == sauber(b)


def ueber_ara(rueckfall: str, eigene: dict[str, str]) -> str:
    """Ein Rueckfall auf ein anderes `--ara-*` (Glas seit 5.7.0:
    `--ara-glas: var(--glas-flaeche, var(--ara-flaeche-hoch))`) steht fuer
    dessen Token: `var(--popover)`. So bleibt die Kette eine Quelle, und eine
    App ohne `theme.css` faellt trotzdem auf eine Farbe zurueck."""
    verweis = re.fullmatch(r"\s*var\(\s*(--ara-[\w-]+)\s*\)\s*", rueckfall)
    if not verweis or verweis.group(1) not in eigene:
        return rueckfall
    ziel = ARA_MIT_VAR.match(f"{verweis.group(1)}: {eigene[verweis.group(1)]}")
    return f"var({ziel.group(2)})" if ziel else rueckfall


def rueckfaelle_pruefen(marken_css: str, wurzel: Path) -> list[str]:
    """Punkt 5: jeder Rueckfall ist der Wert seines Tokens in `theme.css`.

    Bis H2 stand die Quelle in `apps/dashboard-frontend/src/index.css`, und die
    Bibliothek trug die Kopie. Seit H3 ist es umgekehrt: `theme.css` liegt
    NEBEN `marken.css` in derselben Bibliothek, und die Shell holt sie von
    dort. Die Kopie gibt es trotzdem noch -- eine App OHNE Bau laedt nur
    `marken.css` und steht dann auf den Rueckfaellen --, also wird sie weiter
    gehalten, nur eben gegen die Datei nebenan.
    """
    marken_css = ohne_kommentare(marken_css)
    index = wurzel / "packages" / "marken" / "src" / "theme.css"
    if not index.is_file():
        return [f"{index} gibt es nicht -- ohne die Quelle ist kein Rueckfall zu pruefen"]
    quelle = ohne_kommentare(index.read_text(encoding="utf-8"))

    # `@theme` traegt Schrift, Rundungen und die Dichte-Skala, `:root` die
    # Farben und alles andere. Beides ist das helle Thema.
    hell = deklarationen(block(quelle, "@theme")) | deklarationen(block(quelle, ":root"))
    dunkel = deklarationen(block(quelle, "[data-theme='dark']"))

    befunde: list[str] = []
    for name, selektor, quelle_werte in (
        ("Hell", ":root", hell),
        ("Dunkel", "[data-theme='dark']", {**hell, **dunkel}),
    ):
        eigene = deklarationen(block(marken_css, ":root"))
        if selektor != ":root":
            eigene |= deklarationen(block(marken_css, selektor))
        for ara, wert in deklarationen(block(marken_css, selektor)).items():
            treffer = ARA_MIT_VAR.match(f"{ara}: {wert}")
            if not treffer:
                # Ein Wert ohne Token (`--ara-schmal-bis`) gehoert der
                # Bibliothek allein und hat in `index.css` nichts zu suchen.
                continue
            _, token, rueckfall = treffer.groups()
            if token not in quelle_werte:
                befunde.append(
                    f"marken.css ({name}): {ara} zeigt auf {token}, "
                    f"und den gibt es in theme.css nicht"
                )
            elif not gleich(rueckfall, quelle_werte[token]) and not gleich(
                ueber_ara(rueckfall, eigene), quelle_werte[token]
            ):
                befunde.append(
                    f"marken.css ({name}): {ara} faellt auf "
                    f"`{re.sub(r'\s+', ' ', rueckfall).strip()}` zurueck, "
                    f"{token} traegt in theme.css `{quelle_werte[token]}`"
                )

    # Die andere Richtung: was `index.css` im Dunkeln ueberschreibt, muss die
    # Bibliothek im Dunkeln auch ueberschreiben. Sonst steht eine App im
    # dunklen Thema auf einem hellen Wert -- und in der Shell faellt es nie
    # auf, weil dort der Token gewinnt.
    im_dunkeln = deklarationen(block(marken_css, "[data-theme='dark']"))
    tokens_im_dunkeln = {
        treffer.group(2)
        for ara, wert in im_dunkeln.items()
        if (treffer := ARA_MIT_VAR.match(f"{ara}: {wert}"))
    }
    for ara, wert in deklarationen(block(marken_css, ":root")).items():
        treffer = ARA_MIT_VAR.match(f"{ara}: {wert}")
        if not treffer:
            continue
        token = treffer.group(2)
        if token in dunkel and token not in tokens_im_dunkeln:
            befunde.append(
                f"marken.css: {ara} zeigt auf {token}, und theme.css gibt dem "
                f"im Dunkeln einen anderen Wert -- der Dunkel-Block der "
                f"Bibliothek laesst ihn aus"
            )
    for ara, wert in im_dunkeln.items():
        treffer = ARA_MIT_VAR.match(f"{ara}: {wert}")
        if treffer and treffer.group(2) not in dunkel:
            befunde.append(
                f"marken.css: {ara} steht im Dunkel-Block, aber "
                f"{treffer.group(2)} weicht in index.css gar nicht ab -- "
                f"eine Farbe, die es nur im Dunkeln gibt, fehlt im Hellen"
            )
    return befunde


# Eine Farbe, die kein Token ist. Drei Schreibweisen kommen vor: ein Hex im
# TSX, ein `rgb()`/`hsl()` im TSX, und -- die haeufigste und unauffaelligste --
# eine Klasse aus Tailwinds eingebauter Palette (`bg-black/50`, `text-red-500`).
# `transparent`, `current` und `inherit` sind keine Palette, sondern Aussagen
# ueber die Abwesenheit einer Farbe.
FARB_LITERAL = re.compile(r"#[0-9A-Fa-f]{3}(?:[0-9A-Fa-f]{3})?\b|\b(?:rgba?|hsla?)\(")
TAILWIND_PALETTE = re.compile(
    r"\b(?:bg|text|border|fill|stroke|ring|outline|from|via|to|decoration|divide|"
    r"accent|caret|placeholder|shadow)-"
    r"(?:black|white|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|"
    r"green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)"
    r"(?:-\d{2,3})?\b"
)


def farbliterale(quelle: Path) -> list[str]:
    """Punkt 6: eine Farbe steht in `theme.css` oder gar nicht (Phase H3).

    Warum das eine eigene Regel ist. Die Bibliothek hat zwei Themen, und ein
    Baustein sieht immer nur in einem davon falsch aus -- wer sein Aussehen an
    einer festen Farbe festmacht, merkt es in dem Thema, in dem er gerade
    arbeitet, NIE. Bis H3 stand im Dialog `bg-black/50` als Schleier: im
    hellen Thema ein Klotz, im dunklen zu blass, und nichts an der Oberflaeche
    wurde davon rot. Seither gibt es dafuer `bg-backdrop`.

    `theme.css` ist ausgenommen, denn dort stehen die Werte selbst.
    `marken.css` ebenfalls: seine `--ara-*` sind Rueckfaelle, und die haelt
    Punkt 5 an ihrem Token fest.
    """
    befunde: list[str] = []
    for datei in sorted(list(quelle.rglob("*.tsx")) + list(quelle.rglob("*.ts"))):
        if "__tests__" in datei.parts:
            continue
        for nr, zeile in enumerate(datei.read_text(encoding="utf-8").splitlines(), 1):
            ohne_var = re.sub(r"var\(--[\w-]+", " ", zeile)
            for treffer in FARB_LITERAL.findall(ohne_var):
                befunde.append(
                    f"{datei.relative_to(quelle)}:{nr} traegt die Farbe `{treffer}` -- "
                    "eine Farbe steht in theme.css und wird als Token benutzt"
                )
            for treffer in TAILWIND_PALETTE.findall(ohne_var):
                befunde.append(
                    f"{datei.relative_to(quelle)}:{nr} traegt `{treffer}` aus Tailwinds "
                    "Palette -- die folgt keinem Thema; nimm den Token"
                )
    return befunde


def doppelte_ausgaben(quelle: Path) -> list[str]:
    """Punkt 7: kein Baustein zweimal (Phase H3, erweitert in H4).

    `index.ts` haengt seit H4 DREI Barrels aneinander (`bausteine`,
    `primitive`, `muster`). Gibt eines denselben Namen aus wie ein anderes,
    gewinnt in JavaScript wortlos der letzte, und welcher das ist, entscheidet
    die Reihenfolge dreier Zeilen. Der Aufrufer bekommt einen anderen
    Baustein, als er meint, ohne dass irgendetwas rot wird. Der Fall ist mit
    den Mustern naeher gerueckt, nicht ferner: `Formular` (Baustein) und
    `Formularseite` (Muster) stehen nebeneinander, `Kopf` und `Karte` ebenso.
    """
    befunde: list[str] = []
    quellen = [
        quelle / "bausteine.ts",
        quelle / "primitive" / "index.ts",
        quelle / "muster" / "index.ts",
        quelle / "cn.ts",
    ]
    gesehen: dict[str, Path] = {}
    for datei in quellen:
        for name in sorted(namen_aus(datei)):
            if name in gesehen and gesehen[name] != datei:
                befunde.append(
                    f"{name} steht in {gesehen[name].name} UND in {datei.name} -- "
                    "index.ts haengt beide aneinander, und der letzte gewinnt wortlos"
                )
            gesehen[name] = datei
    return befunde


def _leuchtdichte(hexwert: str) -> float:
    teile = [int(hexwert[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in teile]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def _mischen(vorn: str, hinten: str, anteil: float) -> str:
    return "#" + "".join(
        f"{round(int(vorn[i:i+2], 16) * anteil + int(hinten[i:i+2], 16) * (1 - anteil)):02x}"
        for i in (1, 3, 5)
    )


def kontrast(a: str, b: str) -> float:
    hell, dunkel = sorted((_leuchtdichte(a), _leuchtdichte(b)), reverse=True)
    return (hell + 0.05) / (dunkel + 0.05)


def kontrast_pruefen(wurzel: Path) -> list[str]:
    """Punkt 9: Text in Farbe haelt 4,5:1, in beiden Themen.

    Nur Hex-Werte sind rechenbar; ein Token, der kein Hex ist, ist fuer diese
    Frage selbst ein Befund -- sonst wuerde eine Umstellung auf `rgba()` den
    Waechter lautlos abschalten.

    Seit dem Grundton der Marke (5.7.0) auch im dunklen Thema, und auf Glas:
    Text (`--foreground`, `--muted-foreground`) auf `--popover` zu
    `--glas-anteil` ueber dem, was darunter liegen kann (Seite, Karte, und
    die dunkelste bzw. hellste grosse Flaeche, der Hauptknopf).
    """
    theme = ohne_kommentare(
        (wurzel / "packages" / "marken" / "src" / "theme.css").read_text(encoding="utf-8")
    )
    hell_roh = deklarationen(block(theme, ":root"))
    dunkel_roh = hell_roh | deklarationen(block(theme, "[data-theme='dark']"))
    befunde: list[str] = []

    anteil_roh = hell_roh.get("--glas-anteil", "").strip()
    treffer = re.fullmatch(r"(\d+(?:\.\d+)?)%", anteil_roh)
    if not treffer:
        befunde.append(f"theme.css: --glas-anteil ist keine Prozentzahl ({anteil_roh!r}) -- Punkt 9 kann Glas nicht rechnen")
    glas_anteil = float(treffer.group(1)) / 100 if treffer else None

    for thema, werte in (("Hell", hell_roh), ("Dunkel", dunkel_roh)):
        def wert(name: str) -> str | None:
            roh = werte.get(name, "").strip().lower()
            if re.fullmatch(r"#[0-9a-f]{6}", roh):
                return roh
            befunde.append(f"theme.css ({thema}): {name} ist kein sechsstelliges Hex ({roh!r}) -- Punkt 9 kann nicht rechnen")
            return None

        gruende = {n: wert(n) for n in ("--background", "--card", "--secondary")}
        # Der Grund ist seit 5.7.0 ein Verlauf (`--verlauf-grund`), und Text
        # steht auf jeder seiner Stufen: in einer App liegt eine Tabelle
        # durchsichtig darauf. Jede Stufe zaehlt als eigene Flaeche.
        verlauf = werte.get("--verlauf-grund", "")
        stufen = re.findall(r"#[0-9a-fA-F]{6}", verlauf)
        if not stufen:
            befunde.append(f"theme.css ({thema}): --verlauf-grund traegt keine Hex-Stufen ({verlauf!r}) -- Punkt 9 kann nicht rechnen")
        for i, stufe in enumerate(stufen):
            gruende[f"Stufe {i + 1} von --verlauf-grund"] = stufe.lower()
        for text in ("--primary", "--destructive", "--muted-foreground"):
            farbe = wert(text)
            if not farbe:
                continue
            flaechen = {n: g for n, g in gruende.items() if g}
            # Ein Abzeichen (Badge) traegt den 10-%-Wisch seiner Farbe und
            # steht auf der Seite, in einer Karte oder auf dem Verlauf. Der
            # Wisch auf `--secondary` ist keine Lage, die vorkommt.
            for n in [n for n in flaechen if n != "--secondary"]:
                if not flaechen.get(n):
                    continue
                g = flaechen[n]
                flaechen[f"10-%-Wisch auf {n}"] = _mischen(farbe, g, 0.1)
            for n, g in flaechen.items():
                k = kontrast(farbe, g)
                if k < 4.5:
                    befunde.append(f"theme.css ({thema}): {text} auf {n} hat {k:.2f}:1, verlangt sind 4,5:1")
        for vorn_n, knopf_n in (("--primary-foreground", "--primary"), ("--destructive-foreground", "--destructive")):
            vorn, knopf = wert(vorn_n), wert(knopf_n)
            if vorn and knopf and kontrast(vorn, knopf) < 4.5:
                befunde.append(
                    f"theme.css ({thema}): {vorn_n} auf {knopf_n} hat {kontrast(vorn, knopf):.2f}:1, "
                    "verlangt sind 4,5:1"
                )

        # Glas: die Fuellung ist `--popover` zu `--glas-anteil` ueber dem,
        # was darunter liegt. Gerechnet wird die schlechteste Stelle.
        glas = wert("--popover")
        if glas and glas_anteil is not None:
            # Text darunter zaehlt nicht: die Unschaerfe von 16 px verwischt
            # einen Strich zur Farbe seiner Flaeche. Eine Flaeche bleibt.
            unter = {n: wert(n) for n in ("--background", "--card", "--secondary", "--primary")}
            for text in ("--foreground", "--muted-foreground"):
                farbe = wert(text)
                if not farbe:
                    continue
                for n, g in unter.items():
                    if not g:
                        continue
                    flaeche = _mischen(glas, g, glas_anteil)
                    k = kontrast(farbe, flaeche)
                    if k < 4.5:
                        befunde.append(
                            f"theme.css ({thema}): {text} auf Glas ueber {n} hat {k:.2f}:1, "
                            "verlangt sind 4,5:1"
                        )

        # Glas auf dem Grund des Rahmens (`.glas-grund`): `--glas-grund-basis`
        # zu `--glas-anteil-grund` (je Thema) ueber jeder Stufe von `--verlauf-rahmen`
        # (`--rahmen-stufe-1` bis `-3` und `--rahmen-schein`). Auf
        # dem Verlauf selbst steht kein Text, auf dem Glas darueber schon
        # (der Name am gewaehlten Eintrag der Handyleiste, in Blau).
        rahmen_stufen = [
            werte[n] for n in ("--rahmen-stufe-1", "--rahmen-stufe-2", "--rahmen-stufe-3", "--rahmen-schein")
            if re.fullmatch(r"#[0-9a-fA-F]{6}", werte.get(n, "").strip())
        ]
        if not rahmen_stufen:
            befunde.append(f"theme.css ({thema}): --rahmen-stufe-*/--rahmen-schein tragen keine Hex-Werte -- Punkt 9 kann nicht rechnen")
        anteil_grund = re.fullmatch(r"(\d+(?:\.\d+)?)%", werte.get("--glas-anteil-grund", "").strip())
        if not anteil_grund:
            befunde.append(f"theme.css ({thema}): --glas-anteil-grund ist keine Prozentzahl -- Punkt 9 kann die Leiste nicht rechnen")
        basis = wert("--glas-grund-basis")
        if basis and anteil_grund:
            for stufe in rahmen_stufen:
                flaeche = _mischen(basis, stufe.lower(), float(anteil_grund.group(1)) / 100)
                # Text in Tinte und Tinte weich 4,5:1. Blau steht auf der
                # Leiste nur als Symbol (der gewaehlte Eintrag), dafuer gilt
                # 3:1 (WCAG 1.4.11); der Name am Handy steht in Tinte.
                for text, soll in (("--foreground", 4.5), ("--muted-foreground", 4.5), ("--primary", 3.0)):
                    farbe = wert(text)
                    if farbe and kontrast(farbe, flaeche) < soll:
                        befunde.append(
                            f"theme.css ({thema}): {text} auf der Leiste ueber {stufe} des "
                            f"Rahmens hat {kontrast(farbe, flaeche):.2f}:1, verlangt sind {soll}:1"
                        )
    return befunde


# Punkt 10. Was gemeldet wird, wenn es in einem Kommentar steht. Die
# Kennungen sind die Zaehlweisen des internen Plans: Phase (`Phase H3`, aber
# auch nackt `H3`), Plan (`Plan 023`), Auftrag und Auftragsnummer (`J35`,
# `M5`), Abnahme (`A3`). Die nackte Kennung ist eng gefasst (ein
# Grossbuchstabe aus den benutzten Reihen, eine oder zwei Ziffern, ringsum
# kein Wortzeichen), damit `h1`, `x2` oder `@2x` nicht anschlagen.
INTERN_IM_KOMMENTAR = re.compile(
    r"\bPhase [A-Z]\d\b|\bPlan \d{3}\b|\b[A-HJM]\d{1,2}\b|\bAuftrag|"
    r"\bEntscheidung vom\b"
)
# Was nirgends stehen darf, auch nicht im Code: der Kunde, die Person, der
# Ueberordner.
INTERN_UEBERALL = re.compile(r"\bF[a]ktum\b|\bKol[j]a\b|Ueberordner|Überordner")
# Der Kundenname, ohne Ansehen von Gross und Klein (Punkt 11). Die Klammer
# haelt diese Zeile selbst aus dem eigenen Fund.
KUNDE = re.compile(r"f[a]ktum", re.IGNORECASE)
# Der Inhaber im ganzen Repo (Punkt 12): Vorname (auch klein und mit
# Genitiv-s), Nachname in beiden Schreibweisen,
# sein GitHub-Konto, ein Pfad aus dem Heimordner eines Menschen und der Name
# seines Tailnets. Die Klammern halten diese Zeilen selbst aus dem eigenen
# Fund. Das Konto darf nur als Teil der Adresse des Release-Repos stehen.
VORNAME = re.compile(r"(?<![a-z])[Kk]ol[j]a(?![a-z])|(?<![a-z])[Kk]ol[j]as(?![a-z])")
NACHNAME = re.compile(r"(?<![a-z])Sch(?:oe|ö)p[e](?![a-z])", re.IGNORECASE)
KONTO = re.compile(r"kol[j]aschoepe(?!/arasul-jet\b)", re.IGNORECASE)
HEIMPFAD = re.compile(r"/Use[r]s/[a-z][a-z0-9._-]*/")
TAILNET = re.compile(r"tail746[d]9b")
# Dateien, in denen der Name stehen darf: das Impressum und die Lizenz.
PERSON_AUSNAHMEN = re.compile(r"(^|/)(LICENSE[^/]*|[^/]*impressum[^/]*)$", re.IGNORECASE)
# Ein Gedankenstrich als Trenner. Der Halbgeviertstrich zwischen zwei Ziffern
# (`2024–2026`) ist ein Bereich und kein Trenner; ` -- ` mit Leerraum auf
# beiden Seiten ist der Trenner in ASCII, `--primary` ist ein Token.
TRENNER_IM_KOMMENTAR = re.compile(r"—|(?<!\d)–|–(?!\d)|(?:^|\s)--(?:\s|$)")
TRENNER_IN_PROSA = re.compile(r"\w[\s»«„\"')\]*]*—|—[\s»«„\"'(\[*]*\w")


def kommentare(text: str, css: bool) -> list[tuple[int, str]]:
    """Jede Zeile Kommentar mit ihrer Nummer, Zeichenketten bleiben draussen.

    Ein kleiner Handparser wie in `gedankenstriche.py`: er muss nur wissen,
    dass ein `//` in einer Zeichenkette kein Kommentar ist. In CSS gibt es
    nur `/* */`, und ein `//` steht dort in jeder URL. Eine Zeichenkette in
    `'` oder `"` endet spaetestens am Zeilenende, damit ein Schraegstrich in
    einem regulaeren Ausdruck nicht den Rest der Datei verschluckt.
    """
    stuecke: dict[int, list[str]] = {}
    nr, i, n = 1, 0, len(text)
    zustand = "code"
    while i < n:
        c = text[i]
        zwei = text[i : i + 2]
        if c == "\n":
            nr += 1
            if zustand in ("zeile", "'", '"'):
                zustand = "code"
            i += 1
            continue
        if zustand == "code":
            if zwei == "/*":
                zustand, i = "block", i + 2
                continue
            if not css and zwei == "//":
                zustand, i = "zeile", i + 2
                continue
            if c in "'\"" or (c == "`" and not css):
                zustand = c
            i += 1
            continue
        if zustand == "block":
            if zwei == "*/":
                zustand, i = "code", i + 2
                continue
            stuecke.setdefault(nr, []).append(c)
            i += 1
            continue
        if zustand == "zeile":
            stuecke.setdefault(nr, []).append(c)
            i += 1
            continue
        # In einer Zeichenkette.
        if c == "\\":
            i += 2
            continue
        if c == zustand:
            zustand = "code"
        i += 1
    return [(z, "".join(t)) for z, t in sorted(stuecke.items())]


def spiegel_pruefen(ordner: Path) -> list[str]:
    """Punkt 10: was ins offene Ara-Kit geht, spricht nicht von innen.

    `src/` und `EINBAU.md` werden in das oeffentliche Ara-Kit gespiegelt. Ein
    Kommentar, der erklaert, WARUM ein Baustein so ist, gehoert dazu; einer,
    der sagt, in welcher Phase, fuer welchen Kunden oder auf wessen
    Entscheidung, erzaehlt dort von einem Plan, den niemand lesen kann, und
    von Kunden, die es nichts angeht. Der technische Grund bleibt, die
    Herkunft geht.
    """
    befunde: list[str] = []
    quelle = ordner / "src"
    dateien = sorted(
        d
        for endung in ("*.ts", "*.tsx", "*.css")
        for d in quelle.rglob(endung)
        if "__tests__" not in d.parts
    )
    for datei in dateien:
        text = datei.read_text(encoding="utf-8")
        name = datei.relative_to(ordner)
        for nr, zeile in enumerate(text.splitlines(), 1):
            for treffer in INTERN_UEBERALL.findall(zeile):
                befunde.append(f"{name}:{nr} nennt `{treffer}` -- das geht ins offene Ara-Kit")
        for nr, kommentar in kommentare(text, css=datei.suffix == ".css"):
            for treffer in INTERN_IM_KOMMENTAR.findall(kommentar):
                befunde.append(
                    f"{name}:{nr} verweist im Kommentar auf `{treffer}` -- "
                    "der Grund bleibt, die Herkunft geht"
                )
            if TRENNER_IM_KOMMENTAR.search(kommentar):
                befunde.append(
                    f"{name}:{nr} trennt im Kommentar mit einem Gedankenstrich -- "
                    "Komma, Doppelpunkt, Punkt oder Klammer"
                )
    einbau = ordner / "EINBAU.md"
    if einbau.is_file():
        for nr, zeile in enumerate(einbau.read_text(encoding="utf-8").splitlines(), 1):
            for muster in (INTERN_UEBERALL, INTERN_IM_KOMMENTAR):
                for treffer in muster.findall(zeile):
                    befunde.append(f"EINBAU.md:{nr} verweist auf `{treffer}` -- das geht ins offene Ara-Kit")
            if TRENNER_IN_PROSA.search(zeile):
                befunde.append(f"EINBAU.md:{nr} trennt mit einem Gedankenstrich")
    return befunde


def kunde_pruefen(wurzel: Path) -> list[str]:
    """Punkt 11: der Kundenname steht in keiner Datei des Repos."""
    try:
        aus = subprocess.run(
            ["git", "-C", str(wurzel), "ls-files", "-z"],
            capture_output=True,
            check=True,
        ).stdout.decode("utf-8")
        dateien = [wurzel / n for n in aus.split("\0") if n]
    except (OSError, subprocess.CalledProcessError):
        dateien = [
            d
            for d in wurzel.rglob("*")
            if d.is_file() and not {"node_modules", ".git", "dist"} & set(d.parts)
        ]
    befunde: list[str] = []
    for datei in sorted(dateien):
        try:
            text = datei.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        for nr, zeile in enumerate(text.splitlines(), 1):
            if KUNDE.search(zeile):
                befunde.append(
                    f"{datei.relative_to(wurzel)}:{nr} nennt den Kunden -- das Repo ist oeffentlich"
                )
    return befunde


def person_befunde(rel: str, text: str) -> list[str]:
    """Die Funde einer Datei (Punkt 12); `rel` ist der Pfad ab der Wurzel."""
    if PERSON_AUSNAHMEN.search(rel):
        return []
    muster = (
        (VORNAME, "nennt den Vornamen -- 'der Inhaber'"),
        (NACHNAME, "nennt den Nachnamen -- 'der Inhaber'"),
        (KONTO, "nennt das GitHub-Konto des Inhabers"),
        (HEIMPFAD, "nennt einen Pfad aus einem Heimordner"),
        (TAILNET, "nennt den Namen des echten Tailnets -- ein Beispielname"),
    )
    befunde: list[str] = []
    for nr, zeile in enumerate(text.splitlines(), 1):
        for regel, meldung in muster:
            if regel.search(zeile):
                befunde.append(f"{rel}:{nr} {meldung}")
    return befunde


def person_probe() -> list[str]:
    """Der Waechter an einer absichtlichen Probe: jede Regel muss anschlagen."""
    proben = (
        "# Entscheidung " + "Kol" + "ja vom 27.08.2026",
        "# das ist " + "Kol" + "jas Konto",
        "const name = 'kol" + "ja';",
        "Kol" + "ja " + "Sch" + "öpe",
        "https://github.com/kol" + "jaschoepe/anderes-repo",
        "cd /Use" + "rs/jemand/Code",
        "https://arasul.tail746" + "d9b.ts.net",
    )
    befunde = [p for p in proben if not person_befunde("probe.txt", p)]
    if person_befunde("LICENSE", proben[0]):
        befunde.append("LICENSE")
    if person_befunde("x.md", "https://github.com/kol" + "jaschoepe/arasul-jet/releases"):
        befunde.append("Release-Repo")
    return [f"Probe des Waechters schlaegt nicht an: {p!r}" for p in befunde]


def person_pruefen(wurzel: Path) -> list[str]:
    """Punkt 12: der Inhaber bleibt ungenannt, in jeder Textdatei des Repos."""
    try:
        aus = subprocess.run(
            ["git", "-C", str(wurzel), "ls-files", "-z"],
            capture_output=True,
            check=True,
        ).stdout.decode("utf-8")
        dateien = [wurzel / n for n in aus.split("\0") if n]
    except (OSError, subprocess.CalledProcessError):
        dateien = [
            d
            for d in wurzel.rglob("*")
            if d.is_file() and not {"node_modules", ".git", "dist"} & set(d.parts)
        ]
    befunde = person_probe()
    for datei in sorted(dateien):
        if not datei.is_file():
            continue
        try:
            text = datei.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        befunde.extend(person_befunde(datei.relative_to(wurzel).as_posix(), text))
    return befunde


def beispielapp_pruefen(wurzel: Path, fassung: str | None) -> list[str]:
    """Punkt 8: das Manifest der Beispielapp nennt die Fassung, die sie bekommt.

    Seit H6 sagt eine App in ihrem `app.json`, auf welcher Fassung der
    Bibliothek sie steht, und die Verwaltung des Geraets meldet eine, die
    aelter ist als die Shell. Die Beispielapp ist die einzige App in diesem
    Repo -- sie bekommt beim Einspielen das Buendel aus DIESEM Ordner
    (`scripts/util/marken-beilegen.sh`), also ist ihre Angabe nachpruefbar und
    nicht Vertrauenssache. Ohne diesen Punkt haette der Vorgang, fuer den H6
    gebaut ist, sein erstes falsches Beispiel im eigenen Repo.

    Fehlt die Datei, ist das kein Befund: die Beispielapp ist ein Testpaket
    und gehoert nicht zum Auslieferungsumfang -- im Artefakt liegt sie nicht.
    """
    manifest = wurzel / "tests" / "beispielapp" / "app.json"
    if not manifest.is_file() or not fassung:
        return []
    try:
        gelesen = json.loads(manifest.read_text(encoding="utf-8"))
    except json.JSONDecodeError as fehler:
        return [f"tests/beispielapp/app.json ist kein gueltiges JSON: {fehler}"]
    genannt = gelesen.get("marken")
    if genannt is None:
        return [
            "tests/beispielapp/app.json nennt kein `marken` -- die App bekommt "
            f"das Buendel dieser Bibliothek ({fassung}) und sagt es nicht"
        ]
    if genannt != fassung:
        return [
            f"tests/beispielapp/app.json nennt Fassung {genannt}, die Bibliothek "
            f"steht auf {fassung} -- sie bekommt beim Einspielen diese hier"
        ]
    return []


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--wurzel", default=".")
    args = p.parse_args()
    wurzel = Path(args.wurzel).resolve()
    ordner = wurzel / "packages" / "marken"
    quelle = ordner / "src"
    buendel = ordner / "browser" / "marken.js"

    befunde: list[str] = []

    if not quelle.is_dir():
        print(f"FEHLER  {quelle} gibt es nicht")
        return 1
    if not buendel.is_file():
        print(f"FEHLER  {buendel} fehlt -- `npm run marken` baut es")
        return 1

    gebuendelt = buendel.read_text(encoding="utf-8")

    # 1. Jeder ausgegebene Name steht im Buendel.
    #
    # Gefragt wird `browser.ts` und NICHT `index.ts`: das Buendel wird aus
    # `browser.ts` gebaut, und seit H3 sind die beiden nicht mehr dasselbe --
    # die Primitive gehen in `index.ts` hinaus und absichtlich nicht ins
    # Buendel (sie sind auf Tailwind geschrieben und saehen in einer App ohne
    # Bau nach nichts aus). Wer `index.ts` fragte, verlangte einen Bau, der
    # das Falsche traegt.
    erwartet = namen_aus(quelle / "browser.ts")
    ausgegeben = set()
    for block in re.findall(r"export\s*\{([^}]*)\}", gebuendelt):
        for teil in block.split(","):
            teil = teil.strip()
            if teil:
                ausgegeben.add(teil.split(" as ")[-1].strip())
    for name in sorted(erwartet - ausgegeben):
        befunde.append(f"{name} steht in der Quelle, aber nicht im Buendel -- `npm run marken`")

    # 2. Die Fassung.
    fassung = re.search(
        r"FASSUNG\s*=\s*['\"]([^'\"]+)['\"]", (quelle / "fassung.ts").read_text(encoding="utf-8")
    )
    if not fassung:
        befunde.append("src/fassung.ts nennt keine FASSUNG")
    elif f'"{fassung.group(1)}"' not in gebuendelt and f"'{fassung.group(1)}'" not in gebuendelt:
        befunde.append(
            f"Das Buendel traegt nicht die Fassung {fassung.group(1)} -- `npm run marken`"
        )

    # 3. Jede benutzte Klasse hat eine Regel.
    css = (quelle / "marken.css").read_text(encoding="utf-8")
    for datei in sorted(quelle.rglob("*.tsx")):
        text = datei.read_text(encoding="utf-8")
        for klasse in sorted(set(re.findall(r"['\"](ara-[\w-]+(?:__[\w-]+)?)['\"]", text))):
            if f".{klasse}" not in css:
                befunde.append(
                    f"{datei.relative_to(quelle)}: die Klasse {klasse} hat keine Regel in marken.css"
                )

    # 4. Keine Abhaengigkeit von der Shell.
    for datei in sorted(list(quelle.rglob("*.tsx")) + list(quelle.rglob("*.ts"))):
        for nr, zeile in enumerate(datei.read_text(encoding="utf-8").splitlines(), 1):
            if re.search(r"from\s+['\"]@/", zeile):
                befunde.append(
                    f"{datei.relative_to(quelle)}:{nr} importiert aus der Shell (@/) -- "
                    "die Bibliothek gehoert beiden Seiten"
                )

    # 5. Die Rueckfaelle stehen an ihrem Token in `theme.css`.
    befunde.extend(rueckfaelle_pruefen(css, wurzel))

    # 6. Keine Farbe ohne Token.
    befunde.extend(farbliterale(quelle))

    # 7. Kein Name doppelt.
    befunde.extend(doppelte_ausgaben(quelle))

    # 8. Die Beispielapp steht auf dieser Fassung (Phase H6).
    befunde.extend(beispielapp_pruefen(wurzel, fassung.group(1) if fassung else None))

    # 9. Text in Farbe haelt 4,5:1, in beiden Themen und auf Glas.
    befunde.extend(kontrast_pruefen(wurzel))

    # 10. Was ins offene Ara-Kit geht, spricht nicht von innen.
    befunde.extend(spiegel_pruefen(ordner))

    # 11. Der Kundenname steht nirgends im Repo.
    befunde.extend(kunde_pruefen(wurzel))

    # 12. Der Inhaber bleibt ungenannt, in jeder Textdatei.
    befunde.extend(person_pruefen(wurzel))

    primitive = sorted((quelle / "primitive").glob("*.tsx"))
    muster = sorted((quelle / "muster").glob("*.tsx"))
    print("")
    print("===  Marken (Designsystem)  ===")
    print(
        f"  Bausteine: {len(sorted(quelle.glob('*.tsx')))}, "
        f"Primitive: {len(primitive)}, "
        f"Muster: {len(muster)}, "
        f"Ausgaben im Buendel: {len(erwartet)}"
    )
    if befunde:
        for b in befunde:
            print(f"  FAIL  {b}")
        print("\n  RESULT: FAILED")
        return 1
    print("  PASS  Buendel, Fassung, Klassen, Grenzen, Rueckfaelle, Farben, Namen, Kontrast, Spiegel, Kundenname und der ungenannte Inhaber stimmen")
    print("\n  RESULT: PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
