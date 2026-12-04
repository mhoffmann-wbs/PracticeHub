---
id: uml-day-6
title: "UML Day 6: DBSCAN"
description: What DBSCAN can do that KMeans cannot, its hyperparameters, and how to compare clusterings of songs.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering]
lang: en
set: unsupervised-ml
order: 6
visibility: hidden
---

## What can DBSCAN do that KMeans cannot? {#q-99wm .multi}

- [x] Detect clusters of any shape (for instance, a double helix)
- [x] Decide the number of clusters for us
- [x] Classify some data as anomalies/outliers
- [ ] Cluster the data in spherical groups

## Which of the following are essential hyperparameters of DBSCAN? {#q-cz67 .multi}

- [x] `eps` (epsilon), which controls the radius within which data are considered neighbors
- [ ] `n_clusters`, which controls the number of clusters
- [ ] `perplexity`, which controls whether local or global structure is prioritized more
- [x] `min_samples` which sets a limit on how small the clusters can be

## How can you compare the performance of KMeans and DBSCAN when clustering songs into playlists? {#q-gizj .single}

- [ ] Inertia
- [x] Listening to the songs
- [ ] Silhouette score
- [ ] Preserved variance
