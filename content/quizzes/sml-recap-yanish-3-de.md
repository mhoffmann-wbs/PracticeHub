---
id: sml-recap-yanish-3-de
title: SML-Wiederholung Teil 3 (Yanish)
description: Wiederholung von Ensemble-Methoden, Strategien der Kreuzvalidierung, verschachtelter Kreuzvalidierung, ROC und AUC.
courses: [data-science]
topics: [machine-learning, supervised-learning, ensemble-methods, cross-validation, model-evaluation]
lang: de
translationOf: sml-recap-yanish-3
set: sml-instructor-quizzes
order: 4
visibility: hidden
authors: [mhoffmann-wbs]
---

## Was sind Ensemble-Methoden? {#q-hazv .single}

- [ ] Ensemble-Methoden randomisieren Trainingsprozesse, um Overfitting zu reduzieren
- [ ] Ensemble-Methoden benötigen mehrere Entscheidungsbäume
- [x] Ensemble-Methoden sind alle Methoden, die mehrere Modelle kombinieren
- [ ] Bei Ensemble-Methoden arbeiten Teams von Data Scientists zusammen

## Was ist Bagging? {#q-q6lr .single}

- [ ] Bagging bedeutet, die Vorhersagen vieler randomisierter Bäume zu mitteln
- [ ] Bagging bedeutet, dass eine Reihe von Modellen nacheinander die Fehler der vorherigen Modelle korrigiert
- [x] Bagging bedeutet, dass mehrere Modelle auf zufälligen Teilmengen der Daten trainiert und ihre Vorhersagen dann gemittelt werden
- [ ] Bagging bedeutet, die Vorhersagen vieler Modelle zu mitteln

## Was ist Boosting? {#q-vjdm .single}

- [ ] Beim Boosting werden nacheinander Bäume trainiert, die die Fehler der vorherigen Bäume vorhersagen, um deren Fehler schrittweise zu korrigieren
- [x] Beim Boosting werden Modelle trainiert, die in einer Abfolge die Fehler der vorherigen Modelle korrigieren
- [ ] Beim Boosting nutzen Modelle parallele Verarbeitung, um effizienter zu trainieren und vorherzusagen
- [ ] Beim Boosting arbeiten viele Modelle zusammen, um eine Vorhersage zu treffen

## Was ist der Unterschied zwischen AdaBoost und GradientBoost? {#q-2sbp .multi}

- [x] AdaBoost kann jede Art von Modell verwenden, GradientBoost muss Bäume verwenden
- [x] AdaBoost wird mit der Zielvariable trainiert, GradientBoost wird mit den Residuen des vorherigen Modells als Zielvariable trainiert
- [x] AdaBoost macht eine Vorhersage mit einer gewichteten Summe, bei GradientBoost haben alle Modelle bei der Vorhersage das gleiche Gewicht
- [x] Bei AdaBoost erhalten Datenpunkte, die vorherige Modelle der Abfolge schlecht vorhergesagt haben, beim Trainieren des nächsten Modells mehr Gewicht

## Welche der folgenden Aussagen sind Unterschiede zwischen Bagging und Boosting? {#q-bvwk .multi}

- [ ] Boosting-Ensembles haben schwache Schätzer, Bagging-Ensembles nicht
- [x] Boosting-Ensembles haben schwache Schätzer mit hohem Bias, Bagging-Ensembles haben schwache Schätzer mit hoher Varianz
- [ ] Boosting-Ensembles haben schwache Schätzer mit hoher Varianz, Bagging-Ensembles haben schwache Schätzer mit hohem Bias
- [x] Bagging-Ensembles können ihre Schätzer parallel trainieren, Boosting-Ensembles müssen sie nacheinander trainieren

## Was ist ein wesentlicher Unterschied zwischen cross_val_score() und cross_validate() in scikit-learn? {#q-yqcz .single}

- [ ] cross_val_score() erlaubt es, die trainierten Schätzer abzurufen, cross_validate() nicht
- [ ] cross_val_score() unterstützt mehrere Metriken, cross_validate() nur eine
- [x] cross_val_score() gibt nur Test-Scores zurück, cross_validate() kann zusätzliche Infos wie Trainings-Scores und Trainingszeiten zurückgeben
- [ ] cross_val_score() führt zufällige Datenaufteilungen durch, cross_validate() verwendet standardmäßig stratifizierte Splits

