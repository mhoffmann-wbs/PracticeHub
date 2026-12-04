---
id: uml-day-8-recap
title: "UML Day 8: Recap"
description: Recap of Euclidean distance, PCA for noise reduction, DBSCAN, and comparing KMeans, DBSCAN and Agglomerative Clustering.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering, dimensionality-reduction]
lang: en
set: unsupervised-ml
order: 8
visibility: hidden
---

## What does using Euclidean distance as a similarity metric imply? {#q-z7as .single}

- [x] Data are similar when they have close values for all their features
- [ ] Data are similar when they are a part of the same dense community, even if they are on opposite sides of it
- [ ] Data are similar when they have similar ratios of their features (e.g. both songs have twice as much danceability as they do speechiness)
- [ ] Data are similar when they come from the same data source

## What assumptions are we making when we use PCA for noise reduction? {#q-vert .multi}

- [x] Useful information in the dataset is structured linearly
- [x] Low variance is a sign that a dimension is not informative
- [ ] The data can be neatly clustered
- [ ] There is a lot of noise in the dataset

## What can DBSCAN do that KMeans cannot? {#q-lxca .multi}

- [x] Detect clusters of any shape (for instance, a double helix)
- [x] Decide the number of clusters for us
- [x] Classify some data as anomalies/outliers
- [ ] Cluster the data in spherical groups

## How can you compare the performance of KMeans and DBSCAN when clustering songs into playlists? {#q-w3k7 .single}

- [ ] Inertia
- [x] Listening to the songs
- [ ] Silhouette score
- [ ] Preserved variance

## How can you compare the performance of KMeans, DBSCAN, and AgglomerativeClustering when clustering songs into playlists? {#q-te1n .single}

- [ ] Inertia
- [x] Listening to the songs
- [ ] Silhouette score
- [ ] Preserved variance
