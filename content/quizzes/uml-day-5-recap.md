---
id: uml-day-5-recap
title: "UML Day 5: Recap"
description: Recap of the tasks of unsupervised learning, scaling, Euclidean distance, the PowerTransformer and PCA for noise reduction.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, scaling, dimensionality-reduction]
lang: en
set: unsupervised-ml
order: 5
visibility: hidden
---

## Which of the following can be done with unsupervised machine learning? {#q-hgw5 .multi}

- [x] Clustering data into groups
- [x] Compressing/remapping a high dimensional dataset into fewer dimensions while preserving structure
- [x] Identifying anomalies in the dataset
- [ ] Training a machine to make predictions based on patterns in labeled data

## Which of the following are applications for unsupervised machine learning? {#q-eypm .multi}

- [x] Market segmentation
- [x] Compressing/remapping a high dimensional dataset into fewer dimensions while preserving structure
- [ ] Image classification
- [ ] Financial forecasting

## Why do we scale data? {#q-cx7j .single}

- [ ] Smaller numbers are easier to interpret
- [ ] So that the values can be interpreted as probabilities
- [ ] The calculations will take too long if the numbers are large
- [x] Features with wider ranges may be considered more important according to scale-dependent metrics like distance

## What does using Euclidean distance as a similarity metric imply? {#q-ghaw .single}

- [x] Data are similar when they have close values for all their features
- [ ] Data are similar when they are a part of the same dense community, even if they are on opposite sides of it
- [ ] Data are similar when they have similar ratios of their features (e.g. both songs have twice as much danceability as they do speechiness)
- [ ] Data are similar when they come from the same data source

## What does the PowerTransformer do that the scalers do not? {#q-97jy .multi}

- [x] It alters the distribution of the data
- [ ] It changes the scale of the data
- [x] It forces the data toward a gaussian distribution
- [ ] It joined forces with the Autobots and not the Decepticons

## What assumptions are we making when we use PCA for noise reduction? {#q-bppv .multi}

- [x] Useful information in the dataset is structured linearly
- [x] Low variance is a sign that a dimension is not informative
- [ ] The data can be neatly clustered
- [ ] There is a lot of noise in the dataset
