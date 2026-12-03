---
id: sml-day-5-de
title: "SML Tag 5: Data Leakage und Kreuzvalidierung"
description: Was Data Leakage ist und wie du es vermeidest, Kreuzvalidierung und was der CV-Score bewertet.
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
lang: de
translationOf: sml-day-5
set: supervised-ml
order: 5
visibility: hidden
authors: [mhoffmann-wbs]
---

## Was ist Data Leakage? {#q-9f20 .single}

- [x] Wenn das Modell irgendwie Zugriff auf Informationen über den Test bekommt, die es bei Vorhersagen in der echten Welt nicht hätte
- [ ] Wenn Informationen im gelabelten Datensatz beschädigt werden oder verloren gehen
- [ ] Wenn das Modell die Trainingsdaten falsch klassifiziert
- [ ] Wenn Daten anfangen, aus dem Computer zu tropfen

## Wie können wir Data Leakage verhindern? {#q-5urw .multi}

- [x] Indem wir die Testdaten bei der Datenexploration nicht ansehen
- [ ] Indem wir die Modellkomplexität beschränken (Regularisierung)
- [x] Indem wir das Modell nicht als Reaktion auf die Testperformance verändern
- [x] Indem wir mit Kreuzvalidierung die Fähigkeit des Modells zu generalisieren bewerten, ohne die Testdaten zu verwenden

## Was ist Kreuzvalidierung? {#q-jnlt .single}

- [ ] Eine Methode, die Hyperparameter automatisch einstellt
- [ ] Ein Optimierungsalgorithmus, der Modellparameter effizient anpasst, damit sie zu den Daten passen
- [ ] Eine Methode, bei der wir einen Teil der Daten als „Validierungsdaten“ zurückhalten und unsere Modelle für den Rest des Tuning-Prozesses darauf testen
- [x] Eine Methode, bei der wir Modelle mit denselben Hyperparametern auf verschiedenen Teilmengen der Trainingsdaten trainieren und auf den übrigen Trainingsdaten testen

## Warum ist Kreuzvalidierung für das Hyperparameter-Tuning hilfreich? {#q-uphv .single}

- [ ] Sie erzeugt das beste Modell, indem sie es durch wiederholtes Training verfeinert
- [ ] Sie erzeugt viele Modelle mit unterschiedlichen Hyperparametern und liefert uns das beste
- [x] Wir können die Generalisierungsleistung messen, ohne die Testdaten zu verwenden
- [ ] Sie kann uns sagen, ob ein mit bestimmten Hyperparametern trainiertes Modell underfittet hat, indem man die Scores aller Fits mit diesen Einstellungen vergleicht

## Was bewertet der CV-Score? {#q-7fiu .multi}

- [ ] Ein bestimmtes Modell
- [x] Den Algorithmus und seine Hyperparameter
- [x] Die Entscheidungen bei der Vorverarbeitung
- [x] Die Datenbereinigung
