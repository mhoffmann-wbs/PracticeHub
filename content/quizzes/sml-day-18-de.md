---
id: sml-day-18-de
title: "SML Tag 18: ROC und AUC"
description: ROC-Kurven, AUC, Schwellenwerte für die Klassifikation, Youden's J und die Konfusionsmatrix.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
lang: de
translationOf: sml-day-18
set: supervised-ml
order: 19
visibility: hidden
authors: [mhoffmann-wbs]
---

## Was stellt die ROC-Kurve dar? {#q-c4j5 .multi}

- [ ] Den Zusammenhang zwischen Precision und Recall
- [x] Wie sich die True Positive Rate mit der False Positive Rate verändert
- [x] Die Auswirkung unterschiedlicher Klassifikationsschwellenwerte
- [ ] Die Accuracy des Modells im Zeitverlauf

## Was gibt der AUC-Wert (Area Under the Curve) an? {#q-d8xh .single}

- [ ] Die Accuracy des Modells bei einem Schwellenwert von 0,5
- [ ] Die durchschnittliche Precision
- [x] Die allgemeine Fähigkeit des Modells, zwischen positiven und negativen Klassen zu unterscheiden
- [ ] Den Anteil der False Positives

## Was ist bei den meisten Modellen der Standard-Schwellenwert für die Klassifikation? {#q-2upy .single}

- [ ] 0,3
- [x] 0,5
- [ ] 1
- [ ] Das hängt von der ROC-Kurve ab

## Youden-J-Statistik (Youden's J) wird verwendet, um: {#q-vmhr .single}

- [ ] die Accuracy des Modells zu maximieren
- [x] den Schwellenwert zu finden, der TPR – FPR maximiert
- [ ] False Positives zu minimieren
- [ ] den Standard-Schwellenwert von 0,5 auszuwählen

## Welche Auswirkung hat ein niedrigerer Klassifikationsschwellenwert typischerweise? {#q-1g8q .multi}

- [x] Erhöht den Recall
- [ ] Verringert den Recall
- [ ] Erhöht die Precision
- [x] Erhöht die False Positives

## Welche Schwellenwert-Strategie ist bei einem Spamfilter sinnvoll, wenn False Positives sehr teuer sind (z. B. wichtige E-Mails werden als Spam markiert)? {#q-3whq .single}

- [ ] Einen niedrigen Schwellenwert verwenden, um den Recall zu maximieren
- [x] Einen hohen Schwellenwert verwenden, um die Precision zu erhöhen
- [ ] Immer 0,5 verwenden
- [ ] Den Punkt verwenden, der auf der ROC-Kurve am nächsten an (0,1) liegt

## Was findest du in einer Konfusionsmatrix? {#q-nno9 .multi}

- [x] True Positives
- [ ] Accuracy-Wert
- [x] False Negatives
- [ ] AUC

## Was bedeutet es, wenn ein Klassifikator einen hohen AUC hat, aber bei einem gewählten Schwellenwert schlecht abschneidet? {#q-7uto .single}

- [ ] Das Modell underfittet
- [ ] Das Modell ist zu komplex
- [x] Der gewählte Schwellenwert passt möglicherweise nicht zu den Anforderungen der Anwendung
- [ ] Die ROC-Kurve ist falsch
