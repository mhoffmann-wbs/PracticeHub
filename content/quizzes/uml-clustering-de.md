---
id: uml-clustering-de
title: UML Clustering
description: Was unüberwachtes Lernen kann, Skalierung, KMeans, PCA und t-SNE, DBSCAN und hierarchisches Clustering.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering, scaling, dimensionality-reduction]
lang: de
translationOf: uml-clustering
set: unsupervised-ml
order: 9
visibility: hidden
---

Beantworte die Fragen zuerst selbst. Wähle „Jede Frage prüfen“, um gleich zu sehen, ob du richtig lagst.

## Was lässt sich mit unüberwachtem maschinellem Lernen machen? {#q-5q6m .multi}

- [x] Daten in Gruppen einteilen (Clustering)
- [x] Einen hochdimensionalen Datensatz in weniger Dimensionen überführen und dabei die Struktur erhalten
- [x] Anomalien im Datensatz erkennen
- [ ] Eine Maschine trainieren, Vorhersagen auf Basis von Mustern in gelabelten Daten zu treffen

## Welche der folgenden Aussagen sind Anwendungen für unüberwachtes maschinelles Lernen? {#q-l9em .multi}

- [x] Marktsegmentierung
- [x] Einen hochdimensionalen Datensatz in weniger Dimensionen überführen und dabei die Struktur erhalten
- [ ] Bildklassifikation
- [ ] Finanzprognosen

## Welche der folgenden Aussagen sind wesentliche Einschränkungen von UML? {#q-kgrw .multi}

- [x] UML sagt uns nicht, was die erkannten Strukturen bedeuten, d. h. wofür die mathematische Struktur in der realen Welt steht
- [x] Es ist in der Regel schwierig oder sogar unmöglich zu bewerten, wie gut UML-Algorithmen funktionieren
- [ ] UML kann nicht mit anderen Methoden des maschinellen Lernens kombiniert werden
- [ ] UML benötigt gelabelte Daten, die schwer oder teuer zu beschaffen sein können

## Was für ein Algorithmus ist KMeans? {#q-d8sg .single}

- [ ] Anomalieerkennung
- [ ] Dimensionsreduktion
- [x] Clustering
- [ ] Klassifikation

## In wie viele Cluster teilt KMeans die Daten ein? {#q-u7ex .single}

- [ ] 5
- [x] Man muss es ihm sagen
- [ ] Eines pro 100 Zeilen im Datensatz
- [ ] Das hängt von der Struktur der Daten ab

## Warum skalieren wir Daten? {#q-1nbp .single}

- [ ] Kleinere Zahlen sind leichter zu interpretieren
- [ ] Damit die Werte als Wahrscheinlichkeiten interpretiert werden können
- [ ] Die Berechnungen dauern zu lange, wenn die Zahlen groß sind
- [x] Features mit größeren Wertebereichen können bei skalenabhängigen Metriken wie der Distanz als wichtiger gewertet werden

## Wann müssen wir Daten skalieren? {#q-lpyc .multi}

- [ ] Immer, wenn wir Algorithmen des maschinellen Lernens verwenden wollen
- [ ] Wenn die Daten in ihren ursprünglichen Einheiten bleiben sollen (Schläge pro Minute, Millisekunden usw.)
- [x] Bei distanzbasierten Algorithmen
- [x] Wenn wir die Varianz verschiedener Features vergleichen

## Was bedeutet es, die euklidische Distanz als Ähnlichkeitsmaß zu verwenden? {#q-ap07 .single}

- [x] Daten sind ähnlich, wenn sie bei allen Features nahe beieinanderliegende Werte haben
- [ ] Daten sind ähnlich, wenn sie zur selben dichten Gemeinschaft gehören, auch wenn sie auf gegenüberliegenden Seiten liegen
- [ ] Daten sind ähnlich, wenn sie ähnliche Verhältnisse ihrer Features haben (z. B. beide Songs haben doppelt so viel Danceability wie Speechiness)
- [ ] Daten sind ähnlich, wenn sie aus derselben Datenquelle stammen

## Was misst die Inertia? {#q-dglb .single}

- [x] Wie nah die Punkte eines Clusters an ihrem Zentroid liegen
- [ ] Wie klar die Cluster voneinander getrennt sind
- [ ] Wie viele Cluster es gibt
- [ ] Wie genau der Algorithmus die Daten geclustert hat

## Was misst der Silhouette-Score, was die Inertia nicht misst? {#q-yvx8 .single}

