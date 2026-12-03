---
id: sml-recap-yanish-2-de
title: SML-Wiederholung Teil 2 (Yanish)
description: Wiederholung von Klassifikationsmetriken, Modellauswahl, Regression, Feature-Auswahl und Feature Engineering, Ausdrucksstärke und induktivem Bias.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation, feature-engineering]
lang: de
translationOf: sml-recap-yanish-2
set: sml-instructor-quizzes
order: 3
visibility: hidden
authors: [mhoffmann-wbs]
---

## Wann ist Accuracy nicht das beste Maß für die Modellleistung? {#q-a75a .multi}

- [x] Wenn einige Klassen in den Trainingsdaten deutlich häufiger vorkommen, das Modell aber trotzdem bei Minderheitsklassen gut abschneiden soll
- [x] Wenn die Folgen von False Positives und False Negatives unterschiedlich schwer wiegen
- [x] Bei der Evaluation von Regressionsmodellen (Modelle, die Zahlen statt Klassen vorhersagen)
- [ ] Wenn die Metrik für ein nicht-technisches Publikum verständlich sein soll

## Warum ist Klassenungleichgewicht ein Problem? {#q-g9ov .single}

- [x] Das Modell lernt nicht, Minderheitsklassen zu erkennen, weil Erfolge bei ihnen die Accuracy kaum steigern
- [ ] Modelle neigen dazu, die Minderheitsklasse zu overfitten
- [ ] Die Berechnung der Accuracy teilt durch 0 und ist dadurch unbrauchbar
- [ ] Ein hoher Recall erfordert einen stärkeren Rückgang der Accuracy als bei ausgeglichenen Klassen

## Was ist eine Metrik für Klassifikation? {#q-ihyu .multi}

- [x] Precision
- [ ] R2
- [x] Recall
- [ ] MAPE

## Was misst Precision? {#q-gv2p .single}

- [ ] Wie viel Prozent der tatsächlich positiven Fälle korrekt klassifiziert wurden
- [x] Wie viel Prozent der positiven Vorhersagen korrekt klassifiziert wurden
- [ ] Den Prozentsatz aller Fehler, die False Negatives waren
- [ ] Den Prozentsatz aller Fehler, die False Positives waren

## Was misst Recall? {#q-bgg6 .single}

- [x] Welcher Prozentsatz der tatsächlich positiven Fälle korrekt klassifiziert wurde
- [ ] Welcher Prozentsatz der positiven Vorhersagen korrekt klassifiziert wurde
- [ ] Der Prozentsatz aller Fehler, die False Negatives waren
- [ ] Der Prozentsatz aller Fehler, die False Positives waren

## Was ist eine Metrik für Regression? {#q-ymks .multi}

- [ ] Accuracy
- [x] RMSE
- [ ] F1
- [x] MSE

## Welches der folgenden Modelle ist ein lineares Modell? {#q-zvyz .single}

- [x] Logistische Regression
- [ ] Entscheidungsbaum
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifier mit dem Standardkernel (RBF)

## Wie trifft KNN seine Vorhersagen? {#q-wfgb .single}

- [x] Indem eine vorgegebene Anzahl der Trainingsdaten, die dem neuen Datenpunkt am nächsten liegen, darüber abstimmt, wie er klassifiziert wird
- [ ] Indem alle Trainingsdaten innerhalb eines vorgegebenen Radius darüber abstimmen, wie er klassifiziert wird
- [ ] Indem die Distanz zu allen Trainingsdaten berechnet und eine nach Distanz gewichtete Abstimmung durchgeführt wird
- [ ] Indem die Daten mithilfe von Zentroiden gruppiert und nach der Mehrheit im Cluster klassifiziert werden

## Wie beeinflussen die verschiedenen Kernel das SVC-Modell? {#q-mn62 .multi}

- [x] Sie bestimmen, welche Art von „Raumtransformationen“ verwendet werden kann, um die Daten linear trennbar zu machen
- [x] Sie bestimmen, ob das Modell nicht-lineare Muster erfassen kann oder nicht
- [x] Sie können die Rechenzeit für Training und Vorhersage drastisch verändern
- [x] Sie bestimmen, ob das Modell die Wichtigkeit jedes Features messen kann (über das Attribut .coef_)

## Was ist bei der Wahl eines Modells wichtig? {#q-ou6g .multi}

