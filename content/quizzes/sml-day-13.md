---
id: sml-day-13
title: "SML Day 13: Expressiveness, inductive bias and ensemble methods"
description: Expressive models and inductive biases, ensemble methods, bagging and boosting, AdaBoost and gradient boosting.
courses: [data-science]
topics: [machine-learning, supervised-learning, ensemble-methods]
lang: en
set: supervised-ml
order: 13
visibility: hidden
authors: [mhoffmann-wbs]
---

## A more expressive model... {#q-01w1 .multi}

- [x] Has a harder time extrapolating to unfamiliar data
- [x] Needs more data to generalize well
- [x] Can capture a wider variety of different patterns
- [x] Is more likely to overfit

## Which of the following are true about inductive biases? {#q-kb7d .multi}

- [x] They are restrictions on the kinds of patterns the model can detect
- [x] They carry implicit assumptions like "if a little is good, more should be even better"
- [x] They can (in the right conditions) help models extrapolate to unfamiliar data
- [ ] Strong inductive biases can lead to overfitting

## Ensemble methods {#q-e6pt .info}

## What are ensemble methods? {#q-jbc8 .single}

- [ ] Ensemble methods randomize training processes to reduce overfitting
- [ ] Ensemble methods require multiple decision trees
- [x] Ensemble methods are any methods that combine multiple models together
- [ ] Ensemble methods involve teams of data scientists collaborating

## What is bagging? {#q-ml36 .single}

- [ ] Bagging is when we average the predictions of many randomized trees
- [ ] Bagging is when a series of models progressively correct the previous models’ errors
- [x] Bagging is when multiple models are trained on random subsets of the data and then their predictions are averaged
- [ ] Bagging is when we average the predictions of many models

## What is boosting? {#q-80kg .single}

- [ ] Boosting is when a series of trees are trained to predict the errors of previous trees to gradually correct for their mistakes
- [x] Boosting is when models are trained to correct for the errors of previous models in a sequence
- [ ] Boosting is when models use parallel processing for more efficient training and predicting
- [ ] Boosting is when many models collaborate to make a prediction

## What is the difference between AdaBoost and GradientBoost? {#q-cora .multi}

- [x] AdaBoost can use any kind of model, GradientBoost must use trees
- [x] AdaBoost is trained with the target feature, GradientBoost is trained with the previous model’s residuals as the target
- [x] AdaBoost makes a prediction with a weighted sum, GradientBoost makes a prediction with each model having an equal weight
- [x] With AdaBoost, samples that previous models in the sequence predicted poorly are given more weight when fitting the next model

## Which of the following are differences between bagging and boosting? {#q-ca4g .multi}

- [ ] Boosting ensembles have weak estimators while bagging ensembles do not
- [x] Boosting ensembles have weak estimators with high bias while bagging ensembles have weak estimators with high variance
- [ ] Boosting ensembles have weak estimators with high variance while bagging ensembles have weak estimators with high bias
- [x] Bagging ensembles can train their estimators in parallel but boosting ensembles must train them sequentially
