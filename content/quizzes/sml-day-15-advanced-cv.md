---
id: sml-day-15-advanced-cv
title: "SML Day 15: Advanced cross-validation"
description: "Which cross-validation method to use: ShuffleSplit, StratifiedKFold, GroupKFold and TimeSeriesSplit."
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
lang: en
set: supervised-ml
order: 16
visibility: hidden
authors: [mhoffmann-wbs]
---

## Which of the following machine learning applications would require group-aware cross-validation? {#q-grp1 .multi}

- [x] Predicting house prices in new neighborhoods that weren't in the training set
- [ ] Predicting customer churn using demographic and transaction history data
- [ ] Recommending products to users based on their purchase history
- [x] Predicting hospital readmissions based on patient health records from only a subset of hospitals

## Which cross validation method is important when there are infrequent classes in the target feature? {#q-aff1 .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Which cross validation method can save training time with large datasets? {#q-pb2l .single}

- [x] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Which cross validation method scores models only on their ability to forecast events that come after the ones they were fit to? {#q-v29r .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [x] TimeSeriesSplit

## Which cross validation method helps measure whether models can extrapolate to groups they haven't seen before? {#q-lyvb .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [x] GroupKFold
- [ ] TimeSeriesSplit
