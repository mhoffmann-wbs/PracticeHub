---
id: sml-day-5
title: "SML Day 5: Data leakage and cross-validation"
description: What data leakage is and how to prevent it, cross-validation and what the CV score evaluates.
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
lang: en
set: supervised-ml
order: 5
visibility: hidden
authors: [mhoffmann-wbs]
---

## What is data leakage? {#q-9f20 .single}

- [x] When the model somehow gets access to information about the test that it would not have when making predictions in the real world
- [ ] When information in the labeled dataset is corrupted or lost
- [ ] When the model misclassifies the training data
- [ ] When data starts to drip out of the computer

## How can we prevent data leakage? {#q-5urw .multi}

- [x] By not looking at the testing data during data exploration
- [ ] By restricting model complexity (regularisation)
- [x] By not altering the model in response to testing performance
- [x] By using cross-validation to evaluate the model’s ability to generalize without using the testing data

## What is cross-validation? {#q-jnlt .single}

- [ ] A method that automatically tunes hyperparameter settings
- [ ] An optimization algorithm that efficiently adjusts model parameters to fit them to the data
- [ ] A method where we set aside some data as “validation data” and test our models on that data for the remainder of the tuning process
- [x] A method where we train models with the same hyperparameters on different subsets of the training data, and test them on the remaining training data

## Why is cross-validation helpful for hyperparameter tuning? {#q-uphv .single}

- [ ] It creates the best model by refining it through repeated training
- [ ] It generates many models with different hyperparameters and gives us the best one
- [x] We can measure generalization performance without using the testing data
- [ ] It can tell us if a model trained with certain hyperparameters has underfit by comparing the scores of each fit made with those settings

## What does the CV score evaluate? {#q-7fiu .multi}

- [ ] A particular model
- [x] The algorithm and its hyperparameters
- [x] The preprocessing choices
- [x] The data cleaning
