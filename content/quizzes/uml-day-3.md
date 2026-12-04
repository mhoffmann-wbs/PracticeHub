---
id: uml-day-3
title: "UML Day 3: Scaling"
description: Why and when to scale data, Euclidean distance, inertia and silhouette score, and the PowerTransformer.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, clustering, scaling]
lang: en
set: unsupervised-ml
order: 3
visibility: hidden
---

## Why do we scale data? {#q-xr81 .single}

- [ ] Smaller numbers are easier to interpret
- [ ] So that the values can be interpreted as probabilities
- [ ] The calculations will take too long if the numbers are large
- [x] Features with wider ranges may be considered more important according to scale-dependent metrics like distance

## When do we have to scale data? {#q-2we9 .multi}

- [ ] Whenever we want to use machine learning algorithms
- [ ] When we want the data to stay in its original units (beats-per-minute, milliseconds, etc.)
- [x] When using distance-based algorithms
- [x] When comparing the variance of different features

## What does using Euclidean distance as a similarity metric imply? {#q-7hsr .single}

- [x] Data are similar when they have close values for all their features
- [ ] Data are similar when they are a part of the same dense community, even if they are on opposite sides of it
- [ ] Data are similar when they have similar ratios of their features (e.g. both songs have twice as much danceability as they do speechiness)
- [ ] Data are similar when they come from the same data source

## What does the inertia metric measure? {#q-c44y .single}

- [x] How close points in a cluster are to their centroid
- [ ] How distinct the clusters are from each other
- [ ] How many clusters there are
- [ ] How accurately the algorithm clustered the data

## What does the silhouette score measure that inertia does not? {#q-jr0k .single}

- [ ] How large the clusters are
- [x] How distinct the clusters are from one another
- [ ] How accurately the algorithm clustered the data
- [ ] How meaningful the clusters are

## What does the PowerTransformer do that the scalers do not? {#q-bgun .multi}

- [x] It alters the distribution of the data
- [ ] It changes the scale of the data
- [x] It forces the data toward a gaussian distribution
- [ ] It joined forces with the Autobots and not the Decepticons
