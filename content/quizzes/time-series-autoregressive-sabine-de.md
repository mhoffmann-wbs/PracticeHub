---
id: time-series-autoregressive-sabine-de
title: "Autoregressive Modelle (Sabine)"
description: "Womit AR(p)-Modelle Vorhersagen treffen, die Bedeutung des Koeffizienten, die PACF und die Wahl der Lag-Anzahl sowie das Erkennen von weißem Rauschen."
courses: [data-science, data-analytics]
topics: [time-series]
lang: de
translationOf: time-series-autoregressive-sabine
set: time-series
order: 2
visibility: hidden
---

## Was nutzt ein autoregressives (AR) Modell für seine Vorhersagen? {#q-5eju .single}

- [ ] Künftige Werte der Reihe
- [x] Vergangene Werte derselben Reihe
- [ ] Vom Modell erzeugte Zufallswerte
- [ ] Vergangene Werte einer anderen, unabhängigen Reihe

## Was bedeutet in einem AR(1)-Modell mit der Gleichung `X_t = 0.8 X_{t-1} + ε_t` der Koeffizient `0.8`? {#q-evtn .single}

- [ ] Die Stärke des Rauschens im Modell
- [ ] Den Durchschnittswert der Daten
- [x] Die Stärke des Einflusses des vorherigen Zeitschritts
- [ ] Die Anzahl der im Modell verwendeten Lags

## Was beschreibt ein AR(p)-Modell? {#q-7mdu .single}

- [x] Es nutzt die letzten p Werte, um den nächsten Wert vorherzusagen
- [ ] Es enthält immer eine saisonale Komponente
- [ ] Es nutzt nur den jüngsten Wert, um den nächsten vorherzusagen
- [ ] Es modelliert die Daten als gleitenden Durchschnitt vergangener Fehler

## Wobei hilft die partielle Autokorrelationsfunktion (PACF)? {#q-4lcc .multi}

- [x] Welche Lags einen direkten Einfluss auf den nächsten Wert haben
- [ ] Die Varianz des Rauschterms
- [ ] Die gesamte Korrelation einschließlich indirekter Effekte
- [x] Die beste Anzahl an Lags (p) für ein AR-Modell

## Welches Modell passt wahrscheinlich, wenn ein PACF-Plot signifikante Ausschläge bei Lag 1 und Lag 2 zeigt und keine darüber hinaus? {#q-lktn .single}

- [ ] `AR(1)`
- [x] `AR(2)`
- [ ] `AR(0)`
- [ ] `AR(5)`

## Was bedeutet es, wenn ACF und PACF über Lag 0 hinaus keine signifikanten Ausschläge zeigen? {#q-shjk .multi}

- [x] Die Daten verhalten sich wahrscheinlich wie weißes Rauschen
- [ ] Vergangene Werte beeinflussen künftige Werte stark
- [x] Ein AR(0)-Modell kann passend sein
- [ ] Es wird ein AR-Modell hoher Ordnung benötigt
