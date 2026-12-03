---
id: sml-day-9-de
title: "SML Tag 9: Einführung in die Regression"
description: Regression im Vergleich zur Klassifikation, Fehlermetriken für Regression und was Lasso kann, was Ridge nicht kann.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
lang: de
translationOf: sml-day-9
set: supervised-ml
order: 9
visibility: hidden
authors: [mhoffmann-wbs]
---

## Was ist der Unterschied zwischen Regression und Klassifikation? {#q-mnbk .multi}

- [x] Statt einen Schwellenwert zwischen Klassen zu ziehen, versucht das Modell, eine „Trendlinie“ an die Daten anzupassen
- [x] Die Fehlermetriken sind unterschiedlich
- [x] Die Modelle sagen kontinuierliche statt diskrete Werte voraus
- [x] Für Regressionsprobleme muss man andere Algorithmen (oder andere Versionen von Algorithmen) verwenden

## Welche der folgenden Fehlermetriken ist für ein nicht-technisches Publikum intuitiv verständlich? {#q-nqqp .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Welche der folgenden Fehlermetriken ist in sklearn der Standard? {#q-85s4 .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Was kann Lasso (L1), was Ridge (L2) nicht kann? {#q-y87i .single}

- [ ] Die Koeffizienten des Modells beschränken
- [ ] Regularisierung, die Overfitting reduziert
- [ ] Die Komplexität des Modells verringern
- [x] Feature-Auswahl, indem einige Koeffizienten auf 0 gesetzt werden
