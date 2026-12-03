---
id: sml-full-recap-de
title: "SML: komplette Wiederholung"
description: Ein bis zwei Fragen zu jedem Thema des Kurses, von der Einführung bis zur verschachtelten Kreuzvalidierung.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: de
translationOf: sml-full-recap
set: sml-instructor-quizzes
order: 1
visibility: hidden
authors: [mhoffmann-wbs]
---

## Einführung in überwachtes maschinelles Lernen {#q-1zb8 .info}

## Welche der folgenden Aussagen beschreiben den Unterschied zwischen unüberwachtem und überwachtem maschinellem Lernen korrekt? {#q-mgq5 .multi}

- [x] SML setzt voraus, dass die Daten mit den richtigen Vorhersagen gelabelt sind
- [x] Wir können messen, wie „korrekt“ ein SML-Modell ist
- [ ] SML und UML können dieselben Aufgaben lösen, aber SML hat in der Regel eine höhere Performance
- [ ] UML läuft ohne Überwachung, während SML einen Menschen braucht, der jede Vorhersage des Modells bewertet

## Was ist der Unterschied zwischen Prädiktoren und Zielvariablen? {#q-67vw .single}

- [ ] Prädiktoren sind numerisch, Zielvariablen sind kategorial
- [ ] Prädiktoren sind kategorial, Zielvariablen sind numerisch
- [x] Mit Prädiktoren sagt man die Zielvariablen voraus
- [ ] Mit Zielvariablen sagt man die Prädiktoren voraus

## Was ist ein Train-Test-Split? {#q-cly4 .single}

- [x] Eine Methode, um zu testen, ob ein Modell generalisieren kann: Ein Teil der Daten wird zurückgehalten, das Modell wird darauf nicht trainiert, sondern getestet
- [ ] Eine Art von Machine-Learning-Algorithmus, der die Daten wiederholt in Gruppen aufteilt
- [ ] Der Schritt, in dem wir die Prädiktoren von ihren Labels trennen
- [ ] Die Unterscheidung zwischen der Phase, in der wir Modelle trainieren, und der Phase, in der wir sie in der echten Welt einsetzen

## Baseline-Modelle, Imputation und Entscheidungsbäume {#q-3wib .info}

## Was ist Imputation? {#q-cmyf .single}

- [x] Die Methode, fehlende Werte für Modelle aufzufüllen, die nicht damit umgehen können
- [ ] Die Methode, nicht-numerische Daten in Zahlen umzuwandeln
- [ ] Die Methode, Daten so zu skalieren, dass sie alle auf einer vergleichbaren Skala liegen
- [ ] Die Methode, ein Modell an Daten anzupassen, damit es Vorhersagen treffen kann

## Bias, Varianz, Komplexität und Regularisierung {#q-asef .info}

## Wenn die Trainings-Accuracy deutlich höher ist als die Test-Accuracy, ist das ein Zeichen dafür, dass … {#q-7w5y .single}

- [x] das Modell overfittet hat
- [ ] das Modell underfittet hat
- [ ] das Modell noch nicht an die Trainingsdaten angepasst wurde
- [ ] beim Train-Test-Split ein Fehler passiert ist

## Was bedeutet es, wenn ein Algorithmus einen hohen Bias hat? {#q-7u8j .single}

- [ ] Das Modell macht systematische Fehler, es hat overfittet
- [x] Das Modell macht systematische Fehler, es hat underfittet
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb underfittet es
- [ ] Das Modell legt mehr Wert auf die Trainingsperformance, deshalb overfittet es

## Was bedeutet es, wenn ein Algorithmus eine hohe Varianz hat? {#q-yi7m .single}

- [ ] Der Bias des Modells ist zu niedrig, deshalb underfittet es
- [ ] Der Bias des Modells ist zu hoch, deshalb overfittet es
- [ ] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat underfittet
- [x] Die Muster, die es in verschiedenen Zufallsstichproben der Grundgesamtheit erkennen würde, wären unterschiedlich. Es hat overfittet

## Was ist Rauschen? {#q-8h8m .single}

- [x] Rauschen sind unregelmäßige Schwankungen in den Daten, die keinen erkennbaren, für die gesamte Grundgesamtheit geltenden Mustern folgen
- [ ] Rauschen ist notwendig, damit das Modell generalisierende Vorhersagen treffen kann
- [ ] Rauschen beschreibt, wie unsicher ein Modell bei seinen Vorhersagen ist
- [ ] Rauschen ist eine Performance-Metrik, die bewertet, wie gut das Modell mit Randfällen und Ausreißern umgeht

## Welche der folgenden Dinge sind Quellen von Rauschen? {#q-igu3 .multi}

