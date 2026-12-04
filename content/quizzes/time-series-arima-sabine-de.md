---
id: time-series-arima-sabine-de
title: "ARIMA und SARIMA (Sabine)"
description: "Die AR-, I- und MA-Komponenten von ARIMA, das Lesen einer ARIMA(p,d,q)-Angabe und die saisonalen Parameter von SARIMA."
courses: [data-science, data-analytics]
topics: [time-series]
lang: de
translationOf: time-series-arima-sabine
set: time-series
order: 4
visibility: hidden
---

## Wofür steht die Komponente „I“ in ARIMA? {#q-wc89 .single}

- [ ] Interpolation: Auffüllen fehlender Werte
- [x] Integration: Differenzieren der Reihe, um sie stationär zu machen
- [ ] Initialisierung: Startwerte für Parameter
- [ ] Inversion: Umwandlung von Residuen in Prognosen

## Welche Aussagen zu den ARIMA-Komponenten stimmen? {#q-ehhn .multi}

- [x] Der AR-Teil nutzt vergangene Werte der Reihe als Prädiktoren
- [ ] Der MA-Teil glättet die Reihe mit einem einfachen gleitenden Durchschnitt vergangener Werte
- [x] Der MA-Teil nutzt vergangene Fehlerterme (Residuen), um Prognosen zu verbessern
- [ ] Der I-Teil entfernt Saisonalität automatisch ohne Differenzieren

## Du passt ein `ARIMA(2,1,1)`-Modell an. Was beschreibt es am besten? {#q-510u .multi}

- [x] Die Reihe wird einmal differenziert, um den Trend zu entfernen
- [x] Es nutzt die letzten 2 Werte und den letzten 1 Fehlerterm
- [ ] Es nutzt die letzten 2 Fehler und 1 Wert
- [ ] Es nimmt weder Trend noch Autokorrelation an

## Warum fügt man einem SARIMA-Modell hauptsächlich die saisonalen Parameter `(P,D,Q,s)` hinzu? {#q-vfaz .single}

- [x] Um sich wiederholende Muster in festen Abständen zu modellieren
- [ ] Um die Modellkomplexität zu verringern
- [ ] Um nicht saisonale Muster in den Residuen zu erfassen
- [ ] Um das Modell deterministisch statt stochastisch zu machen

## Was bedeutet die `[12]` in einem `SARIMA(1,0,1)(1,1,0)[12]`? {#q-p6f6 .single}

- [ ] Es werden 12 vorherige Lags im Modell verwendet
- [ ] Die Reihe wird 12-mal differenziert
- [x] Die saisonale Periode beträgt 12 (z. B. Monatsdaten mit jährlicher Saisonalität)
- [ ] Das Modell prognostiziert 12 Schritte voraus

## Was bedeutet es in einem SARIMA-Modell typischerweise, wenn `P=1, D=1, Q=1` gesetzt wird? {#q-4sew .single}

- [ ] Das Modell enthält einen nicht saisonalen AR-Term, einen MA-Term und eine erste Differenz
- [ ] Das Modell ignoriert alle saisonalen Komponenten und nutzt nur die nicht saisonale ARIMA-Struktur
- [x] Das Modell enthält einen saisonalen autoregressiven Term, eine saisonale Differenz und einen saisonalen gleitenden Durchschnittsterm
- [ ] Das Modell eignet sich nur für nicht saisonale Daten
