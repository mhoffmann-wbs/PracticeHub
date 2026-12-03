---
id: sml-day-19
title: "SML Day 19: Recap"
description: Questions from every topic of the course, from the introduction to advanced cross-validation.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: en
set: supervised-ml
order: 20
visibility: hidden
authors: [mhoffmann-wbs]
---

## Introduction to supervised machine learning {#q-vgab .info}

## Which of the following accurately describe the differences between unsupervised and supervised machine learning? {#q-taxt .multi}

- [x] SML requires that the data is labeled with the correct predictions
- [x] We can measure how “correct” an SML model is
- [ ] SML and UML can accomplish the same tasks but SML generally has higher performance
- [ ] UML can run without supervision while SML needs a human to provide feedback on each of the models’ predictions

## What is the difference between predictor features and target features? {#q-mrtk .single}

- [ ] Predictor features are numerical while target features are categorical
- [ ] Predictor features are categorical while target features are numerical
- [x] Predictor features are what you use to predict target features
- [ ] Target features are what you use to predict predictor features

## What is train-test splitting? {#q-d8cr .single}

- [x] A method to test if a model can generalize by setting aside some data which the model won’t be trained on but will be tested on
- [ ] A type of machine learning algorithm that repeatedly splits the data into groups
- [ ] The step where we separate the predictor features from their labels
- [ ] The distinction between the phase where we train models and the phase where we try implementing them in the real world

## Baseline models, imputation and decision trees {#q-fyli .info}

## What is imputation? {#q-8nz4 .single}

- [x] The method of filling in missing values for models that can’t handle them
- [ ] The method of converting non numerical data to numbers
- [ ] The method of rescaling data so that it is all on a comparable scale
- [ ] The method of fitting a model to data so that it can make predictions

## What happens when we run .fit( ) and what are the required parameters? {#q-8fzd .single}

- [ ] The model makes a prediction (pattern exploitation) using X data
- [ ] The algorithm trains a model with the data (pattern detection) using X data
- [ ] The model makes a prediction (pattern exploitation) using X and y data
- [x] The algorithm trains a model with the data (pattern detection) using X and y data

## What happens when we run .predict( ) and what are the required parameters? {#q-hym1 .single}

- [x] The model makes a prediction (pattern exploitation) using X data
- [ ] The algorithm trains a model with the data (pattern detection) using X data
- [ ] The model makes a prediction (pattern exploitation) using X and y data
- [ ] The algorithm trains a model with the data (pattern detection) using X and y data

## Bias, variance, complexity and regularization {#q-gios .info}

## When the training accuracy is significantly higher than the testing accuracy, this is a sign that… {#q-gsnd .single}

- [x] the model has overfit
- [ ] the model has underfit
- [ ] the model has not been fit to the training data yet
- [ ] there was a mistake in the train-test split

## What does it mean for an algorithm to have high bias? {#q-9xus .single}

- [ ] The model is making systematic errors, it has overfit
- [x] The model is making systematic errors, it has underfit
- [ ] The model cares more about training performance, causing it to underfit
- [ ] The model cares more about training performance, causing it to overfit

## What does it mean for an algorithm to have high variance? {#q-hb5f .single}

- [ ] The model’s bias is too low, causing it to underfit
- [ ] The model’s bias is too high, causing it to overfit
- [ ] The patterns it would detect in different random samples of the population would be different. It has underfit
- [x] The patterns it would detect in different random samples of the population would be different. It has overfit

## What is noise? {#q-0zbz .single}

- [x] Noise is irregular variations in the data that don’t follow detectable population-wide patterns
- [ ] Noisiness is necessary for the model to be able to make generalizing predictions
- [ ] Noise describes how uncertain a model is in its predictions
- [ ] Noise is a performance metric that evaluates how well the model performs with edge-cases and outliers

## What happens when we allow more complexity in our models? {#q-6qv6 .multi}

- [x] The training accuracy (almost) always increases
- [ ] The testing accuracy (almost) always decreases
- [x] The model is more likely to overfit
- [x] The model can detect more nuanced patterns in the data

## What is regularization? {#q-pc6z .single}

- [x] A method for reducing overfitting by constraining the complexity of the model
- [ ] A preprocessing method that reduces the variance of the data
- [ ] A method where the data scientist sets aside a portion of data called “validation data” to reduce overfitting
- [ ] A preprocessing method that increases variance in the data

