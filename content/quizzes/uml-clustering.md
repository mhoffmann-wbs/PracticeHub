---
id: uml-clustering
title: UML clustering
description: What unsupervised learning can do, scaling, KMeans, PCA and t-SNE, DBSCAN and hierarchical clustering.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering, scaling, dimensionality-reduction]
lang: en
set: unsupervised-ml
order: 9
visibility: hidden
authors: [mhoffmann-wbs]
---

Answer on your own first. Choose "check each question" to see right away whether you were right.

## Which of the following can be done with unsupervised machine learning? {#q-5q6m .multi}

- [x] Clustering data into groups
- [x] Compressing/remapping a high dimensional dataset into fewer dimensions while preserving structure
- [x] Identifying anomalies in the dataset
- [ ] Training a machine to make predictions based on patterns in labeled data

## Which of the following are applications for unsupervised machine learning? {#q-l9em .multi}

- [x] Market segmentation
- [x] Compressing/remapping a high dimensional dataset into fewer dimensions while preserving structure
- [ ] Image classification
- [ ] Financial forecasting

## Which of the following are major limitations of UML? {#q-kgrw .multi}

- [x] UML does not tell us the meaning of the structures it detects i.e. what the mathematical structure corresponds with in the real world
- [x] It is generally difficult or even impossible to score how well UML algorithms are working
- [ ] UML cannot be combined with other machine learning methods
- [ ] UML requires labeled data that can be hard/expensive to acquire

## What kind of algorithm is KMeans? {#q-d8sg .single}

- [ ] Anomaly detection
- [ ] Dimensionality reduction
- [x] Clustering
- [ ] Classification

## How many clusters does KMeans segment the data into? {#q-u7ex .single}

- [ ] 5
- [x] You have to tell it how many
- [ ] One for every 100 rows in the dataset
- [ ] It depends on the structure of the data

## Why do we scale data? {#q-1nbp .single}

- [ ] Smaller numbers are easier to interpret
- [ ] So that the values can be interpreted as probabilities
- [ ] The calculations will take too long if the numbers are large
- [x] Features with wider ranges may be considered more important according to scale-dependent metrics like distance

## When do we have to scale data? {#q-lpyc .multi}

- [ ] Whenever we want to use machine learning algorithms
- [ ] When we want the data to stay in its original units (beats-per-minute, milliseconds, etc.)
- [x] When using distance-based algorithms
- [x] When comparing the variance of different features

## What does using Euclidean distance as a similarity metric imply? {#q-ap07 .single}

- [x] Data are similar when they have close values for all their features
- [ ] Data are similar when they are a part of the same dense community, even if they are on opposite sides of it
- [ ] Data are similar when they have similar ratios of their features (e.g. both songs have twice as much danceability as they do speechiness)
- [ ] Data are similar when they come from the same data source

## What does the inertia metric measure? {#q-dglb .single}

- [x] How close points in a cluster are to their centroid
- [ ] How distinct the clusters are from each other
- [ ] How many clusters there are
- [ ] How accurately the algorithm clustered the data

## What does the silhouette score measure that inertia does not? {#q-yvx8 .single}

- [ ] How large the clusters are
- [x] How distinct the clusters are from one another
- [ ] How accurately the algorithm clustered the data
- [ ] How meaningful the clusters are

## What does the PowerTransformer do that the scalers do not? {#q-ar7i .multi}

- [x] It alters the distribution of the data
- [ ] It changes the scale of the data
- [x] It forces the data toward a gaussian distribution
- [ ] It joined forces with the Autobots and not the Decepticons

## What is PCA helpful for {#q-u9n5 .multi}

- [x] Noise reduction
- [x] Making high-dimensional datasets visualizable
- [x] Avoiding the curse of dimensionality
- [x] Reducing dimensions while preserving variance

## What is t-SNE primarily used for? {#q-wd9b .single}

- [ ] Noise reduction
- [x] Making high-dimensional datasets visualizable
- [ ] Avoiding the curse of dimensionality
- [ ] Reducing dimensions while preserving variance

## What can t-SNE do that PCA cannot? {#q-1aoe .single}

- [x] Non-linear transformations
- [ ] Reduce the number of dimensions
- [ ] t-SNE can be used as a clustering algorithm
- [ ] Select components with the highest variance

## What does PCA maximally preserve when reducing the number of dimensions? {#q-m114 .multi}

- [ ] Information
- [x] Variance
- [x] The ability to distinguish between different data
- [ ] Meaningful relationships among the data

## What assumptions are we making when we use PCA for noise reduction? {#q-i3ce .multi}

- [x] Useful information in the dataset is structured linearly
- [x] Low variance is a sign that a dimension is not informative
- [ ] The data can be neatly clustered
- [ ] There is a lot of noise in the dataset

## What can DBSCAN do that KMeans cannot? {#q-d3oc .multi}

- [x] Detect clusters of any shape (for instance, a double helix)
- [x] Decide the number of clusters for us
- [x] Classify some data as anomalies/outliers
- [ ] Cluster the data in spherical groups

## Which of the following are essential hyperparameters of DBSCAN? {#q-94jk .multi}

- [x] esp (epsilon), which controls the radius within which data are considered neighbors
- [ ] n_clusters, which controls the number of clusters
- [ ] perplexity, which controls whether local or global structure is prioritized more
- [x] min_samples which sets a limit on how small the clusters can be

## How can you compare the performance of KMeans and DBSCAN when clustering songs into playlists? {#q-0ybr .single}

- [ ] Inertia
- [x] Listening to the songs
- [ ] Silhouette score
- [ ] Preserved variance

## Which of these can Agglomerative Clustering do? {#q-3hno .single}

- [x] Create a hierarchy of nested clusters
- [ ] Determine the number of clusters for us
- [ ] Classify some data as anomalies/outliers
- [ ] Label data that it wasn't fit to

## What does the dendrogram show us? {#q-bysr .multi}

- [x] The hierarchy of merged clusters
- [x] The value of our linkage metric (which is often distance) where each merge happened
- [x] How stable clusters are based on the length between merges, i.e. how long they lasted before being merged
- [ ] How meaningful the clusters are

## How can you compare the performance of KMeans, DBSCAN, and AgglomerativeClustering when clustering songs into playlists? {#q-ylfj .single}

- [ ] Inertia
- [x] Listening to the songs
- [ ] Silhouette score
- [ ] Preserved variance
