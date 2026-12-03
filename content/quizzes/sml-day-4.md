---
id: sml-day-4
title: "SML Day 4: Bias, variance, complexity and regularization"
description: Overfitting and underfitting, bias, variance and noise, model complexity, max_depth and regularization.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: en
set: supervised-ml
order: 4
visibility: hidden
authors: [mhoffmann-wbs]
---

## When the training accuracy is significantly higher than the testing accuracy, this is a sign that… {#q-ulet .single}

- [x] the model has overfit
- [ ] the model has underfit
- [ ] the model has not been fit to the training data yet
- [ ] there was a mistake in the train-test split

## What does it mean for an algorithm to have high bias? {#q-k12h .single}

- [ ] The model is making systematic errors, it has overfit
- [x] The model is making systematic errors, it has underfit
- [ ] The model cares more about training performance, causing it to underfit
- [ ] The model cares more about training performance, causing it to overfit

## What does it mean for an algorithm to have high variance? {#q-4z4z .single}

- [ ] The model’s bias is too low, causing it to underfit
- [ ] The model’s bias is too high, causing it to overfit
- [ ] The patterns it would detect in different random samples of the population would be different. It has underfit
- [x] The patterns it would detect in different random samples of the population would be different. It has overfit

## What is noise? {#q-8fi4 .single}

- [x] Noise is irregular variations in the data that don’t follow detectable population-wide patterns
- [ ] Noisiness is necessary for the model to be able to make generalizing predictions
- [ ] Noise describes how uncertain a model is in its predictions
- [ ] Noise is a performance metric that evaluates how well the model performs with edge-cases and outliers

## Which of the following are sources of noise? {#q-t1tb .multi}

- [x] Deviations from patterns due to randomness
- [x] Causes that are patterned but can't be detected in the dataset provided
- [x] Instances that are too specific to generalize
- [ ] Data leakage

## What happens when we allow more complexity in our models? {#q-6pf9 .multi}

- [x] The training accuracy (almost) always increases
- [ ] The testing accuracy (almost) always decreases
- [x] The model is more likely to overfit
- [x] The model can detect more nuanced patterns in the data

## What is the purpose of max_depth? {#q-pmuh .single}

- [ ] Max_depth maximizes the number of questions the tree can ask, increasing its complexity
- [x] Max_depth constrains the complexity of a decision tree, reducing overfitting
- [ ] Max_depth puts a strict limit on the size of the leaf nodes of a decision tree
- [ ] Max_depth presets a specific number of questions the tree asks of the data

## What is regularization? {#q-8dqn .single}

- [x] A method for reducing overfitting by constraining the complexity of the model
- [ ] A preprocessing method that reduces the variance of the data
- [ ] A method where the data scientist sets aside a portion of data called “validation data” to reduce overfitting
- [ ] A preprocessing method that increases variance in the data

## Which three of these are the major sources of error? (choose three) {#q-c1ys .multi}

- [x] Bias
- [x] Variance
- [x] Noise
- [ ] Data Leakage
