---
id: sml-day-17-de
title: "SML Tag 17: Metriken für Klassifikation"
description: Wann Accuracy täuscht, Precision und Recall, Klassenungleichgewicht, Metriken für Regression und Klassifikation.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
lang: de
translationOf: sml-day-17
set: supervised-ml
order: 18
visibility: hidden
authors: [mhoffmann-wbs]
---

## Wann ist Accuracy nicht das beste Maß für die Modellleistung? {#q-aolr .multi}

- [x] Wenn einige Klassen in den Trainingsdaten deutlich häufiger vorkommen, das Modell aber trotzdem bei Minderheitsklassen gut abschneiden soll
- [x] Wenn die Folgen von False Positives und False Negatives unterschiedlich schwer wiegen
- [x] Bei der Evaluation von Regressionsmodellen (Modelle, die Zahlen statt Klassen vorhersagen)
- [ ] Wenn die Metrik für ein nicht-technisches Publikum verständlich sein soll

## Was misst Precision? {#q-2c9r .single}

- [ ] Wie viel Prozent der tatsächlich positiven Fälle korrekt klassifiziert wurden
- [x] Wie viel Prozent der positiven Vorhersagen korrekt klassifiziert wurden
- [ ] Den Prozentsatz aller Fehler, die False Negatives waren
- [ ] Den Prozentsatz aller Fehler, die False Positives waren

## Was misst Recall? {#q-fp4k .single}

- [x] Welcher Prozentsatz der tatsächlich positiven Fälle korrekt klassifiziert wurde
- [ ] Welcher Prozentsatz der positiven Vorhersagen korrekt klassifiziert wurde
- [ ] Der Prozentsatz aller Fehler, die False Negatives waren
- [ ] Der Prozentsatz aller Fehler, die False Positives waren

## Warum ist Klassenungleichgewicht ein Problem? {#q-45ra .single}

- [x] Das Modell lernt nicht, Minderheitsklassen zu erkennen, weil Erfolge bei ihnen die Accuracy kaum steigern
- [ ] Modelle neigen dazu, die Minderheitsklasse zu overfitten
- [ ] Die Berechnung der Accuracy teilt durch 0 und ist dadurch unbrauchbar
- [ ] Ein hoher Recall erfordert einen stärkeren Rückgang der Accuracy als bei ausgeglichenen Klassen

## Was ist eine Metrik für Regression? {#q-g580 .multi}

- [ ] Accuracy
- [x] RMSE
- [ ] F1
- [x] MSE

## Was ist eine Metrik für Klassifikation? {#q-gavd .multi}

- [x] Precision
- [ ] R2
- [x] Recall
- [ ] MAPE