- [x] Abweichungen von Mustern durch Zufall
- [x] Ursachen, die einem Muster folgen, aber im vorliegenden Datensatz nicht erkennbar sind
- [x] Instanzen, die zu spezifisch sind, um zu generalisieren
- [ ] Data Leakage

## Was passiert, wenn wir in unseren Modellen mehr Komplexität zulassen? {#q-4p3l .multi}

- [x] Die Trainings-Accuracy steigt (fast) immer
- [ ] Die Test-Accuracy sinkt (fast) immer
- [x] Das Modell overfittet mit höherer Wahrscheinlichkeit
- [x] Das Modell kann nuanciertere Muster in den Daten erkennen

## Was ist Regularisierung? {#q-9bg6 .single}

- [x] Eine Methode, Overfitting zu reduzieren, indem man die Komplexität des Modells begrenzt
- [ ] Eine Vorverarbeitungsmethode, die die Varianz der Daten verringert
- [ ] Eine Methode, bei der der Data Scientist einen Teil der Daten als „Validierungsdaten“ zurückhält, um Overfitting zu reduzieren
- [ ] Eine Vorverarbeitungsmethode, die die Varianz in den Daten erhöht

## Welche drei davon sind die wichtigsten Fehlerquellen? (wähle drei) {#q-l2hw .multi}

- [x] Bias
- [x] Varianz
- [x] Rauschen
- [ ] Data Leakage

## Data Leakage und Kreuzvalidierung {#q-ercp .info}

## Was ist Kreuzvalidierung? {#q-s0qv .single}

- [ ] Eine Methode, die Hyperparameter automatisch einstellt
- [ ] Ein Optimierungsalgorithmus, der Modellparameter effizient anpasst, damit sie zu den Daten passen
- [ ] Eine Methode, bei der wir einen Teil der Daten als „Validierungsdaten“ zurückhalten und unsere Modelle für den Rest des Tuning-Prozesses darauf testen
- [x] Eine Methode, bei der wir Modelle mit denselben Hyperparametern auf verschiedenen Teilmengen der Trainingsdaten trainieren und auf den übrigen Trainingsdaten testen

## Was bewertet der CV-Score? {#q-jhf2 .multi}

- [ ] Ein bestimmtes Modell
- [x] Den Algorithmus und seine Hyperparameter
- [x] Die Entscheidungen bei der Vorverarbeitung
- [x] Die Datenbereinigung

## Encoding {#q-wiiw .info}

## Was ist Encoding? {#q-cyt3 .single}

- [ ] Der Prozess, für jede Kategorie einer kategorialen Spalte eine neue Spalte zu erstellen
- [ ] Der Prozess, Daten zu kategorisieren
- [ ] Der Prozess, fehlende Werte in einem Datensatz aufzufüllen
- [x] Der Prozess, nicht-numerische Features in Zahlen umzuwandeln

## Wann verwendest du One-Hot-Encoding? {#q-751z .multi}

- [x] Wenn alle zu encodenden Kategorien gleich verschieden voneinander sind
- [ ] Wenn du die Reihenfolge der Kategorien erhalten willst
- [x] Wenn die Kategorien keine Reihenfolge haben
- [x] Wenn du nicht-numerische Daten numerisch darstellen willst

## Wenn wir eine Spalte mit 5 Kategorien ordinal encoden, was bedeutet das für den Computer? {#q-vj8j .single}

- [x] Kategorie 1 ist Kategorie 2 ähnlicher als Kategorie 5
- [ ] Alle Kategorien sind sich gleich unähnlich
- [ ] Kategorie 1 ist mit niedrigeren Werten der Zielvariable verbunden als Kategorie 5
- [ ] Fehlende Daten werden als Kategorie 3 encodet

## Leistungsmetriken für Klassifikation {#q-g42z .info}

## Wann ist Accuracy nicht das beste Maß für die Modellleistung? {#q-04ur .multi}

- [x] Wenn einige Klassen in den Trainingsdaten deutlich häufiger vorkommen, das Modell aber trotzdem bei Minderheitsklassen gut abschneiden soll
- [x] Wenn die Folgen von False Positives und False Negatives unterschiedlich schwer wiegen
- [x] Bei der Evaluation von Regressionsmodellen (Modelle, die Zahlen statt Klassen vorhersagen)
- [ ] Wenn die Metrik für ein nicht-technisches Publikum verständlich sein soll

## Was misst Precision? {#q-db28 .single}

- [ ] Wie viel Prozent der tatsächlich positiven Fälle korrekt klassifiziert wurden
- [x] Wie viel Prozent der positiven Vorhersagen korrekt klassifiziert wurden
- [ ] Den Prozentsatz aller Fehler, die False Negatives waren
- [ ] Den Prozentsatz aller Fehler, die False Positives waren

