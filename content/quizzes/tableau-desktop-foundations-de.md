---
id: tableau-desktop-foundations-de
title: Tableau Desktop Foundations – Übungsquiz
description: "Eine Wiederholung zu Tableau Desktop: Diagramme, Dimensionen und Kennzahlen, gepackte Arbeitsmappen, geografische Rollen, Filter, Verknüpfungen, Beziehungen und Vereinigungen, Gruppen, Achsen, Hierarchien, Sortierung, Tabellenberechnungen und Storys."
courses: [data-analytics]
topics: [tableau]
lang: de
translationOf: tableau-desktop-foundations
set: tableau-practice
order: 9
visibility: hidden
authors: [mhoffmann-wbs]
---

## Welches Diagramm entsteht, wenn du dieselbe Kennzahl doppelt anklickst? {#q-jyp8 .single}

- [ ] Ein Streudiagramm
- [x] Ein Balkendiagramm
- [ ] Eine Karte
- [ ] Eine Hierarchie

## Bei welchem Diagramm- bzw. Markierungstyp ist die Option „Größe“ nicht verfügbar, um einzelne Markierungen zu skalieren? {#q-ojt5 .single}

- [x] Flächendiagramm
- [ ] Form-Markierung
- [ ] Balkendiagramm
- [ ] Kreis-Markierung

## Wo schaltest du Animationen für Arbeitsblatt bzw. Arbeitsmappe ein oder aus, und welche zwei Animationsstile gibt es? {#q-1oe6 .single}

- [ ] Arbeitsblatt > Aktionen; Sofort und Verzögert
- [ ] Analyse > Animationen; Linear und Exponentiell
- [ ] Dashboard > Objekte; Schnell und Langsam
- [x] Format > Animationen; Gleichzeitig und Sequenziell

## Welche Aussagen zu einer gepackten Tableau-Arbeitsmappe (.twbx) sind richtig? {#q-swen .multi}

- [x] Sie ist nicht mehr mit den ursprünglichen lokalen Dateiquellen verknüpft, die im Paket enthalten sind.
- [x] Sie wird mit der Endung .twbx gespeichert.
- [ ] Sie lässt sich nur in Tableau Server öffnen.
- [ ] Sie verschlüsselt alle Daten, sodass niemand den Inhalt einsehen kann.
- [x] Sie kann Hintergrundbilder und Extraktdateien enthalten.
- [x] Sie enthält die Arbeitsmappe zusammen mit den zugehörigen lokalen Dateidatenquellen.

## Welche der folgenden Optionen sind gültige geografische Rollen in Tableau? Wähle drei aus. {#q-kwpx .multi}

- [ ] Discount
- [ ] Kennzahlnamen
- [x] Postleitzahl
- [x] Bundesland/Kanton/Provinz
- [ ] Profit
- [x] Stadt

## Welche Aussagen sind richtig? Wähle zwei aus. {#q-s5m8 .multi}

- [ ] DATETRUNC() gibt einen String-Wert zurück.
- [ ] CONTAINS() gibt die Anzahl der übereinstimmenden Zeichen zurück.
- [x] DATETRUNC('month', TODAY()) kann den ersten Tag des aktuellen Monats zurückgeben.
- [ ] TODAY([Order Date]) ist eine gültige Syntax, um ein Datumsfeld mit dem heutigen Datum zu vergleichen.
- [x] CONTAINS([Product Name], "chair") gibt einen booleschen Wert zurück.

## Welche Registerkarten können im Dialog für Dimensionsfilter erscheinen? {#q-8psp .multi}

- [x] Oben (Top)
- [x] Platzhalter (Wildcard)
- [ ] Relatives Datum
- [ ] Wertebereich
- [x] Allgemein
- [x] Bedingung

## Wie erstellst du in Tableaus aktuellem Datenmodell eine Verknüpfung (Join)? {#q-6q5t .single}

