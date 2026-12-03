---
id: sml-metrics-kelvin-de
title: Bewertungsmetriken (Kelvin)
description: "Metriken für Regression und Klassifikation: RMSE, MAE, MAPE, R², Precision, Recall, F1, ROC AUC und Balanced Accuracy."
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
lang: de
translationOf: sml-metrics-kelvin
set: sml-instructor-quizzes
order: 6
visibility: hidden
authors: [mhoffmann-wbs]
---

## Wobei hilft dir RMSE zu verstehen? {#q-1kz6 .single}

- [ ] Wie viele Cluster vorhanden sind
- [ ] Welche Features am wichtigsten sind
- [x] Wie weit Vorhersagen von den tatsächlichen Werten entfernt sind
- [ ] Wie ausgewogen die Klassen sind

## Worauf konzentriert sich Precision? {#q-yopg .single}

- [ ] Wie viele Positive übersehen wurden
- [ ] Wie gut das Modell zu den Trainingsdaten passt
- [x] Wie oft positive Vorhersagen richtig sind
- [ ] Wie viele Labels das Modell vorhersagt

## Worauf konzentriert sich Recall? {#q-s5ne .single}

- [ ] Wie nah die Fehler an null liegen
- [ ] Wie viele Features das Modell verwendet
- [x] Wie viele tatsächliche Positive gefunden werden
- [ ] Wie oft negative Vorhersagen richtig sind

## Welche Metrik ist das harmonische Mittel aus Precision und Recall? {#q-ng67 .single}

- [ ] ROC AUC
- [ ] Log Loss
- [x] F1-Score
- [ ] Accuracy

## Wann ist Accuracy eine schwache Metrik? {#q-ofy4 .single}

- [ ] Wenn Labels verrauscht sind
- [x] Bei Klassenungleichgewicht
- [ ] Wenn es viele Features gibt
- [ ] Wenn das Modell linear ist

## Was hilft ROC AUC zu vergleichen? {#q-quh2 .single}

- [ ] Trainingsgeschwindigkeit
- [ ] Anzahl der Cluster
- [x] Klassentrennung über alle Schwellenwerte hinweg
- [ ] Feature-Importance

## Was sagt dir MAE? {#q-viym .single}

- [ ] Wie viele Features redundant sind
- [ ] Wie viele Samples falsch gelabelt sind
- [x] Durchschnittliche Größe der Vorhersagefehler
- [ ] Wie gut die Wahrscheinlichkeiten kalibriert sind

## Wofür wird MAPE hauptsächlich verwendet? {#q-q1fh .single}

- [ ] Binäre Klassifikation
- [ ] Ausreißer sichtbar machen
- [ ] Kompaktheit von Clustern messen
- [x] Fehler in anschauliche Zahlen umrechnen

## Was zeigt die Konfusionsmatrix? {#q-xwzy .single}

- [x] Wie sich Fehler auf die Klassen verteilen
- [ ] Wie viel Varianz das Modell erklärt
- [ ] Wie viele Features fehlen
- [ ] Wie schnell das Modell trainiert

## Welche Standardmetrik wird bei Regression verwendet? {#q-jauf .single}

- [ ] RMSE
- [ ] Balanced Accuracy
- [ ] Accuracy
- [x] R2

## Welche Standardmetrik wird bei Klassifikation verwendet? {#q-4lev .single}

- [x] Accuracy
- [ ] R2
- [ ] StandardScaler
- [ ] StratifiedKFold

## Warum Balanced Accuracy verwenden? {#q-zzo2 .single}

- [ ] Um die Qualität von Wahrscheinlichkeiten zu messen
- [x] Um unausgewogene Klassen zu berücksichtigen
- [ ] Um alle Regressionsmetriken zu ersetzen
- [ ] Um das Training zu beschleunigen

## Was beschreibt R2? {#q-havr .single}

- [ ] Wie oft Vorhersagen positiv sind
- [ ] Wie viele Klassen vorhanden sind
- [ ] Wie groß die Residuen im Durchschnitt sind
- [x] Wie viel Varianz erklärt wird

## Was betont der mittlere quadratische Fehler (MSE)? {#q-7i0p .single}

- [ ] Nur die Anzahl der Samples
- [x] Große Fehler stärker
- [ ] Korrelation zwischen Features
- [ ] Korrekte Klassifikationsraten

## Was bedeutet Klassenungleichgewicht? {#q-2125 .single}

- [ ] Gruppen bleiben in ihrer natürlichen Gruppierung
- [ ] Größe der Cluster
- [x] Es gibt eine Mehrheitsklasse
- [ ] Beide Klassen sind gleich groß