## Was misst Recall? {#q-bifi .single}

- [x] Welcher Prozentsatz der tatsächlich positiven Fälle korrekt klassifiziert wurde
- [ ] Welcher Prozentsatz der positiven Vorhersagen korrekt klassifiziert wurde
- [ ] Der Prozentsatz aller Fehler, die False Negatives waren
- [ ] Der Prozentsatz aller Fehler, die False Positives waren

## Warum ist Klassenungleichgewicht ein Problem? {#q-c307 .single}

- [x] Das Modell lernt nicht, Minderheitsklassen zu erkennen, weil Erfolge bei ihnen die Accuracy kaum steigern
- [ ] Modelle neigen dazu, die Minderheitsklasse zu overfitten
- [ ] Die Berechnung der Accuracy teilt durch 0 und ist dadurch unbrauchbar
- [ ] Ein hoher Recall erfordert einen stärkeren Rückgang der Accuracy als bei ausgeglichenen Klassen

## Modellauswahl {#q-qkmv .info}

## Welches der Modelle, die wir behandelt haben, ist ein lineares Modell? {#q-njlk .single}

- [x] Logistic Regression
- [ ] Entscheidungsbaum
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifier mit dem Standard-Kernel (RBF)

## Einführung in die Regression {#q-gnm5 .info}

## Was ist der Unterschied zwischen Regression und Klassifikation? {#q-npzc .multi}

- [x] Statt einen Schwellenwert zwischen Klassen zu ziehen, versucht das Modell, eine „Trendlinie“ an die Daten anzupassen
- [x] Die Fehlermetriken sind unterschiedlich
- [x] Die Modelle sagen kontinuierliche statt diskrete Werte voraus
- [x] Für Regressionsprobleme muss man andere Algorithmen (oder andere Versionen von Algorithmen) verwenden

## Welche der folgenden Fehlermetriken ist in sklearn der Standard? {#q-7v9v .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Was kann Lasso (L1), was Ridge (L2) nicht kann? {#q-46z7 .single}

- [ ] Die Koeffizienten des Modells beschränken
- [ ] Regularisierung, die Overfitting reduziert
- [ ] Die Komplexität des Modells verringern
- [x] Feature-Auswahl, indem einige Koeffizienten auf 0 gesetzt werden

## Welche der folgenden Fehlermetriken ist für ein nicht-technisches Publikum intuitiv verständlich? {#q-tsue .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Feature-Auswahl und Feature Engineering {#q-sigr .info}

## Wie funktioniert SelectKBest? {#q-arz0 .single}

- [ ] Es passt ein Modell an die Daten an, fragt dann das Modell, welche Features am hilfreichsten waren, und behält die besten „K“ Features
- [x] Es sortiert die Features nach ihrem statistischen Zusammenhang mit der Zielvariable und behält die besten „K“ Features
- [ ] Es passt rekursiv ein Modell an und entfernt jeweils das Feature, das das Modell als am wenigsten hilfreich einstuft, bis nur noch „K“ Features übrig sind
- [ ] Es entfernt Features, die mit anderen Prädiktoren korreliert sind, bis nur noch „K“ Features übrig sind

## Warum führen wir eine Feature-Auswahl durch? {#q-064t .multi}

- [x] Zu viele Features können zu Overfitting führen
- [x] Manche Modelle lassen sich von unnützen Features ablenken
- [x] Bessere Recheneffizienz
- [x] Um den Fluch der Dimensionalität zu bekämpfen

## Fortgeschrittene Kreuzvalidierung {#q-awms .info}

## Welche Kreuzvalidierungsmethode kann bei großen Datensätzen Trainingszeit sparen? {#q-6n16 .single}

- [x] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode hilft zu messen, ob Modelle auf Gruppen extrapolieren können, die sie noch nie gesehen haben? {#q-rukm .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [x] GroupKFold
- [ ] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode ist wichtig, wenn es seltene Klassen in der Zielvariable gibt? {#q-lvrs .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Verschachtelte Kreuzvalidierung {#q-awm0 .info}

## Was können wir mit verschachtelter Kreuzvalidierung bestimmen? {#q-veht .multi}

- [x] Ob die optimalen Hyperparameter über verschiedene Teilmengen der Daten hinweg stabil sind
- [ ] Ob das Modell die Trainingsdaten overfittet
- [x] Ob der Tuning-Prozess die Trainings-/Validierungsdaten overfittet
- [ ] Ob eine Aufteilung in Trainings- und Testdaten nötig ist
