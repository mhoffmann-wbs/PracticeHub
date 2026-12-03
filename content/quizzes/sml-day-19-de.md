---
id: sml-day-19-de
title: "SML Tag 19: Wiederholung"
description: Fragen zu allen Themen des Kurses, von der Einführung bis zur fortgeschrittenen Kreuzvalidierung.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: de
translationOf: sml-day-19
set: supervised-ml
order: 20
visibility: hidden
authors: [mhoffmann-wbs]
---

## Einführung in überwachtes maschinelles Lernen {#q-vgab .info}

## Welche der folgenden Aussagen beschreiben den Unterschied zwischen unüberwachtem und überwachtem maschinellem Lernen korrekt? {#q-taxt .multi}

- [x] SML setzt voraus, dass die Daten mit den richtigen Vorhersagen gelabelt sind
- [x] Wir können messen, wie „korrekt“ ein SML-Modell ist
- [ ] SML und UML können dieselben Aufgaben lösen, aber SML hat in der Regel eine höhere Performance
- [ ] UML läuft ohne Überwachung, während SML einen Menschen braucht, der jede Vorhersage des Modells bewertet

## Was ist der Unterschied zwischen Prädiktoren und Zielvariablen? {#q-mrtk .single}

- [ ] Prädiktoren sind numerisch, Zielvariablen sind kategorial
- [ ] Prädiktoren sind kategorial, Zielvariablen sind numerisch
- [x] Mit Prädiktoren sagt man die Zielvariablen voraus
- [ ] Mit Zielvariablen sagt man die Prädiktoren voraus

## Was ist ein Train-Test-Split? {#q-d8cr .single}

- [x] Eine Methode, um zu testen, ob ein Modell generalisieren kann: Ein Teil der Daten wird zurückgehalten, das Modell wird darauf nicht trainiert, sondern getestet
- [ ] Eine Art von Machine-Learning-Algorithmus, der die Daten wiederholt in Gruppen aufteilt
- [ ] Der Schritt, in dem wir die Prädiktoren von ihren Labels trennen
- [ ] Die Unterscheidung zwischen der Phase, in der wir Modelle trainieren, und der Phase, in der wir sie in der echten Welt einsetzen

## Baseline-Modelle, Imputation und Entscheidungsbäume {#q-fyli .info}

## Was ist Imputation? {#q-8nz4 .single}

- [x] Die Methode, fehlende Werte für Modelle aufzufüllen, die nicht damit umgehen können
- [ ] Die Methode, nicht-numerische Daten in Zahlen umzuwandeln
- [ ] Die Methode, Daten so zu skalieren, dass sie alle auf einer vergleichbaren Skala liegen
- [ ] Die Methode, ein Modell an Daten anzupassen, damit es Vorhersagen treffen kann

## Was passiert, wenn wir .fit( ) ausführen, und welche Parameter werden benötigt? {#q-8fzd .single}

- [ ] Das Modell trifft mit den X-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X-Daten ein Modell (Mustererkennung)
- [ ] Das Modell trifft mit den X- und y-Daten eine Vorhersage (Musterausnutzung)
- [x] Der Algorithmus trainiert mit den X- und y-Daten ein Modell (Mustererkennung)

## Was passiert, wenn wir .predict( ) ausführen, und welche Parameter werden benötigt? {#q-hym1 .single}

- [x] Das Modell trifft mit den X-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X-Daten ein Modell (Mustererkennung)
- [ ] Das Modell trifft mit den X- und y-Daten eine Vorhersage (Musterausnutzung)
- [ ] Der Algorithmus trainiert mit den X- und y-Daten ein Modell (Mustererkennung)

## Bias, Varianz, Komplexität und Regularisierung {#q-gios .info}

## Wenn die Trainings-Accuracy deutlich höher ist als die Test-Accuracy, ist das ein Zeichen dafür, dass … {#q-gsnd .single}

- [x] das Modell overfittet hat
- [ ] das Modell underfittet hat
- [ ] das Modell noch nicht an die Trainingsdaten angepasst wurde
- [ ] beim Train-Test-Split ein Fehler passiert ist

## Was bedeutet es, wenn ein Algorithmus einen hohen Bias hat? {#q-9xus .single}

