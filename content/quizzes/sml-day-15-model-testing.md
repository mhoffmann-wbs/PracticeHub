---
id: sml-day-15-model-testing
title: "SML Day 15: Cross-validation for model evaluation"
description: cross_val_score and cross_validate, variance across folds, TimeSeriesSplit, GroupKFold and StratifiedKFold, cv in GridSearchCV.
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
lang: en
set: supervised-ml
order: 15
visibility: hidden
authors: [mhoffmann-wbs]
---

## What is one major difference between cross_val_score() and cross_validate() in scikit-learn? {#q-n2z2 .single}

- [ ] cross_val_score() allows you to retrieve trained estimators, cross_validate() does not
- [ ] cross_val_score() supports multiple scoring metrics, cross_validate() supports only one
- [x] cross_val_score() returns only test scores, cross_validate() can return additional info like train scores and fit times
- [ ] cross_val_score() performs random data splits, cross_validate() uses stratified splits by default

## What does a high variance in cross-validation scores across folds typically indicate? {#q-jo1v .single}

- [ ] The model is robust and generalises well
- [ ] The model is underfitting consistently
- [x] The model’s performance is unstable and may be overfitting or sensitive to data splits
- [ ] The dataset is perfectly balanced across folds

## Why is it important to use the same CV splitter (e.g., KFold) when comparing two models fold-by-fold? {#q-u2vg .single}

- [ ] So that each model trains on the same features
- [x] To ensure both models are evaluated on the exact same data splits for a fair comparison
- [ ] To make sure that the models run at the same speed
- [ ] To guarantee the models will produce the same predictions

## What can we learn by plotting the distribution of linear model coefficients from cross-validation (e.g., via box plots)? {#q-iplo .single}

- [ ] Which features should always be removed from the model
- [ ] Which features have the highest correlation with each other
- [ ] Whether the coefficients are interpretable as probabilities
- [x] How stable each feature's effect is across different training folds

## Types of cross-validation strategies {#q-ahrq .info}

## When is it appropriate to use TimeSeriesSplit as your cross-validation strategy? {#q-jwii .multi}

- [x] When your data points are time-ordered and temporal relationships must be preserved
- [x] When future data should not influence past data in the validation to prevent look-ahead bias
- [ ] When your dataset is randomly sampled
- [ ] When stratifying labels across folds is a priority

## Which of the following is true about GroupKFold? {#q-mpf5 .multi}

- [x] It keeps grouped samples together in the same fold
- [ ] It is only applicable to regression tasks
- [x] It prevents data leakage when samples from the same group must not appear in both train and test sets
- [ ] It randomly shuffles the data within each group

## What might happen if you ignore the structure of your dataset when choosing a CV strategy? {#q-da6s .multi}

- [x] You could introduce data leakage between training and test sets
- [x] You might overestimate your model’s performance
- [ ] Your training set will always be larger than your test set
- [x] You could get high variance between folds

## GridSearchCV with different CV strategies {#q-2hfp .info}

## Which of the following are valid options for the cv parameter in GridSearchCV? {#q-tki7 .multi}

- [x] StratifiedKFold
- [x] KFold
- [x] ShuffleSplit
- [x] TimeSeriesSplit

## In which of the following use cases would StratifiedKFold be preferred over KFold? {#q-lmgr .multi}

- [ ] When working with regression problems
- [x] When working with classification problems involving imbalanced classes
- [ ] When training models with sequential time-series data
- [x] When you want each fold to preserve the proportion of class labels