## Was deutet eine hohe Varianz der Kreuzvalidierungs-Scores über die Folds hinweg typischerweise an? {#q-uehr .single}

- [ ] Das Modell ist robust und generalisiert gut
- [ ] Das Modell underfittet durchgehend
- [x] Die Leistung des Modells ist instabil und es overfittet möglicherweise oder reagiert empfindlich auf die Datenaufteilung
- [ ] Der Datensatz ist über die Folds hinweg perfekt ausgeglichen

## Warum ist es wichtig, denselben CV-Splitter (z. B. KFold) zu verwenden, wenn man zwei Modelle Fold für Fold vergleicht? {#q-e5ej .single}

- [ ] Damit jedes Modell mit denselben Features trainiert wird
- [x] Damit beide Modelle auf exakt denselben Datenaufteilungen evaluiert werden und der Vergleich fair ist
- [ ] Damit die Modelle gleich schnell laufen
- [ ] Damit die Modelle garantiert dieselben Vorhersagen liefern

## Was können wir lernen, wenn wir die Verteilung der Koeffizienten eines linearen Modells aus der Kreuzvalidierung darstellen (z. B. als Boxplots)? {#q-t95k .single}

- [ ] Welche Features immer aus dem Modell entfernt werden sollten
- [ ] Welche Features am stärksten miteinander korrelieren
- [ ] Ob sich die Koeffizienten als Wahrscheinlichkeiten interpretieren lassen
- [x] Wie stabil der Effekt jedes Features über verschiedene Trainings-Folds hinweg ist

## Welche der folgenden Anwendungen des maschinellen Lernens erfordern eine gruppenbewusste Kreuzvalidierung? {#q-grp1 .multi}

- [x] Hauspreise in neuen Vierteln vorhersagen, die nicht in den Trainingsdaten vorkamen
- [ ] Kundenabwanderung (Churn) anhand demografischer Daten und der Transaktionshistorie vorhersagen
- [ ] Nutzer:innen Produkte auf Basis ihrer Kaufhistorie empfehlen
- [x] Wiedereinweisungen ins Krankenhaus anhand von Patientenakten aus nur einem Teil der Krankenhäuser vorhersagen

## Welche Kreuzvalidierungsmethode ist wichtig, wenn es seltene Klassen in der Zielvariable gibt? {#q-7fs9 .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode kann bei großen Datensätzen Trainingszeit sparen? {#q-mufu .single}

