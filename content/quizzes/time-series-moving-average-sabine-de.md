---
id: time-series-moving-average-sabine-de
title: "Gleitende Durchschnitte (Sabine)"
description: "Wozu gleitende Durchschnitte dienen, die Wirkung kleiner und großer Fenstergrößen, wie das Fenster wandert und warum die Prognose plötzlichen Änderungen hinterherhinkt."
courses: [data-science, data-analytics]
topics: [time-series]
lang: de
translationOf: time-series-moving-average-sabine
set: time-series
order: 3
visibility: hidden
---

## Wozu dient der gleitende Durchschnitt bei der Zeitreihenprognose hauptsächlich? {#q-6hwn .multi}

- [x] Kurzfristiges Rauschen glätten
- [x] Längerfristige Trends hervorheben
- [ ] Saisonale Muster direkt erkennen
- [ ] Jede Schwankung aus den Daten entfernen

## Was passiert, wenn du für einen gleitenden Durchschnitt ein sehr kleines Fenster wählst (z. B. `window = 2`)? {#q-qwh8 .multi}

- [ ] Die Prognose ignoriert aktuelle Daten
- [ ] Die Prognose ändert sich langsam
- [x] Die Prognose reagiert schnell auf aktuelle Änderungen
- [x] Die Prognose wird unruhiger und weniger glatt

## Welche Wirkung hat ein sehr großes Fenster (z. B. 12 Monate statt 3) typischerweise? {#q-gmlg .multi}

- [x] Die Prognose wird glatter
- [ ] Die Prognose reagiert empfindlicher auf aktuelle Ausschläge
- [x] Die Prognose hinkt Wendepunkten hinterher
- [ ] Die Prognose reagiert sehr schnell auf neue Trends

## Welche Aussage beschreibt am besten, wie das Fenster bei einem einfachen gleitenden Durchschnitt wandert? {#q-sd94 .single}

- [ ] Das Fenster wächst ständig und verwirft nie vergangene Daten
- [x] Sobald ein neuer tatsächlicher Datenpunkt eintrifft, fällt der älteste Punkt im Fenster heraus
- [ ] Das Fenster springt zufällig durch den Datensatz
- [ ] Die Prognose nutzt nur den ersten Wert der Reihe, um den Durchschnitt zu aktualisieren

## Warum hinkt eine Prognose mit gleitendem Durchschnitt einer plötzlichen Verschiebung der Daten nach oben oder unten oft „hinterher“? {#q-gmn0 .single}

- [ ] Weil sie überhaupt keine historischen Daten nutzt
- [ ] Weil sie rein auf Saisonalität beruht
- [ ] Weil sich das Fenster automatisch an künftige Werte anpasst
- [x] Weil sie ältere Werte zusammen mit aktuellen mittelt
