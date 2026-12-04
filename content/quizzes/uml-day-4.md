---
id: uml-day-4
title: "UML Day 4: Dimensionality reduction"
description: What PCA and t-SNE are used for, how they differ, and the assumptions behind PCA noise reduction.
courses: [data-science, data-analytics]
topics: [machine-learning, unsupervised-learning, dimensionality-reduction]
lang: en
set: unsupervised-ml
order: 4
visibility: hidden
---

## What is PCA helpful for {#q-yxdu .multi}

- [x] Noise reduction
- [x] Making high-dimensional datasets visualizable
- [x] Avoiding the curse of dimensionality
- [x] Reducing dimensions while preserving variance

## What is t-SNE primarily used for? {#q-mm0w .single}

- [ ] Noise reduction
- [x] Making high-dimensional datasets visualizable
- [ ] Avoiding the curse of dimensionality
- [ ] Reducing dimensions while preserving variance

## What can t-SNE do that PCA cannot? {#q-koyy .single}

- [x] Non-linear transformations
- [ ] Reduce the number of dimensions
- [ ] t-SNE can be used as a clustering algorithm
- [ ] Select components with the highest variance

## What does PCA maximally preserve when reducing the number of dimensions? {#q-dywz .multi}

- [ ] Information
- [x] Variance
- [x] The ability to distinguish between different data
- [ ] Meaningful relationships among the data

## What assumptions are we making when we use PCA for noise reduction? {#q-34bp .multi}

- [x] Useful information in the dataset is structured linearly
- [x] Low variance is a sign that a dimension is not informative
- [ ] The data can be neatly clustered
- [ ] There is a lot of noise in the dataset
