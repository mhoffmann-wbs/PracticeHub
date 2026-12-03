---
id: sml-mock-exam-de
title: SML-Probeprüfung
description: "Eine Probeprüfung zum ganzen Kurs: ein Teil ohne Code und ein Programmierteil mit dem Pinguin-Datensatz."
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation, model-evaluation]
lang: de
translationOf: sml-mock-exam
set: supervised-ml
order: 21
visibility: hidden
authors: [mhoffmann-wbs]
---

## Abschnitt ohne Code {#q-a5x3 .info}

## Um was für ein Problem handelt es sich? (wähle 2) {#q-e81u .multi}

- [x] Ein überwachtes Problem
- [ ] Ein unüberwachtes Problem
- [ ] Ein Klassifikationsproblem
- [x] Ein Regressionsproblem

## Was macht unüberwachtes Lernen schwieriger als überwachtes Lernen? {#q-56jq .single}

- [ ] Die Initialisierung der Gewichte
- [x] Die Modellevaluation
- [ ] Die Datenvorverarbeitung
- [ ] Der Rechenaufwand

## Wie ist ein tabellarischer Datensatz aufgebaut? (wähle 2) {#q-m0bi .multi}

- [ ] Eine Spalte steht für einen Datenpunkt und eine Zeile für ein Feature
- [x] Eine Spalte steht für ein Feature und eine Zeile für einen Datenpunkt
- [ ] Die Zielvariable wird durch eine Zeile dargestellt
- [x] Die Zielvariable wird durch eine Spalte dargestellt

## Welche der folgenden sind numerische Features? (wähle 2) {#q-jo0c .multi}

- [x] Die Gewinne des letzten Quartals
- [x] Die Gesamtzahl der Mitarbeitenden
- [ ] Die Postleitzahl des Hauptsitzes
- [ ] Die Branche ("Bau", "Einzelhandel", "Energie", "Versicherung" ...)
- [ ] Die Telefonnummer des Hauptsitzes

## Wenn die Trainings-Accuracy deutlich höher ist als die Test-Accuracy, ist das ein Zeichen dafür, dass das Modell ... {#q-bm47 .single}

- [x] die Trainingsdaten overfittet hat
- [ ] die Testdaten overfittet hat
- [ ] die Trainingsdaten underfittet hat
- [ ] die Testdaten underfittet hat

## Warum ist es sinnvoll, bei einem KNeighborsClassifier einen Vorverarbeitungsschritt einzufügen, der die Daten mit einem StandardScaler skaliert? {#q-v2da .single}

- [ ] Die Liste der Nachbarn lässt sich auf skalierten Daten schneller berechnen
- [x] k-nächste Nachbarn (KNN) basiert auf der Berechnung von Abständen. Features müssen normalisiert werden, damit sie ungefähr gleich stark zur Abstandsberechnung beitragen
- [ ] Das ist irrelevant. Man könnte KNN ohne Normalisierung des Datensatzes verwenden und würde einen sehr ähnlichen Kreuzvalidierungs-Score erhalten

## Welche der folgenden Aussagen über den R-Squared-Wert sind richtig? (wähle 2) {#q-dqox .multi}

- [ ] Wenn der R-Squared-Wert negativ ist, sind die Vorhersagen umgekehrt mit den Labels korreliert
- [x] Ein Modell, das für alle Instanzen das durchschnittliche Label vorhersagt, erhält ein R-Squared von 0
- [ ] R-Squared-Werte können zwischen -1,0 und 1,0 liegen
- [x] R-Squared ist die Standard-Regressionsmetrik in sklearn

## Welcher Score misst die Genauigkeit der positiven Vorhersagen eines binären Klassifikationsmodells? {#q-4y3q .single}

- [ ] F1
- [ ] Recall
- [ ] Balanced Accuracy
- [x] Precision

## Welche der folgenden Modelle sind lineare Modelle? (wähle 2) {#q-5gbq .multi}

- [x] RidgeCV()
- [x] LogisticRegression()
- [ ] SVC()
- [ ] DecisionTreeClassifier()

## Welche der folgenden Aussagen über AUC sind richtig? (wähle 2) {#q-4hf1 .multi}

- [x] Es ist die Fläche unter der ROC-Kurve
- [ ] Es nimmt Werte zwischen -1 und 1 an
- [ ] Es ist das harmonische Mittel aus Precision und Recall
- [x] Es kann nur für Klassifikatoren berechnet werden

## Was kann in sklearn für die Kreuzvalidierung verwendet werden? (wähle 2) {#q-vgqa .multi}

- [x] KFold
- [ ] StratifiedSplit
- [x] ShuffleSplit
- [ ] RandomSplit

