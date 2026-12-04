---
id: uml-day-5-recap-de
title: "UML Tag 5: Wiederholung"
description: Wiederholung der Aufgaben des unüberwachten Lernens, Skalierung, euklidische Distanz, PowerTransformer und PCA zur Rauschunterdrückung.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, scaling, dimensionality-reduction]
lang: de
translationOf: uml-day-5-recap
set: unsupervised-ml
order: 5
visibility: hidden
---

## Was lässt sich mit unüberwachtem maschinellem Lernen machen? {#q-hgw5 .multi}

- [x] Daten in Gruppen einteilen (Clustering)
- [x] Einen hochdimensionalen Datensatz in weniger Dimensionen überführen und dabei die Struktur erhalten
- [x] Anomalien im Datensatz erkennen
- [ ] Eine Maschine trainieren, Vorhersagen auf Basis von Mustern in gelabelten Daten zu treffen

## Welche der folgenden Aussagen sind Anwendungen für unüberwachtes maschinelles Lernen? {#q-eypm .multi}

- [x] Marktsegmentierung
- [x] Einen hochdimensionalen Datensatz in weniger Dimensionen überführen und dabei die Struktur erhalten
- [ ] Bildklassifikation
- [ ] Finanzprognosen

## Warum skalieren wir Daten? {#q-cx7j .single}

- [ ] Kleinere Zahlen sind leichter zu interpretieren
- [ ] Damit die Werte als Wahrscheinlichkeiten interpretiert werden können
- [ ] Die Berechnungen dauern zu lange, wenn die Zahlen groß sind
- [x] Features mit größeren Wertebereichen können bei skalenabhängigen Metriken wie der Distanz als wichtiger gewertet werden

## Was bedeutet es, die euklidische Distanz als Ähnlichkeitsmaß zu verwenden? {#q-ghaw .single}

- [x] Daten sind ähnlich, wenn sie bei allen Features nahe beieinanderliegende Werte haben
- [ ] Daten sind ähnlich, wenn sie zur selben dichten Gemeinschaft gehören, auch wenn sie auf gegenüberliegenden Seiten liegen
- [ ] Daten sind ähnlich, wenn sie ähnliche Verhältnisse ihrer Features haben (z. B. beide Songs haben doppelt so viel Danceability wie Speechiness)
- [ ] Daten sind ähnlich, wenn sie aus derselben Datenquelle stammen

## Was kann der PowerTransformer, was die Scaler nicht können? {#q-97jy .multi}

- [x] Er verändert die Verteilung der Daten
- [ ] Er verändert die Skala der Daten
- [x] Er bringt die Daten näher an eine Normalverteilung
- [ ] Er hat sich mit den Autobots verbündet und nicht mit den Decepticons

## Welche Annahmen treffen wir, wenn wir PCA zur Rauschunterdrückung verwenden? {#q-bppv .multi}

- [x] Nützliche Informationen im Datensatz sind linear strukturiert
- [x] Geringe Varianz ist ein Zeichen dafür, dass eine Dimension nicht informativ ist
- [ ] Die Daten lassen sich sauber clustern
- [ ] Der Datensatz enthält viel Rauschen