- [x] Eine logische Tabelle öffnen, um die physische Ebene aufzurufen, und dann physische Tabellen über übereinstimmende Felder und eine Verknüpfungsart verknüpfen.
- [ ] Format > Tabellen verknüpfen verwenden.
- [ ] Zwei Tabellen auf die logische Ebene ziehen, woraufhin Tableau automatisch eine Verknüpfung erstellt.
- [ ] Eine Kennzahl in der Ansicht auf eine andere Kennzahl ziehen.

## In welchen Fällen sind Beziehungen in der Regel besser geeignet als Verknüpfungen (Joins)? Wähle zwei aus. {#q-7sts .multi}

- [ ] Wenn du Zeilen aus Tabellen mit derselben Spaltenstruktur anhängen musst.
- [x] Wenn Tabellen eine unterschiedliche Detailgenauigkeit haben und Tableau die korrekte Aggregation beibehalten soll.
- [x] Wenn du das Risiko unerwünschter Duplikate oder von Datenverlust durch eine feste Verknüpfung verringern möchtest.
- [ ] Wenn du vor der Analyse ausdrücklich eine flache physische Tabelle benötigst.

## Welche Aussagen zu Beziehungen sind richtig? Wähle drei aus. {#q-cu3d .multi}

- [x] Beziehungen werden zwischen logischen Tabellen definiert.
- [ ] Beziehungen erfordern eine feste Verknüpfungsart wie Inner, Left, Right oder Full Outer.
- [ ] Beziehungen erzeugen immer eine einzelne Tabelle auf Zeilenebene, bevor die Analyse beginnt.
- [x] Tableau kann während der Analyse anhand der in der Ansicht verwendeten Felder passende Verknüpfungen wählen.
- [x] Verbundene Tabellen bleiben getrennt, statt zu einer physischen Tabelle zusammengeführt zu werden.

## Welche Aussagen zu Dimensionen sind richtig? Wähle drei aus. {#q-utct .multi}

- [ ] Dimensionen werden standardmäßig aggregiert.
- [x] Dimensionen werden verwendet, um Daten zu gruppieren, zu segmentieren oder zu kategorisieren.
- [x] Dimensionen beeinflussen die Detailgenauigkeit der Ansicht.
- [ ] Dimensionen erzeugen immer stetige Achsen.
- [x] Dimensionen sind typischerweise qualitative Felder wie Namen, Datumsangaben oder geografische Felder.

## Wo treten unerwünschte doppelte Zeilen am ehesten auf? {#q-73ef .single}

- [x] Bei einer Verknüpfung (Join) zwischen physischen Tabellen, besonders bei unterschiedlicher Detailgenauigkeit
- [ ] Bei einer Beziehung zwischen logischen Tabellen
- [ ] Bei einer Hierarchie
- [ ] Bei einem Story-Punkt

## Du hast zwei Monatstabellen mit denselben Spalten und vereinigst sie in Tableau per Union. Welche Aussage ist richtig? {#q-47gf .single}

- [ ] Eine Vereinigung erfordert eine Verknüpfungsklausel und eine Verknüpfungsart.
- [x] Eine Vereinigung wird in der physischen Ebene erstellt; vereinigte physische Tabellen verhalten sich in der Analyse wie eine logische Tabelle.
- [ ] Eine Vereinigung ist dasselbe wie ein Diagramm mit dualer Achse.
- [ ] Eine Vereinigung wird zwischen logischen Tabellen in der Beziehungsebene erstellt.

## Wie kannst du direkt aus Markierungen in einer Ansicht eine Gruppe erstellen? Wähle zwei aus. {#q-opd5 .multi}

- [ ] Eine Beziehung auf der Seite „Datenquelle“ erstellen.
- [x] Markierungen auswählen, rechtsklicken und „Gruppe“ wählen.
- [ ] Die Farblegende bearbeiten.
- [ ] Eine Kennzahl auf „Größe“ ziehen.
- [x] Markierungen auswählen und in der QuickInfo oder der Symbolleiste auf das Gruppen-/Büroklammer-Symbol klicken.

