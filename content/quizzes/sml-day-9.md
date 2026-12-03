---
id: sml-day-9
title: "SML Day 9: Intro to regression"
description: Regression compared with classification, regression error metrics and what Lasso can do that Ridge can't.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
lang: en
set: supervised-ml
order: 9
visibility: hidden
authors: [mhoffmann-wbs]
---

## What is the difference between regression and classification? {#q-mnbk .multi}

- [x] Instead of drawing a threshold between classes, the model tries to fit a “trendline” to the data
- [x] The error metrics are different
- [x] Models predict continuous values instead of discrete values
- [x] You have to use different algorithms (or different versions of algorithms) for regression problems

## Which of the following error metrics is intuitive to a non-technical audience? {#q-nqqp .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Which of the following error metrics is the default in sklearn? {#q-85s4 .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## What can Lasso (L1) do that Ridge (L2) can’t? {#q-y87i .single}

- [ ] Constrain the coefficients of the model
- [ ] Regularization, reducing overfitting
- [ ] Decrease the complexity of the model
- [x] Feature selection by setting some coefficients to 0