## Was kann für die Feature-Auswahl verwendet werden? (wähle 2) {#q-8bbj .multi}

- [x] RFE
- [ ] SplineTransformer
- [x] VarianceThreshold
- [ ] PowerTransformer

## Was kann Hyperparameter-Tuning durchführen? (wähle 2) {#q-h1o1 .multi}

- [x] LassoCV
- [x] GridSearchCV
- [ ] SVC
- [ ] cross_validate

## Abschnitt mit Code {#q-dzkk .info}

Beantworte die Fragen in diesem Abschnitt, indem du in einem Notebook mit dem Pinguin-Datensatz arbeitest und die Art der Pinguine vorhersagst.

## Wie viele Features jedes Datentyps stehen zur Verfügung, um die Art der verschiedenen Pinguine vorherzusagen? {#q-crnb .single}

- [x] 4 numerische, 2 kategoriale
- [ ] 4 numerische, 3 kategoriale
- [ ] 3 numerische, 2 kategoriale
- [ ] 3 numerische, 3 kategoriale

## Wähle die richtigen Antworten aus den folgenden Vorschlägen: {#q-ode7 .single}

- [ ] Das zu lösende Problem ist ein Regressionsproblem
- [ ] Das zu lösende Problem ist ein binäres Klassifikationsproblem
- [x] Das zu lösende Problem ist ein Mehrklassen-Klassifikationsproblem
- [ ] Das zu lösende Problem ist ein Clustering-Problem

## Wie hoch ist der Durchschnitt der Accuracy-Werte bei einer 10-fachen Kreuzvalidierung? {#q-5ck6 .single}

- [ ] 33 %
- [x] 44 %
- [ ] 64 %
- [ ] 81 %

## Wie hoch ist die mittlere Test-Accuracy des Modells, das nur numerische Features verwendet, gemittelt über die verschiedenen Folds der Kreuzvalidierung? {#q-e2pj .single}

- [ ] 44 %
- [ ] 81 %
- [ ] 98 %
- [x] 99 %

## Welche Aussage ist auf Basis der Ergebnisse der Kreuzvalidierung aus der letzten Frage am zutreffendsten? {#q-qgyt .single}

- [ ] Das Modell underfittet eindeutig
- [x] Das Modell scheint gut zu passen
- [ ] Das Modell overfittet eindeutig

## Wie groß ist K, die Anzahl der Nachbarn, die beim k-nächste-Nachbarn-Verfahren für die Vorhersage berücksichtigt werden? {#q-5338 .single}

- [ ] 1
- [ ] 3
- [x] 5
- [ ] 8
- [ ] 10

## Welche der folgenden Aussagen sind richtig? (wähle 2) {#q-o9uj .multi}

- [x] Werte für n_neighbors zwischen 1 und 5 führen zu Overfitting
- [ ] Werte für n_neighbors zwischen 7 und 50 führen zu Overfitting
- [ ] Werte für n_neighbors zwischen 1 und 5 führen zu Underfitting
- [x] Werte für n_neighbors zwischen 20 und 50 führen zu Underfitting

## Welcher Scaler erzielt die höchste durchschnittliche Generalisierungsleistung? {#q-tfl2 .single}

- [ ] StandardScaler
- [x] MinMaxScaler
- [ ] RobustScaler
- [ ] Gleichstand zwischen MinMaxScaler und RobustScaler

## Ist das Ergebnis der vorherigen Frage (näherungsweise) statistisch signifikant bei einem Konfidenzniveau von 95 %? {#q-tm7e .single}

- [ ] Ja
- [x] Nein

## Welche der folgenden Hyperparameter-Kombinationen erzielte die beste Generalisierungsleistung? {#q-jug9 .single}

- [x] MinMaxScaler(), n_neighbors=5
- [ ] StandardScaler(), n_neighbors=5
- [ ] StandardScaler(), n_neighbors=1
- [ ] MinMaxScaler(), n_neighbors=10

## Welche der folgenden Aussagen über die getunten Hyperparameter sind richtig? (wähle 2) {#q-vb9d .multi}

- [x] Die getunte Anzahl nächster Nachbarn ist über die Folds hinweg stabil (der optimale Wert ist in mindestens 8 von 10 Folds gleich)
- [ ] Die getunte Anzahl nächster Nachbarn ändert sich häufig über die Folds hinweg
- [ ] Der optimale Scaler ist über die Folds hinweg stabil (der optimale Scaler ist in mindestens 8 von 10 Folds gleich)
- [x] Der optimale Scaler ändert sich häufig über die Folds hinweg

## Ist das Ergebnis der vorherigen Frage (näherungsweise) statistisch signifikant bei einem Konfidenzniveau von 95 %? {#q-hdgu .single}

- [ ] Ja
- [x] Nein
