---
id: sml-full-recap
title: SML full recap
description: One or two questions on every topic of the course, from the introduction to nested cross-validation.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: en
set: sml-instructor-quizzes
order: 1
visibility: hidden
authors: [mhoffmann-wbs]
---

## Introduction to supervised machine learning {#q-1zb8 .info}

## Which of the following accurately describe the differences between unsupervised and supervised machine learning? {#q-mgq5 .multi}

- [x] SML requires that the data is labeled with the correct predictions
- [x] We can measure how “correct” an SML model is
- [ ] SML and UML can accomplish the same tasks but SML generally has higher performance
- [ ] UML can run without supervision while SML needs a human to provide feedback on each of the models’ predictions

## What is the difference between predictor features and target features? {#q-67vw .single}

- [ ] Predictor features are numerical while target features are categorical
- [ ] Predictor features are categorical while target features are numerical
- [x] Predictor features are what you use to predict target features
- [ ] Target features are what you use to predict predictor features

## What is train-test splitting? {#q-cly4 .single}

- [x] A method to test if a model can generalize by setting aside some data which the model won’t be trained on but will be tested on
- [ ] A type of machine learning algorithm that repeatedly splits the data into groups
- [ ] The step where we separate the predictor features from their labels
- [ ] The distinction between the phase where we train models and the phase where we try implementing them in the real world

## Baseline models, imputation and decision trees {#q-3wib .info}

## What is imputation? {#q-cmyf .single}

- [x] The method of filling in missing values for models that can’t handle them
- [ ] The method of converting non numerical data to numbers
- [ ] The method of rescaling data so that it is all on a comparable scale
- [ ] The method of fitting a model to data so that it can make predictions

## Bias, variance, complexity and regularization {#q-asef .info}

## When the training accuracy is significantly higher than the testing accuracy, this is a sign that… {#q-7w5y .single}

- [x] the model has overfit
- [ ] the model has underfit
- [ ] the model has not been fit to the training data yet
- [ ] there was a mistake in the train-test split

## What does it mean for an algorithm to have high bias? {#q-7u8j .single}

- [ ] The model is making systematic errors, it has overfit
- [x] The model is making systematic errors, it has underfit
- [ ] The model cares more about training performance, causing it to underfit
- [ ] The model cares more about training performance, causing it to overfit

## What does it mean for an algorithm to have high variance? {#q-yi7m .single}

- [ ] The model’s bias is too low, causing it to underfit
- [ ] The model’s bias is too high, causing it to overfit
- [ ] The patterns it would detect in different random samples of the population would be different. It has underfit
- [x] The patterns it would detect in different random samples of the population would be different. It has overfit

## What is noise? {#q-8h8m .single}

- [x] Noise is irregular variations in the data that don’t follow detectable population-wide patterns
- [ ] Noisiness is necessary for the model to be able to make generalizing predictions
- [ ] Noise describes how uncertain a model is in its predictions
- [ ] Noise is a performance metric that evaluates how well the model performs with edge-cases and outliers

## Which of the following are sources of noise? {#q-igu3 .multi}

- [x] Deviations from patterns due to randomness
- [x] Causes that are patterned but can't be detected in the dataset provided
- [x] Instances that are too specific to generalize
- [ ] Data leakage

## What happens when we allow more complexity in our models? {#q-4p3l .multi}

- [x] The training accuracy (almost) always increases
- [ ] The testing accuracy (almost) always decreases
- [x] The model is more likely to overfit
- [x] The model can detect more nuanced patterns in the data

## What is regularization? {#q-9bg6 .single}

- [x] A method for reducing overfitting by constraining the complexity of the model
- [ ] A preprocessing method that reduces the variance of the data
- [ ] A method where the data scientist sets aside a portion of data called “validation data” to reduce overfitting
- [ ] A preprocessing method that increases variance in the data

## Which three of these are the major sources of error? (choose three) {#q-l2hw .multi}

- [x] Bias
- [x] Variance
- [x] Noise
- [ ] Data Leakage

## Data leakage and cross-validation {#q-ercp .info}

## What is cross-validation? {#q-s0qv .single}

- [ ] A method that automatically tunes hyperparameter settings
- [ ] An optimization algorithm that efficiently adjusts model parameters to fit them to the data
- [ ] A method where we set aside some data as “validation data” and test our models on that data for the remainder of the tuning process
- [x] A method where we train models with the same hyperparameters on different subsets of the training data, and test them on the remaining training data

