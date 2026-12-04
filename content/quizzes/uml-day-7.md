---
id: uml-day-7
title: "UML Day 7: Hierarchical clustering"
description: What Agglomerative Clustering can do, reading a dendrogram, and how to compare three clusterings of songs.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering]
lang: en
set: unsupervised-ml
order: 7
visibility: hidden
---

## Which of these can Agglomerative Clustering do? {#q-4514 .single}

- [x] Create a hierarchy of nested clusters
- [ ] Determine the number of clusters for us
- [ ] Classify some data as anomalies/outliers
- [ ] Label data that it wasn't fit to

## What does the dendrogram show us? {#q-5zzz .multi}

- [x] The hierarchy of merged clusters
- [x] The value of our linkage metric (which is often distance) where each merge happened
- [x] How stable clusters are based on the length between merges, i.e. how long they lasted before being merged
- [ ] How meaningful the clusters are

## How can you compare the performance of KMeans, DBSCAN, and AgglomerativeClustering when clustering songs into playlists? {#q-zkzg .single}

- [ ] Inertia
- [x] Listening to the songs
- [ ] Silhouette score
- [ ] Preserved variance
