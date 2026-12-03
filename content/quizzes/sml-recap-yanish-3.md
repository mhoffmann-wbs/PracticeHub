---
id: sml-recap-yanish-3
title: SML recap part 3 (Yanish)
description: Recap of ensemble methods, cross-validation strategies, nested cross-validation, ROC and AUC.
courses: [data-science]
topics: [machine-learning, supervised-learning, ensemble-methods, cross-validation, model-evaluation]
lang: en
set: sml-instructor-quizzes
order: 4
visibility: hidden
authors: [mhoffmann-wbs]
---

## What are ensemble methods? {#q-hazv .single}

- [ ] Ensemble methods randomize training processes to reduce overfitting
- [ ] Ensemble methods require multiple decision trees
- [x] Ensemble methods are any methods that combine multiple models together
- [ ] Ensemble methods involve teams of data scientists collaborating

## What is bagging? {#q-q6lr .single}

- [ ] Bagging is when we average the predictions of many randomized trees
- [ ] Bagging is when a series of models progressively correct the previous models’ errors
- [x] Bagging is when multiple models are trained on random subsets of the data and then their predictions are averaged
- [ ] Bagging is when we average the predictions of many models

## What is boosting? {#q-vjdm .single}

- [ ] Boosting is when a series of trees are trained to predict the errors of previous trees to gradually correct for their mistakes
- [x] Boosting is when models are trained to correct for the errors of previous models in a sequence
- [ ] Boosting is when models use parallel processing for more efficient training and predicting
- [ ] Boosting is when many models collaborate to make a prediction

## What is the difference between AdaBoost and GradientBoost? {#q-2sbp .multi}

- [x] AdaBoost can use any kind of model, GradientBoost must use trees
- [x] AdaBoost is trained with the target feature, GradientBoost is trained with the previous model’s residuals as the target
- [x] AdaBoost makes a prediction with a weighted sum, GradientBoost makes a prediction with each model having an equal weight
- [x] With AdaBoost, samples that previous models in the sequence predicted poorly are given more weight when fitting the next model

## Which of the following are differences between bagging and boosting? {#q-bvwk .multi}

- [ ] Boosting ensembles have weak estimators while bagging ensembles do not
- [x] Boosting ensembles have weak estimators with high bias while bagging ensembles have weak estimators with high variance
- [ ] Boosting ensembles have weak estimators with high variance while bagging ensembles have weak estimators with high bias
- [x] Bagging ensembles can train their estimators in parallel but boosting ensembles must train them sequentially

## What is one major difference between cross_val_score() and cross_validate() in scikit-learn? {#q-yqcz .single}

- [ ] cross_val_score() allows you to retrieve trained estimators, cross_validate() does not
- [ ] cross_val_score() supports multiple scoring metrics, cross_validate() supports only one
- [x] cross_val_score() returns only test scores, cross_validate() can return additional info like train scores and fit times
- [ ] cross_val_score() performs random data splits, cross_validate() uses stratified splits by default

## What does a high variance in cross-validation scores across folds typically indicate? {#q-uehr .single}

- [ ] The model is robust and generalises well
- [ ] The model is underfitting consistently
- [x] The model’s performance is unstable and may be overfitting or sensitive to data splits
- [ ] The dataset is perfectly balanced across folds

## Why is it important to use the same CV splitter (e.g., KFold) when comparing two models fold-by-fold? {#q-e5ej .single}

- [ ] So that each model trains on the same features
- [x] To ensure both models are evaluated on the exact same data splits for a fair comparison
- [ ] To make sure that the models run at the same speed
- [ ] To guarantee the models will produce the same predictions

## What can we learn by plotting the distribution of linear model coefficients from cross-validation (e.g., via box plots)? {#q-t95k .single}

- [ ] Which features should always be removed from the model
- [ ] Which features have the highest correlation with each other
- [ ] Whether the coefficients are interpretable as probabilities
- [x] How stable each feature's effect is across different training folds

## Which of the following machine learning applications would require group-aware cross-validation? {#q-grp1 .multi}

- [x] Predicting house prices in new neighborhoods that weren't in the training set
- [ ] Predicting customer churn using demographic and transaction history data
- [ ] Recommending products to users based on their purchase history
- [x] Predicting hospital readmissions based on patient health records from only a subset of hospitals

