---
id: sml-day-18
title: "SML Day 18: ROC and AUC"
description: ROC curves, AUC, classification thresholds, Youden's J and the confusion matrix.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
lang: en
set: supervised-ml
order: 19
visibility: hidden
authors: [mhoffmann-wbs]
---

## What does the ROC curve visualise? {#q-c4j5 .multi}

- [ ] The relationship between Precision and Recall
- [x] How the True Positive Rate changes with the False Positive Rate
- [x] The effect of changing classification thresholds
- [ ] The model's accuracy over time

## What does the AUC (Area Under the Curve) score represent? {#q-d8xh .single}

- [ ] The accuracy of the model at a threshold of 0.5
- [ ] The average precision
- [x] The overall ability of the model to distinguish between positive and negative classes
- [ ] The proportion of False Positives

## What is the default classification threshold in most models? {#q-2upy .single}

- [ ] 0.3
- [x] 0.5
- [ ] 1
- [ ] It depends on the ROC curve

## Youden's J statistic is used to: {#q-vmhr .single}

- [ ] Maximize model accuracy
- [x] Find the threshold that maximizes TPR – FPR
- [ ] Minimize false positives
- [ ] Select the default threshold of 0.5

## Lowering the classification threshold typically has what effect? {#q-1g8q .multi}

- [x] Increases Recall
- [ ] Decreases Recall
- [ ] Increases Precision
- [x] Increases False Positives

## In a spam filter, which threshold strategy makes sense if False Positives are very costly (e.g. important emails marked as spam)? {#q-3whq .single}

- [ ] Use a low threshold to maximize Recall
- [x] Use a high threshold to increase Precision
- [ ] Always use 0.5
- [ ] Use the point closest to (0,1) on the ROC curve

## Which of the following are found in a confusion matrix? {#q-nno9 .multi}

- [x] True Positives
- [ ] Accuracy Score
- [x] False Negatives
- [ ] AUC

## What does it mean when a classifier has a high AUC but poor performance at a chosen threshold? {#q-7uto .single}

- [ ] The model is underfitting
- [ ] The model is too complex
- [x] The chosen threshold may not suit the application’s needs
- [ ] The ROC curve is incorrect
