---
id: sml-day-17
title: "SML Day 17: Classification performance metrics"
description: When accuracy misleads, precision and recall, class imbalance, metrics for regression and classification.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
lang: en
set: supervised-ml
order: 18
visibility: hidden
authors: [mhoffmann-wbs]
---

## When is accuracy not the best measure of model performance? {#q-aolr .multi}

- [x] When some classes show up much more often in the training data but you want your model to still perform well on minority classes
- [x] When the stakes for false positives and false negatives are different
- [x] When evaluating regression models (models that predict numbers rather than classes)
- [ ] When you want the metric to be interpretable to a non-technical audience

## What does precision measure? {#q-2c9r .single}

- [ ] What percentage of truly positive cases were correctly classified
- [x] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## What does recall measure? {#q-fp4k .single}

- [x] What percentage of truly positive cases were correctly classified
- [ ] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## Why is class imbalance a problem? {#q-45ra .single}

- [x] The model won’t learn how to identify minority classes because success with them won’t increase accuracy as much
- [ ] Models tend to overfit the minority class
- [ ] The accuracy calculation divides by 0, making it unusable
- [ ] Getting high recall requires a more significant drop in accuracy than when the classes are balanced

## What is a metric for Regression? {#q-g580 .multi}

- [ ] Accuracy
- [x] RMSE
- [ ] F1
- [x] MSE

## What is a metric for Classification? {#q-gavd .multi}

- [x] Precision
- [ ] R2
- [x] Recall
- [ ] MAPE