- [x] Ob das Modell nur lineare Muster vorhersagen kann
- [x] Die Zeit, die das Training des Modells braucht
- [x] Ob das Modell mit der begrenzten Menge an verfügbaren Trainingsdaten gut arbeiten kann
- [x] Die Zeit, die das Modell für Vorhersagen braucht

## Was ist der Unterschied zwischen Regression und Klassifikation? {#q-i1z2 .multi}

- [x] Statt einen Schwellenwert zwischen Klassen zu ziehen, versucht das Modell, eine „Trendlinie“ an die Daten anzupassen
- [x] Die Fehlermetriken sind unterschiedlich
- [x] Die Modelle sagen kontinuierliche statt diskrete Werte voraus
- [x] Für Regressionsprobleme muss man andere Algorithmen (oder andere Versionen von Algorithmen) verwenden

## Welche der folgenden Fehlermetriken ist für ein nicht-technisches Publikum intuitiv verständlich? {#q-0656 .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Welche der folgenden Fehlermetriken ist in sklearn der Standard? {#q-dmvo .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Was zählt als Feature Engineering? {#q-04m6 .multi}

- [x] Eine neue Spalte „month“ und eine Spalte „year“ aus dem Datum erstellen, an dem das Haus verkauft wurde
- [x] Eine Spalte „floor“ erstellen, indem man die erste Ziffer der „room_number“ nimmt
- [x] Eine Spalte „neighborhood_population“ erstellen, indem man über die Spalte „neighborhood“ Daten von außerhalb des ursprünglichen Datensatzes dazujoint
- [x] Eine Spalte erstellen, die die Wohnfläche mit der (encodierten) overall_quality multipliziert

## Warum führen wir eine Feature-Auswahl durch? {#q-e5lr .multi}

- [x] Zu viele Features können zu Overfitting führen
- [x] Manche Modelle lassen sich von unnützen Features ablenken
- [x] Bessere Recheneffizienz
- [x] Um den Fluch der Dimensionalität zu bekämpfen

## Was kann Lasso (L1), was Ridge (L2) nicht kann? {#q-5w68 .single}

- [ ] Die Koeffizienten des Modells beschränken
- [ ] Regularisierung, die Overfitting reduziert
- [ ] Die Komplexität des Modells verringern
- [x] Feature-Auswahl, indem einige Koeffizienten auf 0 gesetzt werden

## Wie funktioniert SelectKBest? {#q-jrhw .single}

- [ ] Es passt ein Modell an die Daten an, fragt dann das Modell, welche Features am hilfreichsten waren, und behält die besten „K“ Features
- [x] Es sortiert die Features nach ihrem statistischen Zusammenhang mit der Zielvariable und behält die besten „K“ Features
- [ ] Es passt rekursiv ein Modell an und entfernt jeweils das Feature, das das Modell als am wenigsten hilfreich einstuft, bis nur noch „K“ Features übrig sind
- [ ] Es entfernt Features, die mit anderen Prädiktoren korreliert sind, bis nur noch „K“ Features übrig sind

## Woran erkennst du, ob ein Modell mit SelectFromModel oder RFE verwendet werden kann? {#q-sj3n .single}

- [x] Zu den Attributen des Modells gehört entweder coef_ oder feature_importances_
- [ ] Zu den Attributen des Modells gehört feature_importances_
- [ ] Das Modell hat den Hyperparameter feature_importances_
- [ ] Zu den Attributen des Modells gehört entweder feature_importances_ oder feature_weights_

## Wenn du ein KNN-Modell trainierst, welches Modell ist für die Feature-Auswahl mit SelectFromModel am sinnvollsten? {#q-jt6k .single}

- [x] Entscheidungsbaum
- [ ] Lasso
- [ ] SVM(kernel='poly')
- [ ] KNN

## Ein ausdrucksstärkeres Modell … {#q-um7g .multi}

- [x] hat mehr Mühe, auf unbekannte Daten zu extrapolieren
- [x] braucht mehr Daten, um gut zu generalisieren
- [x] kann eine größere Vielfalt an Mustern erfassen
- [x] overfittet mit höherer Wahrscheinlichkeit

## Welche der folgenden Aussagen über induktive Biases stimmen? {#q-z6y3 .multi}

- [x] Sie sind Einschränkungen bei den Arten von Mustern, die das Modell erkennen kann
- [x] Sie enthalten implizite Annahmen wie „wenn ein bisschen gut ist, ist mehr noch besser“
- [x] Sie können (unter den richtigen Bedingungen) Modellen helfen, auf unbekannte Daten zu extrapolieren
- [ ] Starke induktive Biases können zu Overfitting führen
