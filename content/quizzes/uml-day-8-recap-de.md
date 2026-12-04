---
id: uml-day-8-recap-de
title: "UML Tag 8: Wiederholung"
description: Wiederholung von euklidischer Distanz, PCA zur Rauschunterdrückung, DBSCAN und dem Vergleich von KMeans, DBSCAN und Agglomerative Clustering.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering, dimensionality-reduction]
lang: de
translationOf: uml-day-8-recap
set: unsupervised-ml
order: 8
visibility: hidden
---

## Was bedeutet es, die euklidische Distanz als Ähnlichkeitsmaß zu verwenden? {#q-z7as .single}

- [x] Daten sind ähnlich, wenn sie bei allen Features nahe beieinanderliegende Werte haben
- [ ] Daten sind ähnlich, wenn sie zur selben dichten Gemeinschaft gehören, auch wenn sie auf gegenüberliegenden Seiten liegen
- [ ] Daten sind ähnlich, wenn sie ähnliche Verhältnisse ihrer Features haben (z. B. beide Songs haben doppelt so viel Danceability wie Speechiness)
- [ ] Daten sind ähnlich, wenn sie aus derselben Datenquelle stammen

## Welche Annahmen treffen wir, wenn wir PCA zur Rauschunterdrückung verwenden? {#q-vert .multi}

- [x] Nützliche Informationen im Datensatz sind linear strukturiert
- [x] Geringe Varianz ist ein Zeichen dafür, dass eine Dimension nicht informativ ist
- [ ] Die Daten lassen sich sauber clustern
- [ ] Der Datensatz enthält viel Rauschen

## Was kann DBSCAN, was KMeans nicht kann? {#q-lxca .multi}

- [x] Cluster beliebiger Form erkennen (zum Beispiel eine Doppelhelix)
- [x] Die Anzahl der Cluster für uns bestimmen
- [x] Einige Daten als Anomalien/Ausreißer klassifizieren
- [ ] Die Daten in kugelförmige Gruppen clustern

## Wie kannst du die Performance von KMeans und DBSCAN vergleichen, wenn Songs zu Playlists geclustert werden? {#q-w3k7 .single}

- [ ] Inertia
- [x] Die Songs anhören
- [ ] Silhouette-Score
- [ ] Erhaltene Varianz

## Wie kannst du die Performance von KMeans, DBSCAN und AgglomerativeClustering vergleichen, wenn Songs zu Playlists geclustert werden? {#q-te1n .single}

- [ ] Inertia
- [x] Die Songs anhören
- [ ] Silhouette-Score
- [ ] Erhaltene Varianz
