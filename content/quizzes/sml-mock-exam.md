---
id: sml-mock-exam
title: SML mock exam
description: "A mock exam on the whole course: a no-code part and a coding part with the penguins dataset."
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation, model-evaluation]
lang: en
set: supervised-ml
order: 21
visibility: hidden
authors: [mhoffmann-wbs]
---

## No-code section {#q-a5x3 .info}

## What kind of problem is it? (choose 2) {#q-e81u .multi}

- [x] A supervised problem
- [ ] An unsupervised problem
- [ ] A classification problem
- [x] A regression problem

## What aspect of unsupervised learning makes it more challenging than supervised learning? {#q-56jq .single}

- [ ] Weight initialization
- [x] Model evaluation
- [ ] Data preprocessing
- [ ] Computational cost

## How is a tabular dataset organized? (choose 2) {#q-m0bi .multi}

- [ ] A column represents a sample and a row represents a feature
- [x] A column represents a feature and a row represents a sample
- [ ] The target variable is represented by a row
- [x] The target variable is represented by a column

## Which of the following are numerical features? (choose 2) {#q-jo0c .multi}

- [x] The profits of the last quarter
- [x] The total number of employees
- [ ] The post code of the head quarters
- [ ] The sector of activity ("construction", "retail", "energy", "insurance"...)
- [ ] The phone number of the head quarters

## If the training accuracy is significantly higher than the testing accuracy, this is a sign that the model... {#q-bm47 .single}

- [x] has overfit the training data
- [ ] has overfit the testing data
- [ ] has underfit the training data
- [ ] has underfit the testing data

## Why is it relevant to add a preprocessing step to scale the data using a StandardScaler when working with a KNeighborsClassifier? {#q-v2da .single}

- [ ] It is faster to compute the list of neighbors on scaled data
- [x] K-Nearest Neighbors is based on computing some distances. Features need to be normalized to contribute approximately equally to the distance computation
- [ ] This is irrelevant. One could use K-Nearest Neighbors without normalizing the dataset and get a very similar cross-validation score

## Which of the following is true about the R-squared score? (choose 2) {#q-dqox .multi}

- [ ] If the r-squared score is negative it means the predictions are inversely correlated with the labels
- [x] A model that predicts the average label for all instances will get an r-squared of 0
- [ ] R-squared scores can range from -1.0 to 1.0
- [x] R-squared is the default regression metric in sklearn

## Which score measures the accuracy of a binary classification model's positive predictions? {#q-4y3q .single}

- [ ] F1
- [ ] Recall
- [ ] Balanced Accuracy
- [x] Precision

## Which of the following are linear models? (choose 2) {#q-5gbq .multi}

- [x] RidgeCV()
- [x] LogisticRegression()
- [ ] SVC()
- [ ] DecisionTreeClassifier()

## Which of the following are true about AUC? (choose 2) {#q-4hf1 .multi}

- [x] It is the area under the ROC curve
- [ ] It takes values between -1 and 1
- [ ] It is the harmonic mean of precision and recall
- [x] It can only be calculated for classifiers

## Which of the following can be used for cross-validation with sklearn? (choose 2) {#q-vgqa .multi}

- [x] KFold
- [ ] StratifiedSplit
- [x] ShuffleSplit
- [ ] RandomSplit

## Which of the following can be used for feature selection? (choose 2) {#q-8bbj .multi}

- [x] RFE
- [ ] SplineTransformer
- [x] VarianceThreshold
- [ ] PowerTransformer

## Which of the following can perform hyperparameter tuning? (choose 2) {#q-h1o1 .multi}

- [x] LassoCV
- [x] GridSearchCV
- [ ] SVC
- [ ] cross_validate

## Coding section {#q-dzkk .info}

Answer the questions in this section by working in a notebook with the penguins dataset, predicting the species of the penguins.

## How many features of each data type are available to help predict the species of the different penguins? {#q-crnb .single}

- [x] 4 numerical, 2 categorical
- [ ] 4 numerical, 3 categorical
- [ ] 3 numerical, 2 categorical
- [ ] 3 numerical, 3 categorical

## Select the correct answers from the following proposals: {#q-ode7 .single}

- [ ] The problem to be solved is a regression problem
- [ ] The problem to be solved is a binary classification problem
- [x] The problem to be solved is a multiclass classification problem
- [ ] The problem to be solved is a clustering problem

## What is the average of the accuracy scores obtained by performing a 10-fold cross-validation? {#q-5ck6 .single}

- [ ] 33%
- [x] 44%
- [ ] 64%
- [ ] 81%

## What is the mean test accuracy of the model, using numerical features only, as averaged over the different cross-validation folds? {#q-e2pj .single}

- [ ] 44%
- [ ] 81%
- [ ] 98%
- [x] 99%

## Based on the results from the cross validation performed for last question, which of the following statements is most accurate? {#q-qgyt .single}

- [ ] The model is clearly underfitting
- [x] The model seems to be a good fit
- [ ] The model is clearly overfitting

## What is the value of K, the number of neighbors considered when predicting with the k-nearest neighbors? {#q-5338 .single}

- [ ] 1
- [ ] 3
- [x] 5
- [ ] 8
- [ ] 10

## Which of the following are true? (choose 2) {#q-o9uj .multi}

- [x] Values for n_neighbors between 1-5 result in overfitting
- [ ] Values for n_neighbors between 7-50 result in overfitting
- [ ] Values for n_neighbors between 1-5 result in underfitting
- [x] Values for n_neighbors between 20-50 result in underfitting

## Which scaler results in the highest average generalization performance? {#q-tfl2 .single}

- [ ] StandardScaler
- [x] MinMaxScaler
- [ ] RobustScaler
- [ ] Tie between MinMaxScaler and RobustScaler

## Is the result from the previous question (approximately) statistically significant with a confidence level of 95%? {#q-tm7e .single}

- [ ] Yes
- [x] No

## Which of the following hyperparameters combinations got the best generalization performance? {#q-jug9 .single}

- [x] MinMaxScaler(), n_neighbors=5
- [ ] StandardScaler(), n_neighbors=5
- [ ] StandardScaler(), n_neighbors=1
- [ ] MinMaxScaler(), n_neighbors=10

## Which of the following statements about the tuned hyperparameters are true? (choose 2) {#q-vb9d .multi}

- [x] The tuned number of nearest neighbors is stable across folds (the optimal value is the same for at least 8/10 folds)
- [ ] The tuned number of nearest neighbors changes often across folds
- [ ] The optimal scaler is stable across folds (the optimal scaler is the same for at least 8/10 folds)
- [x] The optimal scaler changes often across folds

## Is the result from the previous question (approximately) statistically significant with a confidence level of 95%? {#q-hdgu .single}

- [ ] Yes
- [x] No