- [ ] Wie groß die Cluster sind
- [x] Wie klar die Cluster voneinander getrennt sind
- [ ] Wie genau der Algorithmus die Daten geclustert hat
- [ ] Wie aussagekräftig die Cluster sind

## Was kann der PowerTransformer, was die Scaler nicht können? {#q-ar7i .multi}

- [x] Er verändert die Verteilung der Daten
- [ ] Er verändert die Skala der Daten
- [x] Er bringt die Daten näher an eine Normalverteilung
- [ ] Er hat sich mit den Autobots verbündet und nicht mit den Decepticons

## Wofür ist PCA nützlich? {#q-u9n5 .multi}

- [x] Rauschunterdrückung
- [x] Hochdimensionale Datensätze visualisierbar machen
- [x] Den Fluch der Dimensionalität vermeiden
- [x] Dimensionen reduzieren und dabei die Varianz erhalten

## Wofür wird t-SNE hauptsächlich verwendet? {#q-wd9b .single}

- [ ] Rauschunterdrückung
- [x] Hochdimensionale Datensätze visualisierbar machen
- [ ] Den Fluch der Dimensionalität vermeiden
- [ ] Dimensionen reduzieren und dabei die Varianz erhalten

## Was kann t-SNE, was PCA nicht kann? {#q-1aoe .single}

- [x] Nichtlineare Transformationen
- [ ] Die Anzahl der Dimensionen reduzieren
- [ ] t-SNE kann als Clustering-Algorithmus verwendet werden
- [ ] Komponenten mit der höchsten Varianz auswählen

## Was erhält PCA beim Reduzieren der Dimensionen maximal? {#q-m114 .multi}

- [ ] Information
- [x] Varianz
- [x] Die Fähigkeit, verschiedene Daten voneinander zu unterscheiden
- [ ] Aussagekräftige Beziehungen zwischen den Daten

## Welche Annahmen treffen wir, wenn wir PCA zur Rauschunterdrückung verwenden? {#q-i3ce .multi}

- [x] Nützliche Informationen im Datensatz sind linear strukturiert
- [x] Geringe Varianz ist ein Zeichen dafür, dass eine Dimension nicht informativ ist
- [ ] Die Daten lassen sich sauber clustern
- [ ] Der Datensatz enthält viel Rauschen

## Was kann DBSCAN, was KMeans nicht kann? {#q-d3oc .multi}

- [x] Cluster beliebiger Form erkennen (zum Beispiel eine Doppelhelix)
- [x] Die Anzahl der Cluster für uns bestimmen
- [x] Einige Daten als Anomalien/Ausreißer klassifizieren
- [ ] Die Daten in kugelförmige Gruppen clustern

## Welche der folgenden Parameter sind wesentliche Hyperparameter von DBSCAN? {#q-94jk .multi}

- [x] `esp` (Epsilon), das den Radius festlegt, in dem Daten als Nachbarn gelten
- [ ] `n_clusters`, das die Anzahl der Cluster festlegt
- [ ] `perplexity`, das festlegt, ob lokale oder globale Struktur stärker gewichtet wird
- [x] `min_samples`, das eine Untergrenze dafür setzt, wie klein die Cluster sein dürfen

## Wie kannst du die Performance von KMeans und DBSCAN vergleichen, wenn Songs zu Playlists geclustert werden? {#q-0ybr .single}

- [ ] Inertia
- [x] Die Songs anhören
- [ ] Silhouette-Score
- [ ] Erhaltene Varianz

## Was kann Agglomerative Clustering? {#q-3hno .single}

- [x] Eine Hierarchie verschachtelter Cluster erstellen
- [ ] Die Anzahl der Cluster für uns bestimmen
- [ ] Einige Daten als Anomalien/Ausreißer klassifizieren
- [ ] Daten labeln, mit denen es nicht gefittet wurde

## Was zeigt uns das Dendrogramm? {#q-bysr .multi}

- [x] Die Hierarchie der zusammengeführten Cluster
- [x] Den Wert unserer Linkage-Metrik (oft eine Distanz), bei dem jede Zusammenführung stattfand
- [x] Wie stabil Cluster sind, anhand des Abstands zwischen den Zusammenführungen, d. h. wie lange sie bestanden, bevor sie zusammengeführt wurden
- [ ] Wie aussagekräftig die Cluster sind

## Wie kannst du die Performance von KMeans, DBSCAN und AgglomerativeClustering vergleichen, wenn Songs zu Playlists geclustert werden? {#q-ylfj .single}

- [ ] Inertia
- [x] Die Songs anhören
- [ ] Silhouette-Score
- [ ] Erhaltene Varianz
