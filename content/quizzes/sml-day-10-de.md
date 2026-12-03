---
id: sml-day-10-de
title: "SML Tag 10: Feature-Auswahl und Feature Engineering"
description: Warum du Features auswählst, Feature Engineering, SelectKBest, SelectFromModel und RFE.
courses: [data-science]
topics: [machine-learning, supervised-learning, feature-engineering]
lang: de
translationOf: sml-day-10
set: supervised-ml
order: 10
visibility: hidden
authors: [mhoffmann-wbs]
---

## Warum führen wir eine Feature-Auswahl durch? {#q-c4ko .multi}

- [x] Zu viele Features können zu Overfitting führen
- [x] Manche Modelle lassen sich von unnützen Features ablenken
- [x] Bessere Recheneffizienz
- [x] Um den Fluch der Dimensionalität zu bekämpfen

## Was zählt als Feature Engineering? {#q-flnu .multi}

- [x] Eine neue Spalte „month“ und eine Spalte „year“ aus dem Datum erstellen, an dem das Haus verkauft wurde
- [x] Eine Spalte „floor“ erstellen, indem man die erste Ziffer der „room_number“ nimmt
- [x] Eine Spalte „neighborhood_population“ erstellen, indem man über die Spalte „neighborhood“ Daten von außerhalb des ursprünglichen Datensatzes dazujoint
- [x] Eine Spalte erstellen, die die Wohnfläche mit der (encodierten) overall_quality multipliziert

## Wie funktioniert SelectKBest? {#q-svx7 .single}

- [ ] Es passt ein Modell an die Daten an, fragt dann das Modell, welche Features am hilfreichsten waren, und behält die besten „K“ Features
- [x] Es sortiert die Features nach ihrem statistischen Zusammenhang mit der Zielvariable und behält die besten „K“ Features
- [ ] Es passt rekursiv ein Modell an und entfernt jeweils das Feature, das das Modell als am wenigsten hilfreich einstuft, bis nur noch „K“ Features übrig sind
- [ ] Es entfernt Features, die mit anderen Prädiktoren korreliert sind, bis nur noch „K“ Features übrig sind

## Woran erkennst du, ob ein Modell mit SelectFromModel oder RFE verwendet werden kann? {#q-i9v8 .single}

- [x] Zu den Attributen des Modells gehört entweder coef_ oder feature_importances_
- [ ] Zu den Attributen des Modells gehört feature_importances_
- [ ] Das Modell hat den Hyperparameter feature_importances_
- [ ] Zu den Attributen des Modells gehört entweder feature_importances_ oder feature_weights_

## Wenn du ein KNN-Modell trainierst, welches Modell ist für die Feature-Auswahl mit SelectFromModel am sinnvollsten? {#q-uhlv .single}

- [x] Entscheidungsbaum
- [ ] Lasso
- [ ] SVM(kernel='poly')
- [ ] KNN
