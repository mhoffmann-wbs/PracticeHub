---
id: sml-day-4-de
title: "SML Tag 4: Bias, Varianz, Komplexität und Regularisierung"
description: Overfitting und Underfitting, Bias, Varianz und Rauschen, Modellkomplexität, max_depth und Regularisierung.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: de
translationOf: sml-day-4
set: supervised-ml
order: 4
visibility: hidden
authors: [mhoffmann-wbs]
---

## Wenn die Trainings-Accuracy deutlich höher ist als die Test-Accuracy, ist das ein Zeichen dafür, dass … {#q-ulet .single}

- [x] das Modell overfittet hat
- [ ] das Modell underfittet hat
- [ ] das Modell noch nicht an die Trainingsdaten angepasst wurde
- [ ] beim Train-Test-Split ein Fehler passiert ist

## Was bedeutet es, wenn ein Algorithmus einen hohen Bias hat? {#q-k12h .single}

- [ ] Das Modell macht systematische Fehler, es hat overfittet
- [x] Das Modell macht systematische Fehler, es hat underfittet
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb underfittet es
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb overfittet es

## Was bedeutet es, wenn ein Algorithmus eine hohe Varianz hat? {#q-4z4z .single}

- [ ] Der Bias des Modells ist zu niedrig, deshalb underfittet es
- [ ] Der Bias des Modells ist zu hoch, deshalb overfittet es
- [ ] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat underfittet
- [x] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat overfittet

## Was ist Rauschen? {#q-8fi4 .single}

- [x] Rauschen sind unregelmäßige Schwankungen in den Daten, die keinen erkennbaren, für die gesamte Grundgesamtheit geltenden Mustern folgen
- [ ] Rauschen ist notwendig, damit das Modell generalisierende Vorhersagen treffen kann
- [ ] Rauschen beschreibt, wie unsicher ein Modell bei seinen Vorhersagen ist
- [ ] Rauschen ist eine Performance-Metrik, die bewertet, wie gut das Modell mit Randfällen und Ausreißern umgeht

## Welche der folgenden Dinge sind Quellen von Rauschen? {#q-t1tb .multi}

- [x] Abweichungen von Mustern durch Zufall
- [x] Ursachen, die einem Muster folgen, aber im vorliegenden Datensatz nicht erkennbar sind
- [x] Instanzen, die zu spezifisch sind, um zu generalisieren
- [ ] Data Leakage

## Was passiert, wenn wir in unseren Modellen mehr Komplexität zulassen? {#q-6pf9 .multi}

- [x] Die Trainings-Accuracy steigt (fast) immer
- [ ] Die Test-Accuracy sinkt (fast) immer
- [x] Das Modell overfittet mit höherer Wahrscheinlichkeit
- [x] Das Modell kann nuanciertere Muster in den Daten erkennen

## Wozu dient max_depth? {#q-pmuh .single}

- [ ] max_depth maximiert die Anzahl der Fragen, die der Baum stellen kann, und erhöht so seine Komplexität
- [x] max_depth begrenzt die Komplexität eines Entscheidungsbaums und reduziert so Overfitting
- [ ] max_depth setzt eine feste Obergrenze für die Größe der Blattknoten eines Entscheidungsbaums
- [ ] max_depth legt im Voraus eine bestimmte Anzahl an Fragen fest, die der Baum den Daten stellt

## Was ist Regularisierung? {#q-8dqn .single}

- [x] Eine Methode, Overfitting zu reduzieren, indem man die Komplexität des Modells begrenzt
- [ ] Eine Vorverarbeitungsmethode, die die Varianz der Daten verringert
- [ ] Eine Methode, bei der der Data Scientist einen Teil der Daten als „Validierungsdaten“ zurückhält, um Overfitting zu reduzieren
- [ ] Eine Vorverarbeitungsmethode, die die Varianz in den Daten erhöht

## Welche drei davon sind die wichtigsten Fehlerquellen? (wähle drei) {#q-c1ys .multi}

- [x] Bias
- [x] Varianz
- [x] Rauschen
- [ ] Data Leakage