## Data leakage and cross-validation {#q-yuhg .info}

## What is cross-validation? {#q-3lgg .single}

- [ ] A method that automatically tunes hyperparameter settings
- [ ] An optimization algorithm that efficiently adjusts model parameters to fit them to the data
- [ ] A method where we set aside some data as “validation data” and test our models on that data for the remainder of the tuning process
- [x] A method where we train models with the same hyperparameters on different subsets of the training data, and test them on the remaining training data

## Encoding {#q-ic0g .info}

## What is encoding? {#q-7q3t .single}

- [ ] The process of creating a new column for each category in a categorical column
- [ ] The process of categorizing data
- [ ] The process of filling in missing values in a dataset
- [x] The process of converting non-numerical features into numbers

## When do you use one-hot encoding? {#q-tin1 .multi}

- [x] When the different categories being encoded are all equally dissimilar
- [ ] When you want to preserve the order of the categories
- [x] When there is no order to the categories
- [x] When you want to numerically represent non-numerical data

## Classification performance metrics {#q-4ta2 .info}

## When is accuracy not the best measure of model performance? {#q-l37w .multi}

- [x] When some classes show up much more often in the training data but you want your model to still perform well on minority classes
- [x] When the stakes for false positives and false negatives are different
- [x] When evaluating regression models (models that predict numbers rather than classes)
- [ ] When you want the metric to be interpretable to a non-technical audience

## What does precision measure? {#q-cvey .single}

- [ ] What percentage of truly positive cases were correctly classified
- [x] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## What does recall measure? {#q-0y4q .single}

- [x] What percentage of truly positive cases were correctly classified
- [ ] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## Why is class imbalance a problem? {#q-ahxg .single}

- [x] The model won’t learn how to identify minority classes because success with them won’t increase accuracy as much
- [ ] Models tend to overfit the minority class
- [ ] The accuracy calculation divides by 0, making it unusable
- [ ] Getting high recall requires a more significant drop in accuracy than when the classes are balanced

## Model selection {#q-zcdm .info}

## Which of the models we’ve studied is a linear model? {#q-1viw .single}

- [x] Logistic Regression
- [ ] Decision Tree
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifiers using the default kernel (RBF)

## Which of these are important to consider when choosing a model? {#q-yl2v .multi}

- [x] Whether the model can only predict linear patterns
- [x] The time it takes to train the model
- [x] Whether the model can work well with the limited amount of training data available
- [x] The time it takes to make predictions with the model

## Intro to regression {#q-o3e2 .info}

## What is the difference between regression and classification? {#q-ol10 .multi}

- [x] Instead of drawing a threshold between classes, the model tries to fit a “trendline” to the data
- [x] The error metrics are different
- [x] Models predict continuous values instead of discrete values
- [x] You have to use different algorithms (or different versions of algorithms) for regression problems

## Which of the following error metrics is intuitive to a non-technical audience? {#q-ggi7 .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Which of the following error metrics is the default in sklearn? {#q-cq9v .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Feature selection and engineering {#q-3zys .info}

## Why do we do feature selection? {#q-cfa0 .multi}

- [x] Too many features can lead to overfitting
- [x] Some models can get distracted by unhelpful features
- [x] Better computational efficiency
- [x] To combat the curse of dimensionality

## Which of the following qualify as feature engineering? {#q-p3qn .multi}

- [x] Creating a new "month" column and "year" column based on the date the house was sold
- [x] Creating a column called “floor” by taking the first numeral from the “room_number”s
- [x] Creating a column called “neighborhood_population” by joining in data from outside the original dataset using the “neighborhood” column
- [x] Creating a column that multiplies the square footage by the (encoded) overall_quality

## Advanced cross-validation {#q-la4z .info}

## Which cross validation method is important when there are infrequent classes in the target feature? {#q-3uus .single}

- [ ] ShuffleSplit
- [x] StratifiedKFold
- [ ] GroupKFold
- [ ] TimeSeriesSplit

## Which cross validation method scores models only on their ability to forecast events that come after the ones they were fit to? {#q-u2zu .single}

- [ ] ShuffleSplit
- [ ] StratifiedKFold
- [ ] GroupKFold
- [x] TimeSeriesSplit