- [x] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Welche Kreuzvalidierungsmethode hilft zu messen, ob Modelle auf Gruppen extrapolieren können, die sie noch nie gesehen haben? {#q-bz06 .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [x] GroupKFold
- [ ] TimeSeriesSplit

## Welche der folgenden Aussagen über GroupKFold sind richtig? {#q-2mry .multi}

- [x] Es hält zusammengehörige Datenpunkte im selben Fold zusammen
- [ ] Es ist nur für Regressionsaufgaben anwendbar
- [x] Es verhindert Data Leakage, wenn Datenpunkte derselben Gruppe nicht gleichzeitig in Trainings- und Testdaten vorkommen dürfen
- [ ] Es mischt die Daten innerhalb jeder Gruppe zufällig

## Welche Kreuzvalidierungsmethode bewertet Modelle nur danach, wie gut sie Ereignisse vorhersagen, die nach den Daten liegen, auf denen sie trainiert wurden? {#q-qvhf .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [x] TimeSeriesSplit

## Wann ist es sinnvoll, TimeSeriesSplit als Kreuzvalidierungsstrategie zu verwenden? {#q-lne4 .multi}

- [x] Wenn deine Datenpunkte zeitlich geordnet sind und zeitliche Zusammenhänge erhalten bleiben müssen
- [x] Wenn zukünftige Daten die Validierung nicht über vergangene Daten beeinflussen sollen, um Look-ahead-Bias zu vermeiden
- [ ] Wenn dein Datensatz zufällig gezogen wurde
- [ ] Wenn das Stratifizieren der Labels über die Folds hinweg Priorität hat

## Was kann passieren, wenn du bei der Wahl der CV-Strategie die Struktur deines Datensatzes ignorierst? {#q-ce4m .multi}

- [x] Du könntest Data Leakage zwischen Trainings- und Testdaten verursachen
- [x] Du könntest die Leistung deines Modells überschätzen
- [ ] Deine Trainingsdaten sind immer größer als deine Testdaten
- [x] Du könntest eine hohe Varianz zwischen den Folds erhalten

## In welchen der folgenden Anwendungsfälle wird StratifiedKFold gegenüber KFold bevorzugt? {#q-sgv3 .multi}

- [ ] Bei Regressionsproblemen
- [x] Bei Klassifikationsproblemen mit Klassenungleichgewicht
- [ ] Beim Training von Modellen mit sequenziellen Zeitreihendaten
- [x] Wenn jeder Fold den Anteil der Klassen-Labels beibehalten soll

## Welche der folgenden Optionen sind gültige Werte für den Parameter cv in GridSearchCV? {#q-17dy .multi}

- [x] StratifiedKFold
- [x] KFold
- [x] ShuffleSplit
- [x] TimeSeriesSplit

## Was können wir mit verschachtelter Kreuzvalidierung bestimmen? {#q-e1e7 .multi}

- [x] Ob die optimalen Hyperparameter über verschiedene Teilmengen der Daten hinweg stabil sind
- [ ] Ob das Modell die Trainingsdaten overfittet
- [x] Ob der Tuning-Prozess die Trainings-/Validierungsdaten overfittet
- [ ] Ob eine Aufteilung in Trainings- und Testdaten nötig ist

## Was stellt die ROC-Kurve dar? {#q-0zb9 .multi}

- [ ] Den Zusammenhang zwischen Precision und Recall
- [x] Wie sich die True Positive Rate mit der False Positive Rate verändert
- [x] Die Auswirkung unterschiedlicher Klassifikationsschwellenwerte
- [ ] Die Accuracy des Modells im Zeitverlauf

## Was gibt der AUC-Wert (Area Under the Curve) an? {#q-v6qv .single}

- [ ] Die Accuracy des Modells bei einem Schwellenwert von 0,5
- [ ] Die durchschnittliche Precision
- [x] Die allgemeine Fähigkeit des Modells, zwischen positiven und negativen Klassen zu unterscheiden
- [ ] Den Anteil der False Positives

## Was ist bei den meisten Modellen der Standard-Schwellenwert für die Klassifikation? {#q-7mcr .single}

- [ ] 0,3
- [x] 0,5
- [ ] 1
- [ ] Das hängt von der ROC-Kurve ab

## Youden-J-Statistik (Youden's J) wird verwendet, um: {#q-7rmw .single}

- [ ] die Accuracy des Modells zu maximieren
- [x] den Schwellenwert zu finden, der TPR – FPR maximiert
- [ ] False Positives zu minimieren
- [ ] den Standard-Schwellenwert von 0,5 auszuwählen

## Welche Auswirkung hat ein niedrigerer Klassifikationsschwellenwert typischerweise? {#q-hinh .multi}

- [x] Erhöht den Recall
- [ ] Verringert den Recall
- [ ] Erhöht die Precision
- [x] Erhöht die False Positives

## Welche Schwellenwert-Strategie ist bei einem Spamfilter sinnvoll, wenn False Positives sehr teuer sind (z. B. wichtige E-Mails werden als Spam markiert)? {#q-rgv0 .single}

- [ ] Einen niedrigen Schwellenwert verwenden, um den Recall zu maximieren
- [x] Einen hohen Schwellenwert verwenden, um die Precision zu erhöhen
- [ ] Immer 0,5 verwenden
- [ ] Den Punkt verwenden, der auf der ROC-Kurve am nächsten an (0,1) liegt

## Was findest du in einer Konfusionsmatrix? {#q-4kke .multi}

- [x] True Positives
- [ ] Accuracy-Wert
- [x] False Negatives
- [ ] AUC

## Was bedeutet es, wenn ein Klassifikator einen hohen AUC hat, aber bei einem gewählten Schwellenwert schlecht abschneidet? {#q-bwje .single}

- [ ] Das Modell underfittet
- [ ] Das Modell ist zu komplex
- [x] Der gewählte Schwellenwert passt möglicherweise nicht zu den Anforderungen der Anwendung
- [ ] Die ROC-Kurve ist falsch