- [ ] Das Modell macht systematische Fehler, es hat overfittet
- [x] Das Modell macht systematische Fehler, es hat underfittet
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb underfittet es
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb overfittet es

## Was bedeutet es, wenn ein Algorithmus eine hohe Varianz hat? {#q-hb5f .single}

- [ ] Der Bias des Modells ist zu niedrig, deshalb underfittet es
- [ ] Der Bias des Modells ist zu hoch, deshalb overfittet es
- [ ] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat underfittet
- [x] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat overfittet

## Was ist Rauschen? {#q-0zbz .single}

- [x] Rauschen sind unregelmäßige Schwankungen in den Daten, die keinen erkennbaren, für die gesamte Grundgesamtheit geltenden Mustern folgen
- [ ] Rauschen ist notwendig, damit das Modell generalisierende Vorhersagen treffen kann
- [ ] Rauschen beschreibt, wie unsicher ein Modell bei seinen Vorhersagen ist
- [ ] Rauschen ist eine Performance-Metrik, die bewertet, wie gut das Modell mit Randfällen und Ausreißern umgeht

## Was passiert, wenn wir in unseren Modellen mehr Komplexität zulassen? {#q-6qv6 .multi}

- [x] Die Trainings-Accuracy steigt (fast) immer
- [ ] Die Test-Accuracy sinkt (fast) immer
- [x] Das Modell overfittet mit höherer Wahrscheinlichkeit
- [x] Das Modell kann nuanciertere Muster in den Daten erkennen

## Was ist Regularisierung? {#q-pc6z .single}

- [x] Eine Methode, Overfitting zu reduzieren, indem man die Komplexität des Modells begrenzt
- [ ] Eine Vorverarbeitungsmethode, die die Varianz der Daten verringert
- [ ] Eine Methode, bei der der Data Scientist einen Teil der Daten als „Validierungsdaten“ zurückhält, um Overfitting zu reduzieren
- [ ] Eine Vorverarbeitungsmethode, die die Varianz in den Daten erhöht

## Data Leakage und Kreuzvalidierung {#q-yuhg .info}

## Was ist Kreuzvalidierung? {#q-3lgg .single}

- [ ] Eine Methode, die Hyperparameter automatisch einstellt
- [ ] Ein Optimierungsalgorithmus, der Modellparameter effizient anpasst, damit sie zu den Daten passen
- [ ] Eine Methode, bei der wir einen Teil der Daten als „Validierungsdaten“ zurückhalten und unsere Modelle für den Rest des Tuning-Prozesses darauf testen
- [x] Eine Methode, bei der wir Modelle mit denselben Hyperparametern auf verschiedenen Teilmengen der Trainingsdaten trainieren und auf den übrigen Trainingsdaten testen

## Encoding {#q-ic0g .info}

## Was ist Encoding? {#q-7q3t .single}

- [ ] Der Prozess, für jede Kategorie einer kategorialen Spalte eine neue Spalte zu erstellen
- [ ] Der Prozess, Daten zu kategorisieren
- [ ] Der Prozess, fehlende Werte in einem Datensatz aufzufüllen
- [x] Der Prozess, nicht-numerische Features in Zahlen umzuwandeln

## Wann verwendest du One-Hot-Encoding? {#q-tin1 .multi}

- [x] Wenn alle zu encodenden Kategorien gleich verschieden voneinander sind
- [ ] Wenn du die Reihenfolge der Kategorien erhalten willst
- [x] Wenn die Kategorien keine Reihenfolge haben
- [x] Wenn du nicht-numerische Daten numerisch darstellen willst

## Leistungsmetriken für Klassifikation {#q-4ta2 .info}

## Wann ist Accuracy nicht das beste Maß für die Modellleistung? {#q-l37w .multi}

- [x] Wenn einige Klassen in den Trainingsdaten deutlich häufiger vorkommen, das Modell aber trotzdem bei Minderheitsklassen gut abschneiden soll
- [x] Wenn die Folgen von False Positives und False Negatives unterschiedlich schwer wiegen
- [x] Bei der Evaluation von Regressionsmodellen (Modelle, die Zahlen statt Klassen vorhersagen)
- [ ] Wenn die Metrik für ein nicht-technisches Publikum verständlich sein soll

## Was misst Precision? {#q-cvey .single}

