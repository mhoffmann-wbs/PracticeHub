---
id: sml-day-10
title: "SML Day 10: Feature selection and engineering"
description: Why to select features, feature engineering, SelectKBest, SelectFromModel and RFE.
courses: [data-science]
topics: [machine-learning, supervised-learning, feature-engineering]
lang: en
set: supervised-ml
order: 10
visibility: hidden
authors: [mhoffmann-wbs]
---

## Why do we do feature selection? {#q-c4ko .multi}

- [x] Too many features can lead to overfitting
- [x] Some models can get distracted by unhelpful features
- [x] Better computational efficiency
- [x] To combat the curse of dimensionality

## Which of the following qualify as feature engineering? {#q-flnu .multi}

- [x] Creating a new "month" column and "year" column based on the date the house was sold
- [x] Creating a column called “floor” by taking the first numeral from the “room_number”s
- [x] Creating a column called “neighborhood_population” by joining in data from outside the original dataset using the “neighborhood” column
- [x] Creating a column that multiplies the square footage by the (encoded) overall_quality

## How does SelectKBest work? {#q-svx7 .single}

- [ ] Fits a model to the data, then asks the model which features were most helpful and keeps the top "K" features
- [x] Ranks features based on their statistical relationships with the target feature and keep the top "K" features
- [ ] Recursively fits a model and drops the feature the model ranks as least helpful until only "K" features remain
- [ ] Drops features that are correlated with other predictor features until only "K" features remain

## How do you know if a model can be used with SelectFromModel or RFE? {#q-i9v8 .single}

- [x] The model attributes include either coef_ or feature_importances_
- [ ] The model attributes include feature_importances_
- [ ] The model has the hyperparameter feature_importances_
- [ ] The model attributes include either feature_importances_ or feature_weights_

## If you are training a KNN model, which model makes the most sense to use for feature selection with SelectFromModel? {#q-uhlv .single}

- [x] Decision Tree
- [ ] Lasso
- [ ] SVM(kernel='poly')
- [ ] KNN
