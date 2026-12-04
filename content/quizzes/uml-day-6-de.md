---
id: uml-day-6-de
title: "UML Tag 6: DBSCAN"
description: Was DBSCAN kann und KMeans nicht, seine Hyperparameter und wie sich Clusterings von Songs vergleichen lassen.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering]
lang: de
translationOf: uml-day-6
set: unsupervised-ml
order: 6
visibility: hidden
---

## Was kann DBSCAN, was KMeans nicht kann? {#q-99wm .multi}

- [x] Cluster beliebiger Form erkennen (zum Beispiel eine Doppelhelix)
- [x] Die Anzahl der Cluster für uns bestimmen
- [x] Einige Daten als Anomalien/Ausreißer klassifizieren
- [ ] Die Daten in kugelförmige Gruppen clustern

## Welche der folgenden Parameter sind wesentliche Hyperparameter von DBSCAN? {#q-cz67 .multi}

- [x] `eps` (Epsilon), das den Radius festlegt, in dem Daten als Nachbarn gelten
- [ ] `n_clusters`, das die Anzahl der Cluster festlegt
- [ ] `perplexity`, das festlegt, ob lokale oder globale Struktur stärker gewichtet wird
- [x] `min_samples`, das eine Untergrenze dafür setzt, wie klein die Cluster sein dürfen

## Wie kannst du die Performance von KMeans und DBSCAN vergleichen, wenn Songs zu Playlists geclustert werden? {#q-gizj .single}

- [ ] Inertia
- [x] Die Songs anhören
- [ ] Silhouette-Score
- [ ] Erhaltene Varianz
