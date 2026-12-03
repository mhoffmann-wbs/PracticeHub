---
id: sml-day-11-de
title: "SML Tag 11: Die schweren Fragen"
description: "Die Fragen aus der ersten Woche, bei denen die meisten danebenlagen: Baselines, Varianz, Rauschen, Komplexität, Kreuzvalidierung und Precision."
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: de
translationOf: sml-day-11
set: supervised-ml
order: 11
visibility: hidden
authors: [mhoffmann-wbs]
---

## Was sind Beispiele für Baseline-Modelle? {#q-g3p4 .multi}

- [x] Dummy-Modelle, die immer einfach die häufigste Klasse in den Trainingsdaten vorhersagen
- [x] Heuristische Modelle, die von Hand auf Basis von Domänenwissen und/oder einfacher Datenexploration gebaut werden
- [x] Sehr einfache ML-Modelle wie ein kleiner Entscheidungsbaum
- [ ] Hauptkomponentenanalyse zur Dimensionsreduktion

## Was bedeutet es, wenn ein Algorithmus eine hohe Varianz hat? {#q-d3z7 .single}

- [ ] Der Bias des Modells ist zu niedrig, deshalb underfittet es
- [ ] Der Bias des Modells ist zu hoch, deshalb overfittet es
- [ ] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat underfittet
- [x] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat overfittet

## Welche der folgenden Dinge sind Quellen von Rauschen? {#q-3lq6 .multi}

- [x] Abweichungen von Mustern durch Zufall
- [x] Ursachen, die einem Muster folgen, aber im vorliegenden Datensatz nicht erkennbar sind
- [x] Instanzen, die zu spezifisch sind, um zu generalisieren
- [ ] Data Leakage

## Was passiert, wenn wir in unseren Modellen mehr Komplexität zulassen? {#q-f46n .multi}

- [x] Die Trainings-Accuracy steigt (fast) immer
- [ ] Die Test-Accuracy sinkt (fast) immer
- [x] Das Modell overfittet mit höherer Wahrscheinlichkeit
- [x] Das Modell kann nuanciertere Muster in den Daten erkennen

## Was ist Kreuzvalidierung? {#q-6c3c .single}

- [ ] Eine Methode, die Hyperparameter automatisch einstellt
- [ ] Ein Optimierungsalgorithmus, der Modellparameter effizient anpasst, damit sie zu den Daten passen
- [ ] Eine Methode, bei der wir einen Teil der Daten als „Validierungsdaten“ zurückhalten und unsere Modelle für den Rest des Tuning-Prozesses darauf testen
- [x] Eine Methode, bei der wir Modelle mit denselben Hyperparametern auf verschiedenen Teilmengen der Trainingsdaten trainieren und auf den übrigen Trainingsdaten testen

## Was bewertet der CV-Score? {#q-8grw .multi}

- [ ] Ein bestimmtes Modell
- [x] Den Algorithmus und seine Hyperparameter
- [x] Die Entscheidungen bei der Vorverarbeitung
- [x] Die Datenbereinigung

## Was misst Precision? {#q-cthq .single}

- [ ] Wie viel Prozent der tatsächlich positiven Fälle korrekt klassifiziert wurden
- [x] Wie viel Prozent der positiven Vorhersagen korrekt klassifiziert wurden
- [ ] Den Prozentsatz aller Fehler, die False Negatives waren
- [ ] Den Prozentsatz aller Fehler, die False Positives waren
