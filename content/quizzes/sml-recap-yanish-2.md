---
id: sml-recap-yanish-2
title: SML recap part 2 (Yanish)
description: Recap of classification metrics, model selection, regression, feature selection and engineering, expressiveness and inductive bias.
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation, feature-engineering]
lang: en
set: sml-instructor-quizzes
order: 3
visibility: hidden
authors: [mhoffmann-wbs]
---

## When is accuracy not the best measure of model performance? {#q-a75a .multi}

- [x] When some classes show up much more often in the training data but you want your model to still perform well on minority classes
- [x] When the stakes for false positives and false negatives are different
- [x] When evaluating regression models (models that predict numbers rather than classes)
- [ ] When you want the metric to be interpretable to a non-technical audience

## Why is class imbalance a problem? {#q-g9ov .single}

- [x] The model won’t learn how to identify minority classes because success with them won’t increase accuracy as much
- [ ] Models tend to overfit the minority class
- [ ] The accuracy calculation divides by 0, making it unusable
- [ ] Getting high recall requires a more significant drop in accuracy than when the classes are balanced

## What is a metric for Classification? {#q-ihyu .multi}

- [x] Precision
- [ ] R2
- [x] Recall
- [ ] MAPE

## What does precision measure? {#q-gv2p .single}

- [ ] What percentage of truly positive cases were correctly classified
- [x] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## What does recall measure? {#q-bgg6 .single}

- [x] What percentage of truly positive cases were correctly classified
- [ ] What percentage of positive predictions were correctly classified
- [ ] The percentage of overall errors that were false negatives
- [ ] The percentage of overall errors that were false positives

## What is a metric for Regression? {#q-ymks .multi}

- [ ] Accuracy
- [x] RMSE
- [ ] F1
- [x] MSE

## Which of the following models is a linear model? {#q-zvyz .single}

- [x] Logistic Regression
- [ ] Decision Tree
- [ ] K Nearest Neighbors
- [ ] Support Vector Classifiers using the default kernel (RBF)

## How does KNN make its predictions? {#q-wfgb .single}

- [x] By having a predefined number of training data observations closest to the new data vote on how to classify it
- [ ] By having all the training data within a certain predefined radius vote on how to classify it
- [ ] By calculating the distance to all the training data and computing a weighted vote based on distance
- [ ] By grouping the data using centroids, and classifying the data according to the majority in the cluster

## How do the different kernels affect the SVC model? {#q-mn62 .multi}

- [x] They determine the kinds of “transformations of space” that can be used to make the data linearly separable
- [x] They determine whether or not the model can capture non-linear patterns
- [x] They can dramatically change the processing time for training and predicting
- [x] They determine whether the model can measure the importance of each feature (using the .coef_ attribute)

## Which of these are important to consider when choosing a model? {#q-ou6g .multi}

- [x] Whether the model can only predict linear patterns
- [x] The time it takes to train the model
- [x] Whether the model can work well with the limited amount of training data available
- [x] The time it takes to make predictions with the model

## What is the difference between regression and classification? {#q-i1z2 .multi}

- [x] Instead of drawing a threshold between classes, the model tries to fit a “trendline” to the data
- [x] The error metrics are different
- [x] Models predict continuous values instead of discrete values
- [x] You have to use different algorithms (or different versions of algorithms) for regression problems

## Which of the following error metrics is intuitive to a non-technical audience? {#q-0656 .single}

- [x] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [ ] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Which of the following error metrics is the default in sklearn? {#q-dmvo .single}

- [ ] Mean Absolute Percentage Error (MAPE)
- [ ] Mean Squared Error (MSE)
- [x] R-Squared
- [ ] Root Mean Squared Error (RMSE)

## Which of the following qualify as feature engineering? {#q-04m6 .multi}

- [x] Creating a new "month" column and "year" column based on the date the house was sold
- [x] Creating a column called “floor” by taking the first numeral from the “room_number”s
- [x] Creating a column called “neighborhood_population” by joining in data from outside the original dataset using the “neighborhood” column
- [x] Creating a column that multiplies the square footage by the (encoded) overall_quality

## Why do we do feature selection? {#q-e5lr .multi}

- [x] Too many features can lead to overfitting
- [x] Some models can get distracted by unhelpful features
- [x] Better computational efficiency
- [x] To combat the curse of dimensionality

## What can Lasso (L1) do that Ridge (L2) can’t? {#q-5w68 .single}

- [ ] Constrain the coefficients of the model
- [ ] Regularization, reducing overfitting
- [ ] Decrease the complexity of the model
- [x] Feature selection by setting some coefficients to 0

## How does SelectKBest work? {#q-jrhw .single}

- [ ] Fits a model to the data, then asks the model which features were most helpful and keeps the top "K" features
- [x] Ranks features based on their statistical relationships with the target feature and keep the top "K" features
- [ ] Recursively fits a model and drops the feature the model ranks as least helpful until only "K" features remain
- [ ] Drops features that are correlated with other predictor features until only "K" features remain

## How do you know if a model can be used with SelectFromModel or RFE? {#q-sj3n .single}

- [x] The model attributes include either coef_ or feature_importances_
- [ ] The model attributes include feature_importances_
- [ ] The model has the hyperparameter feature_importances_
- [ ] The model attributes include either feature_importances_ or feature_weights_

## If you are training a KNN model, which model makes the most sense to use for feature selection with SelectFromModel? {#q-jt6k .single}

- [x] Decision Tree
- [ ] Lasso
- [ ] SVM(kernel='poly')
- [ ] KNN

## A more expressive model... {#q-um7g .multi}

- [x] Has a harder time extrapolating to unfamiliar data
- [x] Needs more data to generalize well
- [x] Can capture a wider variety of different patterns
- [x] Is more likely to overfit

## Which of the following are true about inductive biases? {#q-z6y3 .multi}

- [x] They are restrictions on the kinds of patterns the model can detect
- [x] They carry implicit assumptions like "if a little is good, more should be even better"
- [x] They can (in the right conditions) help models extrapolate to unfamiliar data
- [ ] Strong inductive biases can lead to overfitting