## Ein stetiger Farbbereich ist schwer zu lesen, weil der Verlauf zu schwach ist. Was kann ihn klarer machen? {#q-j4ah .single}

- [ ] Die Aggregation ausschalten
- [x] Im Dialog „Farben bearbeiten“ die abgestufte Farbe (Stepped Color) verwenden
- [ ] Jede Kennzahl in eine Dimension umwandeln
- [ ] Die Legende ausblenden

## Wie erstellst du eine kombinierte Achse (Blended Axis) für mehrere Kennzahlen? {#q-9nuv .single}

- [ ] Daten > Neue Vereinigung verwenden.
- [ ] Rechtsklick auf die Registerkarte des Arbeitsblatts und „Duplizieren“ wählen.
- [x] Eine Kennzahl auf eine vorhandene Achse ziehen, bis Tableau anzeigt, dass die Kennzahlen eine Achse teilen.
- [ ] Eine Dimension auf „Form“ ziehen.

## Wie kannst du ein Diagramm mit dualer Achse erstellen? {#q-glts .single}

- [ ] Eine Wildcard-Vereinigung verwenden.
- [ ] Zwei Dimensionen in „Zeilen“ legen.
- [ ] Einen Story-Punkt erstellen.
- [x] Eine zweite Kennzahl hinzufügen und „Duale Achse“ wählen oder die zweite Kennzahl an den Rand der Ansicht ziehen, bis Tableau eine zweite Achse erzeugt.

## Wie erstellst du in Tableau ein einfaches Streudiagramm? {#q-ccn6 .single}

- [ ] Nur ein Datumsfeld verwenden.
- [ ] Eine Dimension in „Spalten“ und eine Dimension in „Zeilen“ legen.
- [ ] Eine geografische Rolle auf „Detail“ legen.
- [x] Eine Kennzahl in „Spalten“ und eine andere Kennzahl in „Zeilen“ legen.

## Welcher Diagrammtyp lässt sich nur mit Kennzahlen und ohne Dimension erstellen? {#q-pe06 .single}

- [ ] Treemap
- [ ] Gestapeltes Balkendiagramm nach Kategorie
- [ ] Gefüllte Karte
- [x] Streudiagramm

## Wie erstellst du eine Hierarchie im Datenbereich? {#q-d2r0 .single}

- [ ] Format > Animationen verwenden.
- [ ] Analyse > Summen verwenden.
- [x] Ein Feld ziehen und direkt auf einem anderen Feld ablegen.
- [ ] Eine Kennzahl auf „Farbe“ ziehen.

## Wo kannst du in Tableau sortieren? {#q-af0p .multi}

- [x] Manuell per Drag-and-drop von Kopfzeilen oder Legendeneinträgen
- [x] Sortierschaltflächen in der Symbolleiste
- [x] Menü der Feld-Pille / Option „Sortieren“
- [x] Sortiersteuerelemente an Kopfzeilen oder Achsen in der Ansicht
- [ ] Nur auf der Seite „Datenquelle“

## Wie wendest du eine schnelle Tabellenberechnung an? {#q-f1sp .single}

- [ ] Die Seite „Datenquelle“ öffnen und eine Beziehung erstellen.
- [x] Rechtsklick auf eine Kennzahl-Pille, „Schnelle Tabellenberechnung“ wählen und dann eine Option wie „Laufende Summe“ oder „Prozent der Gesamtsumme“ auswählen.
- [ ] Format > Story wählen.
- [ ] Eine geografische Rolle zuweisen.

## Was ist ein Story-Punkt in Tableau? {#q-kcg5 .single}

- [ ] Ein berechnetes Feld.
- [x] Ein einzelner Punkt bzw. Schritt innerhalb einer Tableau-Story, der meist eine Ansicht, ein Dashboard oder Text enthält.
- [ ] Eine einzelne Markierung in einem Streudiagramm.
- [ ] Eine Datenverbindung.
