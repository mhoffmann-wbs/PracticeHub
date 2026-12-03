---
id: sml-day-13-de
title: "SML Tag 13: Ausdrucksstärke, induktiver Bias und Ensemble-Methoden"
description: Ausdrucksstarke Modelle und induktive Biases, Ensemble-Methoden, Bagging und Boosting, AdaBoost und Gradient Boosting.
courses: [data-science]
topics: [machine-learning, supervised-learning, ensemble-methods]
lang: de
translationOf: sml-day-13
set: supervised-ml
order: 13
visibility: hidden
authors: [mhoffmann-wbs]
---

## Ein ausdrucksstärkeres Modell … {#q-01w1 .multi}

- [x] hat mehr Mühe, auf unbekannte Daten zu extrapolieren
- [x] braucht mehr Daten, um gut zu generalisieren
- [x] kann eine größere Vielfalt an Mustern erfassen
- [x] overfittet mit höherer Wahrscheinlichkeit

## Welche der folgenden Aussagen über induktive Biases stimmen? {#q-kb7d .multi}

- [x] Sie sind Einschränkungen bei den Arten von Mustern, die das Modell erkennen kann
- [x] Sie enthalten implizite Annahmen wie „wenn ein bisschen gut ist, ist mehr noch besser“
- [x] Sie können (unter den richtigen Bedingungen) Modellen helfen, auf unbekannte Daten zu extrapolieren
- [ ] Starke induktive Biases können zu Overfitting führen

## Ensemble-Methoden {#q-e6pt .info}

## Was sind Ensemble-Methoden? {#q-jbc8 .single}

- [ ] Ensemble-Methoden randomisieren Trainingsprozesse, um Overfitting zu reduzieren
- [ ] Ensemble-Methoden benötigen mehrere Entscheidungsbäume
- [x] Ensemble-Methoden sind alle Methoden, die mehrere Modelle kombinieren
- [ ] Bei Ensemble-Methoden arbeiten Teams von Data Scientists zusammen

## Was ist Bagging? {#q-ml36 .single}

- [ ] Bagging bedeutet, die Vorhersagen vieler randomisierter Bäume zu mitteln
- [ ] Bagging bedeutet, dass eine Reihe von Modellen nacheinander die Fehler der vorherigen Modelle korrigiert
- [x] Bagging bedeutet, dass mehrere Modelle auf zufälligen Teilmengen der Daten trainiert und ihre Vorhersagen dann gemittelt werden
- [ ] Bagging bedeutet, die Vorhersagen vieler Modelle zu mitteln

## Was ist Boosting? {#q-80kg .single}

- [ ] Beim Boosting werden nacheinander Bäume trainiert, die die Fehler der vorherigen Bäume vorhersagen, um deren Fehler schrittweise zu korrigieren
- [x] Beim Boosting werden Modelle trainiert, die in einer Abfolge die Fehler der vorherigen Modelle korrigieren
- [ ] Beim Boosting nutzen Modelle parallele Verarbeitung, um effizienter zu trainieren und vorherzusagen
- [ ] Beim Boosting arbeiten viele Modelle zusammen, um eine Vorhersage zu treffen

## Was ist der Unterschied zwischen AdaBoost und GradientBoost? {#q-cora .multi}

- [x] AdaBoost kann jede Art von Modell verwenden, GradientBoost muss Bäume verwenden
- [x] AdaBoost wird mit der Zielvariable trainiert, GradientBoost wird mit den Residuen des vorherigen Modells als Zielvariable trainiert
- [x] AdaBoost macht eine Vorhersage mit einer gewichteten Summe, bei GradientBoost haben alle Modelle bei der Vorhersage das gleiche Gewicht
- [x] Bei AdaBoost erhalten Datenpunkte, die vorherige Modelle der Abfolge schlecht vorhergesagt haben, beim Trainieren des nächsten Modells mehr Gewicht

## Welche der folgenden Aussagen sind Unterschiede zwischen Bagging und Boosting? {#q-ca4g .multi}

- [ ] Boosting-Ensembles haben schwache Schätzer, Bagging-Ensembles nicht
- [x] Boosting-Ensembles haben schwache Schätzer mit hohem Bias, Bagging-Ensembles haben schwache Schätzer mit hoher Varianz
- [ ] Boosting-Ensembles haben schwache Schätzer mit hoher Varianz, Bagging-Ensembles haben schwache Schätzer mit hohem Bias
- [x] Bagging-Ensembles können ihre Schätzer parallel trainieren, Boosting-Ensembles müssen sie nacheinander trainieren