## Which cross validation method is important when there are infrequent classes in the target feature? {#q-7fs9 .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Which cross validation method can save training time with large datasets? {#q-mufu .single}

- [x] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Which cross validation method helps measure whether models can extrapolate to groups they haven't seen before? {#q-bz06 .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [x] GroupKFold
- [ ] TimeSeriesSplit

## Which of the following is true about GroupKFold? {#q-2mry .multi}

- [x] It keeps grouped samples together in the same fold
- [ ] It is only applicable to regression tasks
- [x] It prevents data leakage when samples from the same group must not appear in both train and test sets
- [ ] It randomly shuffles the data within each group

## Which cross validation method scores models only on their ability to forecast events that come after the ones they were fit to? {#q-qvhf .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [x] TimeSeriesSplit

## When is it appropriate to use TimeSeriesSplit as your cross-validation strategy? {#q-lne4 .multi}

- [x] When your data points are time-ordered and temporal relationships must be preserved
- [x] When future data should not influence past data in the validation to prevent look-ahead bias
- [ ] When your dataset is randomly sampled
- [ ] When stratifying labels across folds is a priority

## What might happen if you ignore the structure of your dataset when choosing a CV strategy? {#q-ce4m .multi}

- [x] You could introduce data leakage between training and test sets
- [x] You might overestimate your model’s performance
- [ ] Your training set will always be larger than your test set
- [x] You could get high variance between folds

## In which of the following use cases would StratifiedKFold be preferred over KFold? {#q-sgv3 .multi}

- [ ] When working with regression problems
- [x] When working with classification problems involving imbalanced classes
- [ ] When training models with sequential time-series data
- [x] When you want each fold to preserve the proportion of class labels

## Which of the following are valid options for the cv parameter in GridSearchCV? {#q-17dy .multi}

- [x] StratifiedKFold
- [x] KFold
- [x] ShuffleSplit
- [x] TimeSeriesSplit

## What does nested cross-validation allow us to determine? {#q-e1e7 .multi}

- [x] Whether the optimal hyperparameters are stable across different subsets of the data
- [ ] Whether the model overfits the training data
- [x] Whether the tuning process overfits the training/validation data
- [ ] Whether a train-test split is necessary

## What does the ROC curve visualise? {#q-0zb9 .multi}

- [ ] The relationship between Precision and Recall
- [x] How the True Positive Rate changes with the False Positive Rate
- [x] The effect of changing classification thresholds
- [ ] The model's accuracy over time

## What does the AUC (Area Under the Curve) score represent? {#q-v6qv .single}

- [ ] The accuracy of the model at a threshold of 0.5
- [ ] The average precision
- [x] The overall ability of the model to distinguish between positive and negative classes
- [ ] The proportion of False Positives

## What is the default classification threshold in most models? {#q-7mcr .single}

- [ ] 0.3
- [x] 0.5
- [ ] 1
- [ ] It depends on the ROC curve

## Youden's J statistic is used to: {#q-7rmw .single}

- [ ] Maximize model accuracy
- [x] Find the threshold that maximizes TPR – FPR
- [ ] Minimize false positives
- [ ] Select the default threshold of 0.5

## Lowering the classification threshold typically has what effect? {#q-hinh .multi}

- [x] Increases Recall
- [ ] Decreases Recall
- [ ] Increases Precision
- [x] Increases False Positives

## In a spam filter, which threshold strategy makes sense if False Positives are very costly (e.g. important emails marked as spam)? {#q-rgv0 .single}

- [ ] Use a low threshold to maximize Recall
- [x] Use a high threshold to increase Precision
- [ ] Always use 0.5
- [ ] Use the point closest to (0,1) on the ROC curve

## Which of the following are found in a confusion matrix? {#q-4kke .multi}

- [x] True Positives
- [ ] Accuracy Score
- [x] False Negatives
- [ ] AUC

## What does it mean when a classifier has a high AUC but poor performance at a chosen threshold? {#q-bwje .single}

- [ ] The model is underfitting
- [ ] The model is too complex
- [x] The chosen threshold may not suit the application’s needs
- [ ] The ROC curve is incorrect
