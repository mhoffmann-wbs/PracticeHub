---
id: pcep-block-3-data-collections-de
title: "PCEP-Block 3: Strings, Listen, Tupel und Dictionaries"
description: Listenmethoden, Slicing, Comprehensions und Kopieren, Tupel und Unveränderlichkeit, Zugriff auf Dictionaries und ihre Methoden, Anführungszeichen, Slicing und Escape-Sequenzen bei Strings.
courses: [data-science, data-analytics]
topics: [python, certification]
lang: de
translationOf: pcep-block-3-data-collections
set: pcep
order: 3
visibility: hidden
---

## Welche Listenmethode fügt ein Element am Ende hinzu? {#q-lycl .single}

- [ ] `insert()`
- [x] `append()`
- [ ] `sort()`
- [ ] `remove()`

## Was gibt `len([1, 2, 3, 4])` zurück? {#q-zxf8 .single}

- [ ] `3`
- [ ] `5`
- [x] `4`
- [ ] Fehler

## Welcher Datentyp ist unveränderlich? Wähle zwei Antworten. {#q-mo4w .multi}

- [x] Funktion
- [ ] Dictionary
- [x] Tupel
- [ ] Liste

## Welche Methode gibt alle Schlüssel eines Dictionaries zurück? {#q-e1ty .single}

- [ ] `.values()`
- [ ] `.items()`
- [x] `.keys()`
- [ ] `.get()`

## Welche Listenmethode fügt ein Element an einer bestimmten Position ein? {#q-8t2z .single}

- [ ] `extend()`
- [ ] `pop()`
- [x] `insert()`
- [ ] `append()`

## Was gibt dieser Slice zurück: `[10, 20, 30, 40][1:3]`? {#q-uscf .single}

- [ ] `[30, 40]`
- [ ] `[20, 30, 40]`
- [ ] `[10, 20]`
- [x] `[20, 30]`

## Welcher Operator prüft, ob ein Wert in einer Liste enthalten ist? {#q-ur6b .single}

- [ ] `is`
- [ ] `contains`
- [ ] `has`
- [x] `in`

## Was gibt `sorted([3, 1, 2])` zurück? {#q-zjy7 .single}

- [ ] `[3, 2, 1]`
- [x] `[1, 2, 3]`
- [ ] Es verändert nur die ursprüngliche Liste
- [ ] `(1, 2, 3)`

## Welcher Code erzeugt eine List Comprehension? {#q-jm22 .single}

- [ ] `{x for x in range(3)}`
- [ ] `[for x in range(3)]`
- [x] `[x for x in range(3)]`
- [ ] `(x for x in range(3))`

## Wie entfernst du das Element an Index 2 dauerhaft aus einer Liste, wenn du es nicht behalten willst? {#q-1h2j .single}

- [ ] `items.delete(2)`
- [x] `del items[2]`
- [ ] `pop(items[2])`
- [ ] `remove(items[2])`

## Was ist das Ergebnis, wenn man eine Liste per Zuweisung kopiert, z. B. `list1 = list2`? {#q-fh8r .single}

- [x] Eine Referenz auf dieselbe Liste
- [ ] Eine neue, unabhängige Liste
- [ ] Eine leere Liste
- [ ] Eine Tupel-Kopie

## Welche Struktur ist eine Liste in einer Liste? {#q-hno4 .single}

- [x] Matrix
- [ ] Vektor
- [ ] Tupel
- [ ] String

## Welche Aussage über Tupel stimmt? {#q-n4hh .single}

- [ ] Sie können nach der Erstellung geändert werden
- [ ] Sie speichern immer Strings
- [x] Sie sind unveränderlich
- [ ] Sie können nicht indiziert werden

## Welchen Typ hat `(5)` in Python? {#q-o392 .single}

- [ ] `str`
- [ ] `tuple`
- [x] `int`
- [ ] `list`

## Welches ist ein gültiges Tupel mit einem Element? {#q-azel .single}

- [ ] `[1,]`
- [ ] `(1)`
- [x] `(1,)`
- [ ] `{1,}`

## Was kann in einem Tupel verschachtelt werden? {#q-bdgo .single}

- [ ] Nur Strings
- [x] Eine Liste
- [ ] Nur Tupel
- [ ] Nur Zahlen

## Wie greifst du in einem Dictionary über den Schlüssel auf einen Wert zu? {#q-rpgh .single}

- [ ] `dict[key:]`
- [ ] `dict(key)`
- [x] `dict[key]`
- [ ] `dict.value(key)`

## Welche Methode gibt die Schlüssel-Wert-Paare eines Dictionaries zurück? {#q-y9u6 .single}

- [ ] `values()`
- [ ] `keys()`
- [x] `items()`
- [ ] `pairs()`

## Welcher Ausdruck prüft, ob ein Schlüssel in einem Dictionary existiert? {#q-u0bx .single}

- [ ] `key has dict`
- [x] `key in dict`
- [ ] `dict in key`
- [ ] `dict contains key`

## Was macht `dict.pop('a')`? {#q-da0v .single}

- [ ] Es kopiert das Dictionary
- [ ] Es sortiert das Dictionary
- [x] Es entfernt den Schlüssel `'a'` und gibt dessen Wert zurück
- [ ] Es fügt den Schlüssel `'a'` hinzu

## Was ist das Ergebnis von `len({'a': 1, 'b': 2})`? {#q-xbik .single}

- [ ] `3`
- [ ] `1`
- [ ] Fehler
- [x] `2`

## Welcher String ist mit einem Apostroph korrekt geschrieben? {#q-x0ok .single}

- [x] `'It\'s fine'`
- [ ] `"It/'s fine"`
- [ ] `'It's fine'`
- [ ] `'It\s fine'`

## Was gibt `"Python"[1:4]` zurück? {#q-bh4m .single}

- [x] `yth`
- [ ] `ytho`
- [ ] `thon`
- [ ] `Pyt`

## Welche Aussage über Strings stimmt? {#q-ak2w .single}

- [x] Sie sind unveränderlich
- [ ] Sie verwenden immer doppelte Anführungszeichen
- [ ] Man kann sie nicht per Slicing zerteilen
- [ ] Sie sind veränderlich

## Welche Escape-Sequenz erzeugt in einem String einen Zeilenumbruch? {#q-1u0q .single}

- [ ] `\\`
- [ ] `\t`
- [x] `\n`
- [ ] `\r`