- [ ] Wie viel Prozent der tatsächlich positiven Fälle korrekt klassifiziert wurden
- [x] Wie viel Prozent der positiven Vorhersagen korrekt klassifiziert wurden
- [ ] Den Prozentsatz aller Fehler, die False Negatives waren
- [ ] Den Prozentsatz aller Fehler, die False Positives waren

## Was misst Recall? {#q-0y4q .single}

- [x] Welcher Prozentsatz der tatsächlich positiven Fälle korrekt klassifiziert wurde
- [ ] Welcher Prozentsatz der positiven Vorhersagen korrekt klassifiziert wurde
- [ ] Der Prozentsatz aller Fehler, die False Negatives waren
- [ ] Der Prozentsatz aller Fehler, die False Positives waren

## Warum ist Klassenungleichgewicht ein Problem? {#q-ahxg .single}

- [x] Das Modell lernt nicht, Minderheitsklassen zu erkennen, weil Erfolge bei ihnen die Accuracy kaum steigern
- [ ] Modelle neigen dazu, die Minderheitsklasse zu overfitten
- [ ] Die Berechnung der Accuracy teilt durch 0 und ist dadurch unbrauchbar
- [ ] Ein hoher Recall erfordert einen stärkeren Rückgang der Accuracy als bei ausgeglichenen Klassen

## Modellauswahl {#q-zcdm .info}

## Welches der Modelle, die wir behandelt haben, ist ein lineares Modell? {#q-1viw .single}

- [x] Logistic Regression
- [ ] Entscheidungsbaum
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifier mit dem Standard-Kernel (RBF)

## Was ist bei der Wahl eines Modells wichtig? {#q-yl2v .multi}

- [x] Ob das Modell nur lineare Muster vorhersagen kann
- [x] Die Zeit, die das Training des Modells braucht
- [x] Ob das Modell mit der begrenzten Menge an verfügbaren Trainingsdaten gut arbeiten kann
- [x] Die Zeit, die das Modell für Vorhersagen braucht

## Einführung in die Regression {#q-o3e2 .info}

## Was ist der Unterschied zwischen Regression und Klassifikation? {#q-ol10 .multi}

- [x] Statt einen Schwellenwert zwischen Klassen zu ziehen, versucht das Modell, eine „Trendlinie“ an die Daten anzupassen
- [x] Die Fehlermetriken sind unterschiedlich
- [x] Die Modelle sagen kontinuierliche statt diskrete Werte voraus
- [x] Für Regressionsprobleme muss man andere Algorithmen (oder andere Versionen von Algorithmen) verwenden

## Welche der folgenden Fehlermetriken ist für ein nicht-technisches Publikum intuitiv verständlich? {#q-ggi7 .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Welche der folgenden Fehlermetriken ist in sklearn der Standard? {#q-cq9v .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Feature-Auswahl und Feature Engineering {#q-3zys .info}

## Warum führen wir eine Feature-Auswahl durch? {#q-cfa0 .multi}

- [x] Zu viele Features können zu Overfitting führen
- [x] Manche Modelle lassen sich von unnützen Features ablenken
- [x] Bessere Recheneffizienz
- [x] Um den Fluch der Dimensionalität zu bekämpfen

## Was zählt als Feature Engineering? {#q-p3qn .multi}

- [x] Eine neue Spalte „month“ und eine Spalte „year“ aus dem Datum erstellen, an dem das Haus verkauft wurde
- [x] Eine Spalte „floor“ erstellen, indem man die erste Ziffer der „room_number“ nimmt
- [x] Eine Spalte „neighborhood_population“ erstellen, indem man über die Spalte „neighborhood“ Daten von außerhalb des ursprünglichen Datensatzes dazujoint
- [x] Eine Spalte erstellen, die die Wohnfläche mit der (encodierten) overall_quality multipliziert

## Fortgeschrittene Kreuzvalidierung {#q-la4z .info}

## Welche Kreuzvalidierungsmethode ist wichtig, wenn es seltene Klassen in der Zielvariable gibt? {#q-3uus .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode bewertet Modelle nur danach, wie gut sie Ereignisse vorhersagen, die nach den Daten liegen, auf denen sie trainiert wurden? {#q-u2zu .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [x] TimeSeriesSplit
