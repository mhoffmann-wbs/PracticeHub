---
id: sml-day-11
title: "SML Day 11: The tough ones"
description: "The questions from the first week that most people got wrong: baselines, variance, noise, complexity, cross-validation and precision."
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: en
set: supervised-ml
order: 11
visibility: hidden
authors: [mhoffmann-wbs]
---

## What are examples of baseline models? {#q-g3p4 .multi}

- [x] Dummy models that just predict the most common class in the training data every time
- [x] Heuristic models handcrafted based on domain knowledge and/or basic data exploration
- [x] Very simple ML models like a small decision tree
- [ ] Principal component analysis for dimensionality reduction

## What does it mean for an algorithm to have high variance? {#q-d3z7 .single}

- [ ] The model’s bias is too low, causing it to underfit
- [ ] The model’s bias is too high, causing it to overfit
- [ ] The patterns it would detect in different random samples of the population would be different. It has underfit
- [x] The patterns it would detect in different random samples of the population would be different. It has overfit

## Which of the following are sources of noise? {#q-3lq6 .multi}

- [x] Deviations from patterns due to randomness
- [x] Causes that are patterned but can't be detected in the dataset provided
- [x] Instances that are too specific to generalize
- [ ] Data leakage

## What happens when we allow more complexity in our models? {#q-f46n .multi}

- [x] The training accuracy (almost) always increases
- [ ] The testing accuracy (almost) always decreases
- [x] The model is more likely to overfit
- [x] The model can detect more nuanced patterns in the data

## What is cross-validation? {#q-6c3c .single}

- [ ] A method that automatically tunes hyperparameter settings
- [ ] An optimization algorithm that efficiently adjusts model parameters to fit them to the data
- [ ] A method where we set aside some data as “validation data” and test our models on that data for the remainder of the tuning process
- [x] A method where we train models with the same hyperparameters on different subsets of the training data, and test them on the remaining training data

## What does the CV score evaluate? {#q-8grw .multi}

- [ ] A particular model
- [x] The algorithm and its hyperparameters
- [x] The preprocessing choices
- [x] The data cleaning

## What does precision measure? {#q-cthq .single}

- [ ] What percentage of truly positive cases were correctly classified
- [x] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives
