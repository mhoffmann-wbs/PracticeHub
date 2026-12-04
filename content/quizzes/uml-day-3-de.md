---
id: uml-day-3-de
title: "UML Tag 3: Skalierung"
description: Warum und wann wir Daten skalieren, euklidische Distanz, Inertia und Silhouette-Score und der PowerTransformer.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering, scaling]
lang: de
translationOf: uml-day-3
set: unsupervised-ml
order: 3
visibility: hidden
---

## Warum skalieren wir Daten? {#q-xr81 .single}

- [ ] Kleinere Zahlen sind leichter zu interpretieren
- [ ] Damit die Werte als Wahrscheinlichkeiten interpretiert werden können
- [ ] Die Berechnungen dauern zu lange, wenn die Zahlen groß sind
- [x] Features mit größeren Wertebereichen können bei skalenabhängigen Metriken wie der Distanz als wichtiger gewertet werden

## Wann müssen wir Daten skalieren? {#q-2we9 .multi}

- [ ] Immer, wenn wir Algorithmen des maschinellen Lernens verwenden wollen
- [ ] Wenn die Daten in ihren ursprünglichen Einheiten bleiben sollen (Schläge pro Minute, Millisekunden usw.)
- [x] Bei distanzbasierten Algorithmen
- [x] Wenn wir die Varianz verschiedener Features vergleichen

## Was bedeutet es, die euklidische Distanz als Ähnlichkeitsmaß zu verwenden? {#q-7hsr .single}

- [x] Daten sind ähnlich, wenn sie bei allen Features nahe beieinanderliegende Werte haben
- [ ] Daten sind ähnlich, wenn sie zur selben dichten Gemeinschaft gehören, auch wenn sie auf gegenüberliegenden Seiten liegen
- [ ] Daten sind ähnlich, wenn sie ähnliche Verhältnisse ihrer Features haben (z. B. beide Songs haben doppelt so viel Danceability wie Speechiness)
- [ ] Daten sind ähnlich, wenn sie aus derselben Datenquelle stammen

## Was misst die Inertia? {#q-c44y .single}

- [x] Wie nah die Punkte eines Clusters an ihrem Zentroid liegen
- [ ] Wie klar die Cluster voneinander getrennt sind
- [ ] Wie viele Cluster es gibt
- [ ] Wie genau der Algorithmus die Daten geclustert hat

## Was misst der Silhouette-Score, was die Inertia nicht misst? {#q-jr0k .single}

- [ ] Wie groß die Cluster sind
- [x] Wie klar die Cluster voneinander getrennt sind
- [ ] Wie genau der Algorithmus die Daten geclustert hat
- [ ] Wie aussagekräftig die Cluster sind

## Was kann der PowerTransformer, was die Scaler nicht können? {#q-bgun .multi}

- [x] Er verändert die Verteilung der Daten
- [ ] Er verändert die Skala der Daten
- [x] Er bringt die Daten näher an eine Normalverteilung
- [ ] Er hat sich mit den Autobots verbündet und nicht mit den Decepticons
