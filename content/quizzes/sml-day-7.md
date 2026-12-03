---
id: sml-day-7
title: "SML Day 7: Model selection"
description: Linear models, how KNN predicts, SVC kernels and what to consider when choosing a model.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: en
set: supervised-ml
order: 7
visibility: hidden
authors: [mhoffmann-wbs]
---

## Which of the models we’ve studied is a linear model? {#q-i0ar .single}

- [x] Logistic Regression
- [ ] Decision Tree
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifiers using the default kernel (RBF)

## How does KNN make its predictions? {#q-enuw .single}

- [x] By having a predefined number of training data observations closest to the new data vote on how to classify it
- [ ] By having all the training data within a certain predefined radius vote on how to classify it
- [ ] By calculating the distance to all the training data and computing a weighted vote based on distance
- [ ] By grouping the data using centroids, and classifying the data according to the majority in the cluster

## How do the different kernels affect the SVC model? {#q-c9ca .multi}

- [x] They determine the kinds of “transformations of space” that can be used to make the data linearly separable
- [x] They determine whether or not the model can capture non-linear patterns
- [x] They can dramatically change the processing time for training and predicting
- [x] They determine whether the model can measure the importance of each feature (using the .coef_ attribute)

## Which of these are important to consider when choosing a model? {#q-b13p .multi}

- [x] Whether the model can only predict linear patterns
- [x] The time it takes to train the model
- [x] Whether the model can work well with the limited amount of training data available
- [x] The time it takes to make predictions with the model
