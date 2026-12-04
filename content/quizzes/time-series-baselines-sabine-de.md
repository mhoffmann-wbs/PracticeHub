---
id: time-series-baselines-sabine-de
title: "Baseline-Prognosen, Stationarität und Autokorrelation (Sabine)"
description: "Naive, saisonal-naive und Drift-Prognosen, stationäre Zeitreihen, der Augmented-Dickey-Fuller-Test, Autokorrelation und der ACF-Plot."
courses: [data-science, data-analytics]
topics: [time-series]
lang: de
translationOf: time-series-baselines-sabine
set: time-series
order: 1
visibility: hidden
---

## Was beschreibt die naive Prognosemethode am besten? {#q-oa66 .multi}

- [ ] Sie prognostiziert künftige Werte als Durchschnitt aller vergangenen Beobachtungen.
- [x] Sie nimmt an, dass der nächste Wert dem zuletzt beobachteten Wert entspricht.
- [ ] Sie passt Prognosen anhand saisonaler Muster an.
- [x] Sie wird oft als Baseline verwendet, um komplexere Modelle zu vergleichen.

## Wann ist die saisonal-naive Methode am besten geeignet? {#q-7mm6 .multi}

- [x] Wenn die Daten sich in regelmäßigen Abständen wiederholende Muster zeigen.
- [ ] Wenn die Zeitreihe weder Trend noch Saisonalität hat.
- [ ] Wenn die nächste Periode mit dem zuletzt beobachteten Wert prognostiziert wird.
- [x] Wenn der Wert dieses Jahres dem der gleichen Saison im Vorjahr tendenziell ähnelt.

## Welche Aussagen zur Drift-Methode sind richtig? {#q-82ei .multi}

- [x] Sie nimmt an, dass sich die durchschnittliche Veränderungsrate in der Zukunft fortsetzt.
- [x] Sie verbindet die erste und die letzte Beobachtung und schreibt diese Linie fort.
- [ ] Sie ist dasselbe wie die Mittelwert-Methode.
- [x] Sie ist nützlich bei einem stetigen Auf- oder Abwärtstrend.

## Welche der folgenden Eigenschaften hat eine stationäre Zeitreihe? {#q-x3v3 .multi}

- [x] Der Mittelwert bleibt über die Zeit ungefähr konstant.
- [ ] Die Varianz ändert sich stark über die Zeit.
- [x] Es gibt keinen dauerhaften Auf- oder Abwärtstrend.
- [ ] Die Reihe zeigt jedes Jahr einen deutlichen saisonalen Zyklus.

## Welche Aussagen zum Augmented-Dickey-Fuller-Test (ADF-Test) stimmen? {#q-65tq .multi}

- [x] Der ADF-Test prüft, ob eine Einheitswurzel vorliegt.
- [ ] Die Nullhypothese lautet, dass die Reihe stationär ist.
- [x] Ein niedriger p-Wert spricht dafür, dass die Reihe stationär ist.
- [x] Ist der ADF-Test nicht signifikant, ist die Reihe wahrscheinlich nicht stationär.

## Was beschreibt Autokorrelation am besten? {#q-rqte .multi}

- [x] Sie misst, wie stark ein Wert einer Zeitreihe mit ihren vergangenen Werten zusammenhängt.
- [ ] Sie zeigt, wie ähnlich die Reihe dem Durchschnitt anderer Zeitreihen ist.
- [x] Hohe Autokorrelation bedeutet, dass die Reihe eine Art „Gedächtnis“ hat.
- [x] Keine Autokorrelation bedeutet, dass der heutige Wert nicht mit früheren Werten zusammenhängt.

## Was lässt sich aus einem ACF-Plot (Autokorrelationsfunktion) ablesen? {#q-1lrm .multi}

- [ ] Ob die Reihe mit anderen externen Variablen korreliert.
- [x] Ob die Reihe saisonale Muster hat (Ausschläge bei regelmäßigen Lags).
- [x] Ob die Reihe ein kurzes oder langes Gedächtnis hat.
- [x] Ob vergangene Werte künftige Werte beeinflussen.
