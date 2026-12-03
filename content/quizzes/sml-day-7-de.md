---
id: sml-day-7-de
title: "SML Tag 7: Modellauswahl"
description: Lineare Modelle, wie KNN vorhersagt, SVC-Kernel und worauf du bei der Modellauswahl achtest.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: de
translationOf: sml-day-7
set: supervised-ml
order: 7
visibility: hidden
authors: [mhoffmann-wbs]
---

## Welches der Modelle, die wir behandelt haben, ist ein lineares Modell? {#q-i0ar .single}

- [x] Logistic Regression
- [ ] Entscheidungsbaum
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifier mit dem Standard-Kernel (RBF)

## Wie trifft KNN seine Vorhersagen? {#q-enuw .single}

- [x] Indem eine vorgegebene Anzahl der Trainingsdaten, die dem neuen Datenpunkt am nächsten liegen, darüber abstimmt, wie er klassifiziert wird
- [ ] Indem alle Trainingsdaten innerhalb eines vorgegebenen Radius darüber abstimmen, wie er klassifiziert wird
- [ ] Indem die Distanz zu allen Trainingsdaten berechnet und eine nach Distanz gewichtete Abstimmung durchgeführt wird
- [ ] Indem die Daten mithilfe von Zentroiden gruppiert und nach der Mehrheit im Cluster klassifiziert werden

## Wie beeinflussen die verschiedenen Kernel das SVC-Modell? {#q-c9ca .multi}

- [x] Sie bestimmen, welche Art von „Raumtransformationen“ verwendet werden kann, um die Daten linear trennbar zu machen
- [x] Sie bestimmen, ob das Modell nicht-lineare Muster erfassen kann oder nicht
- [x] Sie können die Rechenzeit für Training und Vorhersage drastisch verändern
- [x] Sie bestimmen, ob das Modell die Wichtigkeit jedes Features messen kann (über das Attribut .coef_)

## Was ist bei der Wahl eines Modells wichtig? {#q-b13p .multi}

- [x] Ob das Modell nur lineare Muster vorhersagen kann
- [x] Die Zeit, die das Training des Modells braucht
- [x] Ob das Modell mit der begrenzten Menge an verfügbaren Trainingsdaten gut arbeiten kann
- [x] Die Zeit, die das Modell für Vorhersagen braucht