## What does the CV score evaluate? {#q-jhf2 .multi}

- [ ] A particular model
- [x] The algorithm and its hyperparameters
- [x] The preprocessing choices
- [x] The data cleaning

## Encoding {#q-wiiw .info}

## What is encoding? {#q-cyt3 .single}

- [ ] The process of creating a new column for each category in a categorical column
- [ ] The process of categorizing data
- [ ] The process of filling in missing values in a dataset
- [x] The process of converting non-numerical features into numbers

## When do you use one-hot encoding? {#q-751z .multi}

- [x] When the different categories being encoded are all equally dissimilar
- [ ] When you want to preserve the order of the categories
- [x] When there is no order to the categories
- [x] When you want to numerically represent non-numerical data

## If we ordinally encode a column with 5 categories, what does this mean for the computer? {#q-vj8j .single}

- [x] Category 1 is more similar to category 2 than it is to category 5
- [ ] All the categories are equally dissimilar to each other
- [ ] Category 1 is associated with lower values in the target feature than category 5
- [ ] Missing data will be encoded as category 3

## Classification performance metrics {#q-g42z .info}

## When is accuracy not the best measure of model performance? {#q-04ur .multi}

- [x] When some classes show up much more often in the training data but you want your model to still perform well on minority classes
- [x] When the stakes for false positives and false negatives are different
- [x] When evaluating regression models (models that predict numbers rather than classes)
- [ ] When you want the metric to be interpretable to a non-technical audience

## What does precision measure? {#q-db28 .single}

- [ ] What percentage of truly positive cases were correctly classified
- [x] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## What does recall measure? {#q-bifi .single}

- [x] What percentage of truly positive cases were correctly classified
- [ ] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## Why is class imbalance a problem? {#q-c307 .single}

- [x] The model won’t learn how to identify minority classes because success with them won’t increase accuracy as much
- [ ] Models tend to overfit the minority class
- [ ] The accuracy calculation divides by 0, making it unusable
- [ ] Getting high recall requires a more significant drop in accuracy than when the classes are balanced

## Model selection {#q-qkmv .info}

## Which of the models we’ve studied is a linear model? {#q-njlk .single}

- [x] Logistic Regression
- [ ] Decision Tree
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifiers using the default kernel (RBF)

## Intro to regression {#q-gnm5 .info}

## What is the difference between regression and classification? {#q-npzc .multi}

- [x] Instead of drawing a threshold between classes, the model tries to fit a “trendline” to the data
- [x] The error metrics are different
- [x] Models predict continuous values instead of discrete values
- [x] You have to use different algorithms (or different versions of algorithms) for regression problems

## Which of the following error metrics is the default in sklearn? {#q-7v9v .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## What can Lasso (L1) do that Ridge (L2) can’t? {#q-46z7 .single}

- [ ] Constrain the coefficients of the model
- [ ] Regularization, reducing overfitting
- [ ] Decrease the complexity of the model
- [x] Feature selection by setting some coefficients to 0

## Which of the following error metrics is intuitive to a non-technical audience? {#q-tsue .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Feature selection and engineering {#q-sigr .info}

## How does SelectKBest work? {#q-arz0 .single}

- [ ] Fits a model to the data, then asks the model which features were most helpful and keeps the top "K" features
- [x] Ranks features based on their statistical relationships with the target feature and keep the top "K" features
- [ ] Recursively fits a model and drops the feature the model ranks as least helpful until only "K" features remain
- [ ] Drops features that are correlated with other predictor features until only "K" features remain

## Why do we do feature selection? {#q-064t .multi}

- [x] Too many features can lead to overfitting
- [x] Some models can get distracted by unhelpful features
- [x] Better computational efficiency
- [x] To combat the curse of dimensionality

## Advanced cross-validation {#q-awms .info}

## Which cross validation method can save training time with large datasets? {#q-6n16 .single}

- [x] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Which cross validation method helps measure whether models can extrapolate to groups they haven't seen before? {#q-rukm .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [x] GroupKFold
- [ ] TimeSeriesSplit

## Which cross validation method is important when there are infrequent classes in the target feature? {#q-lvrs .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Nested cross-validation {#q-awm0 .info}

## What does nested cross-validation allow us to determine? {#q-veht .multi}

- [x] Whether the optimal hyperparameters are stable across different subsets of the data
- [ ] Whether the model overfits the training data
- [x] Whether the tuning process overfits the training/validation data
- [ ] Whether a train-test split is necessary
