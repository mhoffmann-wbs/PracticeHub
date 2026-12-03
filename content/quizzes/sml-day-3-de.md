---
id: sml-day-3-de
title: "SML Tag 3: Baseline-Modelle, Imputation und Entscheidungsbäume"
description: Baseline- und heuristische Modelle, Imputation, fit und predict und wie Entscheidungsbäume vorhersagen.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: de
translationOf: sml-day-3
set: supervised-ml
order: 3
visibility: hidden
authors: [mhoffmann-wbs]
---

## Was sind Beispiele für Baseline-Modelle? {#q-7vpu .multi}

- [x] Dummy-Modelle, die immer einfach die häufigste Klasse in den Trainingsdaten vorhersagen
- [x] Heuristische Modelle, die von Hand auf Basis von Domänenwissen und/oder einfacher Datenexploration gebaut werden
- [x] Sehr einfache ML-Modelle wie ein kleiner Entscheidungsbaum
- [ ] Hauptkomponentenanalyse zur Dimensionsreduktion

## Wozu dient ein heuristisches Modell? {#q-sftg .multi}

- [x] Um festzustellen, ob maschinelles Lernen überhaupt nötig ist
- [x] Um eine Baseline bereitzustellen, mit der man die Modellperformance vergleichen kann
- [x] Um ein Gefühl für das Problem zu bekommen, das der Algorithmus lösen muss
- [ ] Um deine Fähigkeiten als Analyst:in zu testen

## Was ist Imputation? {#q-fntg .single}

- [x] Die Methode, fehlende Werte für Modelle aufzufüllen, die nicht damit umgehen können
- [ ] Die Methode, nicht-numerische Daten in Zahlen umzuwandeln
- [ ] Die Methode, Daten so zu skalieren, dass sie alle auf einer vergleichbaren Skala liegen
- [ ] Die Methode, ein Modell an Daten anzupassen, damit es Vorhersagen treffen kann

## Was passiert, wenn wir .fit( ) ausführen, und welche Parameter werden benötigt? {#q-cqfn .single}

- [ ] Das Modell trifft mit den X-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X-Daten ein Modell (Mustererkennung)
- [ ] Das Modell trifft mit den X- und y-Daten eine Vorhersage (Musterausnutzung)
- [x] Der Algorithmus trainiert mit den X- und y-Daten ein Modell (Mustererkennung)

## Was passiert, wenn wir .predict( ) ausführen, und welche Parameter werden benötigt? {#q-j79d .single}

- [x] Das Modell trifft mit den X-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X-Daten ein Modell (Mustererkennung)
- [ ] Das Modell trifft mit den X- und y-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X- und y-Daten ein Modell (Mustererkennung)

## Was passiert, wenn ein Entscheidungsbaum zur Vorhersage von Daten verwendet wird? {#q-hbaq .single}

- [x] Jeder Entscheidungsknoten stellt den Daten eine Frage, die bestimmt, welchem Ast sie folgen. Am Ende wird das häufigste Label im Blattknoten vorhergesagt
- [ ] Jedem Datenpunkt werden alle Fragen des Baums gestellt. Vorhergesagt wird dann das häufigste Label unter allen Knoten, bei denen die Antwort „ja“ war
- [ ] Der Algorithmus erstellt für jeden Datenpunkt einen neuen Baum und sagt den Durchschnitt der Antworten der Blattknoten voraus
- [ ] Mit den Daten wird der Baum gegossen. Die Vorhersage hängt davon ab, ob der Baum wächst oder verwelkt
