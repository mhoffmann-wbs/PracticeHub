---
id: sml-day-15-model-testing-de
title: "SML Tag 15: Kreuzvalidierung zur Modellbewertung"
description: cross_val_score und cross_validate, Varianz zwischen Folds, TimeSeriesSplit, GroupKFold und StratifiedKFold, cv in GridSearchCV.
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
lang: de
translationOf: sml-day-15-model-testing
set: supervised-ml
order: 15
visibility: hidden
authors: [mhoffmann-wbs]
---

## Was ist ein wesentlicher Unterschied zwischen cross_val_score() und cross_validate() in scikit-learn? {#q-n2z2 .single}

- [ ] cross_val_score() erlaubt es, die trainierten Schätzer abzurufen, cross_validate() nicht
- [ ] cross_val_score() unterstützt mehrere Metriken, cross_validate() nur eine
- [x] cross_val_score() gibt nur Test-Scores zurück, cross_validate() kann zusätzliche Infos wie Trainings-Scores und Trainingszeiten zurückgeben
- [ ] cross_val_score() führt zufällige Datenaufteilungen durch, cross_validate() verwendet standardmäßig stratifizierte Splits

## Was deutet eine hohe Varianz der Kreuzvalidierungs-Scores über die Folds hinweg typischerweise an? {#q-jo1v .single}

- [ ] Das Modell ist robust und generalisiert gut
- [ ] Das Modell underfittet durchgehend
- [x] Die Leistung des Modells ist instabil und es overfittet möglicherweise oder reagiert empfindlich auf die Datenaufteilung
- [ ] Der Datensatz ist über die Folds hinweg perfekt ausgeglichen

## Warum ist es wichtig, denselben CV-Splitter (z. B. KFold) zu verwenden, wenn man zwei Modelle Fold für Fold vergleicht? {#q-u2vg .single}

- [ ] Damit jedes Modell mit denselben Features trainiert wird
- [x] Damit beide Modelle auf exakt denselben Datenaufteilungen evaluiert werden und der Vergleich fair ist
- [ ] Damit die Modelle gleich schnell laufen
- [ ] Damit die Modelle garantiert dieselben Vorhersagen liefern

## Was können wir lernen, wenn wir die Verteilung der Koeffizienten eines linearen Modells aus der Kreuzvalidierung darstellen (z. B. als Boxplots)? {#q-iplo .single}

- [ ] Welche Features immer aus dem Modell entfernt werden sollten
- [ ] Welche Features am stärksten miteinander korrelieren
- [ ] Ob sich die Koeffizienten als Wahrscheinlichkeiten interpretieren lassen
- [x] Wie stabil der Effekt jedes Features über verschiedene Trainings-Folds hinweg ist

## Arten von Kreuzvalidierungsstrategien {#q-ahrq .info}

## Wann ist es sinnvoll, TimeSeriesSplit als Kreuzvalidierungsstrategie zu verwenden? {#q-jwii .multi}

- [x] Wenn deine Datenpunkte zeitlich geordnet sind und zeitliche Zusammenhänge erhalten bleiben müssen
- [x] Wenn zukünftige Daten die Validierung nicht über vergangene Daten beeinflussen sollen, um Look-ahead-Bias zu vermeiden
- [ ] Wenn dein Datensatz zufällig gezogen wurde
- [ ] Wenn das Stratifizieren der Labels über die Folds hinweg Priorität hat

## Welche der folgenden Aussagen über GroupKFold sind richtig? {#q-mpf5 .multi}

- [x] Es hält zusammengehörige Datenpunkte im selben Fold zusammen
- [ ] Es ist nur für Regressionsaufgaben anwendbar
- [x] Es verhindert Data Leakage, wenn Datenpunkte derselben Gruppe nicht gleichzeitig in Trainings- und Testdaten vorkommen dürfen
- [ ] Es mischt die Daten innerhalb jeder Gruppe zufällig

## Was kann passieren, wenn du bei der Wahl der CV-Strategie die Struktur deines Datensatzes ignorierst? {#q-da6s .multi}

- [x] Du könntest Data Leakage zwischen Trainings- und Testdaten verursachen
- [x] Du könntest die Leistung deines Modells überschätzen
- [ ] Deine Trainingsdaten sind immer größer als deine Testdaten
- [x] Du könntest eine hohe Varianz zwischen den Folds erhalten

## GridSearchCV mit verschiedenen CV-Strategien {#q-2hfp .info}

## Welche der folgenden Optionen sind gültige Werte für den Parameter cv in GridSearchCV? {#q-tki7 .multi}

- [x] StratifiedKFold
- [x] KFold
- [x] ShuffleSplit
- [x] TimeSeriesSplit

## In welchen der folgenden Anwendungsfälle wird StratifiedKFold gegenüber KFold bevorzugt? {#q-lmgr .multi}

- [ ] Bei Regressionsproblemen
- [x] Bei Klassifikationsproblemen mit Klassenungleichgewicht
- [ ] Beim Training von Modellen mit sequenziellen Zeitreihendaten
- [x] Wenn jeder Fold den Anteil der Klassen-Labels beibehalten soll
