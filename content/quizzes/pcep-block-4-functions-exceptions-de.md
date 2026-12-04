---
id: pcep-block-4-functions-exceptions-de
title: "PCEP-Block 4: Funktionen und Exceptions"
description: Rückgabewerte, Parameter und Argumente, Keyword-Argumente, Standardwerte, Rekursion, das Schlüsselwort global und die Hierarchie der eingebauten Exceptions.
courses: [data-science, data-analytics]
topics: [python, certification]
lang: de
translationOf: pcep-block-4-functions-exceptions
set: pcep
order: 4
visibility: hidden
---

## Was gibt eine Python-Funktion standardmäßig zurück? {#q-874e .single}

- [ ] `False`
- [ ] Einen leeren String
- [x] `None`
- [ ] `0`

## Welcher Aufruf verwendet Keyword-Argumente? {#q-4u43 .single}

- [ ] `func(3, 4)`
- [ ] `func(*3, **4)`
- [x] `func(a=3, b=4)`
- [ ] `func(3, b=4)`

## Welche Exception ist für einen ungültigen Listenindex am spezifischsten? {#q-w99g .single}

- [x] `IndexError`
- [ ] `ValueError`
- [ ] `TypeError`
- [ ] `LookupError`

## Was passiert, wenn eine Exception in einer Funktion nicht behandelt wird? {#q-l9e0 .single}

- [ ] Sie wird ignoriert
- [x] Sie wird an den Aufrufer weitergereicht
- [ ] Sie wird in `None` umgewandelt
- [ ] Die Funktion startet automatisch neu

## Was macht das Schlüsselwort `return` in einer Funktion? {#q-o1qr .single}

- [x] Es beendet die Funktion und gibt einen Wert zurück
- [ ] Es startet eine Rekursion
- [ ] Es importiert ein Modul
- [ ] Es erzeugt eine lokale Variable

## Was bedeutet Rekursion? {#q-dj4s .single}

- [ ] Eine Funktion, die `None` zurückgibt
- [x] Eine Funktion, die sich selbst aufruft
- [ ] Eine Funktion ohne Parameter
- [ ] Eine Funktion, die globale Variablen verwendet

## Parameter werden in einer Funktion definiert. Was sind Argumente? {#q-ch04 .single}

- [ ] Rückgabewerte
- [ ] Variablen innerhalb der Funktion
- [ ] Importierte Namen
- [x] Werte, die beim Funktionsaufruf übergeben werden

## Welcher Aufruf mischt Positions- und Keyword-Argumente ohne Fehler? {#q-ziko .single}

- [ ] `func(*1, **2)`
- [x] `func(1, b=2)`
- [ ] `func(1=a, 2=b)`
- [ ] `func(a=1, 2)`

## Welche der folgenden Funktionsdefinitionen verursacht in Python einen `SyntaxError`? {#q-4utt .single}

- [ ] `def func(b=1, a=2):`
- [ ] `def func(a, b=2):`
- [x] `def func(a=1, b):`
- [ ] `def func(a, b):`

## Welchen Datentyp gibt eine Funktion zurück, die explizit mehrere durch Kommas getrennte Werte zurückgibt, z. B. `return 1, 2, 3`? {#q-fcp5 .single}

- [ ] `list`
- [x] `tuple`
- [ ] `dict`
- [ ] `set`

## Wofür wird ein Standardwert eines Parameters verwendet? {#q-vuxq .single}

- [ ] Er löst eine Exception aus
- [ ] Er verdeckt eine globale Variable
- [ ] Er erzeugt eine Rekursion
- [x] Er macht ein Argument optional

## Was macht das Schlüsselwort `global`? {#q-i3r3 .single}

- [ ] Es importiert Namen aus einer anderen Datei
- [ ] Es erzeugt eine neue lokale Variable
- [x] Es erlaubt einer Funktion, eine globale Variable zu verwenden und dauerhaft zu ändern
- [ ] Es stoppt die Weitergabe von Exceptions

## Welche Klasse ist die Basis der meisten eingebauten Exceptions? {#q-piy7 .single}

- [ ] `LookupError`
- [x] `Exception`
- [ ] `ArithmeticError`
- [ ] `BaseException`

## Was ist die direkte Elternklasse der Klasse `Exception` in der Hierarchie der eingebauten Exceptions von Python? {#q-hsmd .single}

- [ ] `LookupError`
- [x] `BaseException`
- [ ] `StandardError`
- [ ] `RuntimeError`

## Welche Exception ist in Python eine direkte Unterklasse von `ArithmeticError`? {#q-qiar .single}

- [ ] `TypeError`
- [x] `ZeroDivisionError`
- [ ] `ValueError`
- [ ] `KeyError`

## Welche Exception ist eine abstrakte Basisklasse, die Fehler wie `KeyError` und `IndexError` zusammenfasst? {#q-p4fg .single}

- [ ] `TypeError`
- [x] `LookupError`
- [ ] `ValueError`
- [ ] `ArithmeticError`

## Welche zwei Exceptions erben direkt von `BaseException`? {#q-1jx0 .multi}

- [x] `KeyboardInterrupt`
- [ ] `TypeError`
- [ ] `ValueError`
- [x] `SystemExit`

## Welche Laufzeit-Exception löst Python bei der folgenden Operation aus: `int("12.34")`? {#q-vc7s .single}

- [x] `ValueError`
- [ ] `AttributeError`
- [ ] `TypeError`
- [ ] `SyntaxError`

## Welche Exception ist die abstrakte Basis für mathematische Fehler? {#q-r6z1 .single}

- [ ] `TypeError`
- [x] `ArithmeticError`
- [ ] `LookupError`
- [ ] `IndexError`

## Welche Exception löst Python bei der Anweisung `int("python")` aus? {#q-6kbo .single}

- [x] `ValueError`
- [ ] `NameError`
- [ ] `AttributeError`
- [ ] `TypeError`

## Welche Exception tritt bei einem fehlenden Dictionary-Schlüssel am wahrscheinlichsten auf? {#q-c87x .single}

- [ ] `TypeError`
- [x] `KeyError`
- [ ] `IndexError`
- [ ] `ValueError`

## Was fängt `Exception` üblicherweise ab? {#q-84z2 .single}

- [ ] `SystemExit` und `KeyboardInterrupt`
- [ ] Nur Syntaxfehler
- [x] Die meisten normalen Fehler
- [ ] Nur Rekursionsfehler
