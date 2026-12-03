---
id: sml-recap-yanish-1
title: SML recap part 1 (Yanish)
description: "Recap of the first weeks: supervised learning, baselines, bias and variance, data leakage, cross-validation and encoding."
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: en
set: sml-instructor-quizzes
order: 2
visibility: hidden
authors: [mhoffmann-wbs]
---

## How is supervised machine learning different from classical programming? {#q-v8z1 .single}

- [x] In classical programming, we code the rules for making predictions ourselves, with SML we give the machine examples and it comes up with the rules
- [ ] In classical programming we write code, with machine learning we don’t need to program anymore
- [ ] We use classical programming when we want to classify things into categories, we use machine learning when we want to predict specific numbers
- [ ] We use classical programming when a problem is too complex for machine learning

## Which of the following accurately describe the differences between unsupervised and supervised machine learning? {#q-47sy .multi}

- [x] SML requires that the data is labeled with the correct predictions
- [x] We can measure how “correct” an SML model is
- [ ] SML and UML can accomplish the same tasks but SML generally has higher performance
- [ ] UML can run without supervision while SML needs a human to provide feedback on each of the models’ predictions

## How do supervised machine learning algorithms learn? {#q-r4tv .single}

- [x] The algorithm detects patterns that connect the predictor features with the labels
- [ ] The algorithm uses a pre-programmed understanding of the world to interpret the data
- [ ] The algorithm is a black box, we don’t know how it learns
- [ ] The algorithm intuits the connection between the features and the labels

## What is the difference between predictor features and target features? {#q-rfmt .single}

- [ ] Predictor features are numerical while target features are categorical
- [ ] Predictor features are categorical while target features are numerical
- [x] Predictor features are what you use to predict target features
- [ ] Target features are what you use to predict predictor features

## What is train-test splitting? {#q-c662 .single}

- [x] A method to test if a model can generalize by setting aside some data which the model won’t be trained on but will be tested on
- [ ] A type of machine learning algorithm that repeatedly splits the data into groups
- [ ] The step where we separate the predictor features from their labels
- [ ] The distinction between the phase where we train models and the phase where we try implementing them in the real world

## What are examples of baseline models? {#q-jrdm .multi}

- [x] Dummy models that just predict the most common class in the training data every time
- [x] Heuristic models handcrafted based on domain knowledge and/or basic data exploration
- [x] Very simple ML models like a small decision tree
- [ ] Principal component analysis for dimensionality reduction

## What is the purpose of a heuristic model? {#q-b60o .multi}

- [x] To determine whether machine learning is actually necessary
- [x] To provide a baseline to compare model performance against
- [x] To get a sense of the problem the algorithm will have to solve
- [ ] To test your skill as an analyst

## What is imputation? {#q-yx5e .single}

- [x] The method of filling in missing values for models that can’t handle them
- [ ] The method of converting non numerical data to numbers
- [ ] The method of rescaling data so that it is all on a comparable scale
- [ ] The method of fitting a model to data so that it can make predictions

## What happens when we run .fit( ) and what are the required parameters? {#q-jf4w .single}

- [ ] The model makes a prediction (pattern exploitation) using X data
- [ ] The algorithm trains a model with the data (pattern detection) using X data
- [ ] The model makes a prediction (pattern exploitation) using X and y data
- [x] The algorithm trains a model with the data (pattern detection) using X and y data

## What happens when we run .predict( ) and what are the required parameters? {#q-he7k .single}

- [x] The model makes a prediction (pattern exploitation) using X data
- [ ] The algorithm trains a model with the data (pattern detection) using X data
- [ ] The model makes a prediction (pattern exploitation) using X and y data
- [ ] The algorithm trains a model with the data (pattern detection) using X and y data

## What happens when a decision tree is used to predict data? {#q-zrcs .single}

- [x] Each decision node asks a question of the data which determines which branch it follows. At the end it predicts the most common label in the leaf node
- [ ] Each data point is asked all of the questions in the tree. It then predicts the most common label among all the nodes where the answer was “yes”
- [ ] The algorithm creates a new tree for each data point and predicts the average answer of the leaf nodes
- [ ] The data is used to water the tree. The prediction is based on whether the tree grows or wilts

## When the training accuracy is significantly higher than the testing accuracy, this is a sign that… {#q-kuft .single}

- [x] the model has overfit
- [ ] the model has underfit
- [ ] the model has not been fit to the training data yet
- [ ] there was a mistake in the train-test split

## What does it mean for an algorithm to have high bias? {#q-dipt .single}

- [ ] The model is making systematic errors, it has overfit
- [x] The model is making systematic errors, it has underfit
- [ ] The model cares more about training performance, causing it to underfit
- [ ] The model cares more about training performance, causing it to overfit

## What does it mean for an algorithm to have high variance? {#q-2zb0 .single}

- [ ] The model’s bias is too low, causing it to underfit
- [ ] The model’s bias is too high, causing it to overfit
- [ ] The patterns it would detect in different random samples of the population would be different. It has underfit
- [x] The patterns it would detect in different random samples of the population would be different. It has overfit

## What is noise? {#q-t071 .single}

- [x] Noise is irregular variations in the data that don’t follow detectable population-wide patterns
- [ ] Noisiness is necessary for the model to be able to make generalized predictions
- [ ] Noise describes how uncertain a model is in its predictions
- [ ] Noise is a performance metric that evaluates how well the model performs with edge-cases and outliers

## Which of the following are sources of noise? {#q-7xx3 .multi}

- [x] Deviations from patterns due to randomness
- [x] Causes that are patterned but can't be detected in the dataset provided
- [x] Instances that are too specific to generalize
- [ ] Data leakage

## What happens when we allow more complexity in our models? {#q-73vm .multi}

- [x] The training accuracy (almost) always increases
- [ ] The testing accuracy (almost) always decreases
- [x] The model is more likely to overfit
- [x] The model can detect more nuanced patterns in the data

## What is the purpose of max_depth? {#q-76wq .single}

- [ ] Max_depth maximizes the number of questions the tree can ask, increasing its complexity
- [x] Max_depth constrains the complexity of a decision tree, reducing overfitting
- [ ] Max_depth puts a strict limit on the size of the leaf nodes of a decision tree
- [ ] Max_depth presets a specific number of questions the tree asks of the data

## What is regularization? {#q-8jzw .single}

- [x] A method for reducing overfitting by constraining the complexity of the model
- [ ] A preprocessing method that reduces the variance of the data
- [ ] A method where the data scientist sets aside a portion of data called “validation data” to reduce overfitting
- [ ] A preprocessing method that increases variance in the data

## Which three of these are the major sources of error? (choose three) {#q-jiiy .multi}

- [x] Bias
- [x] Variance
- [x] Noise
- [ ] Data Leakage

## What is data leakage? {#q-yjby .single}

- [x] When the model somehow gets access to information about the test that it would not have when making predictions in the real world
- [ ] When information in the labeled dataset is corrupted or lost
- [ ] When the model misclassifies the training data
- [ ] When data starts to drip out of the computer

## How can we prevent data leakage? {#q-uxcy .multi}

- [x] By not looking at the testing data during data exploration
- [ ] By restricting model complexity (regularisation)
- [x] By not altering the model in response to testing performance
- [x] By using cross-validation to evaluate the model’s ability to generalize without using the testing data

## What is cross-validation? {#q-e517 .single}

- [ ] A method that automatically tunes hyperparameter settings
- [ ] An optimization algorithm that efficiently adjusts model parameters to fit them to the data
- [ ] A method where we set aside some data as “validation data” and test our models on that data for the remainder of the tuning process
- [x] A method where we train models with the same hyperparameters on different subsets of the training data, and test them on the remaining training data

## Why is cross-validation helpful for hyperparameter tuning? {#q-kr4c .single}

- [ ] It creates the best model by refining it through repeated training
- [ ] It generates many models with different hyperparameters and gives us the best one
- [x] We can measure generalization performance without using the testing data
- [ ] It can tell us if a model trained with certain hyperparameters has underfit by comparing the scores of each fit made with those settings

## What is encoding? {#q-id0y .single}

- [ ] The process of creating a new column for each category in a categorical column
- [ ] The process of categorizing data
- [ ] The process of filling in missing values in a dataset
- [x] The process of converting non-numerical features into numbers

## When do you use one-hot encoding? {#q-2rpv .multi}

- [x] When the different categories being encoded are all equally dissimilar
- [ ] When you want to preserve the order of the categories
- [x] When there is no order to the categories
- [x] When you want to numerically represent non-numerical data

## If we ordinally encode a column with 5 categories, what does this mean for the computer? {#q-9gou .single}

- [x] Category 1 is more similar to category 2 than it is to category 5
- [ ] All the categories are equally dissimilar to each other
- [ ] Category 1 is associated with lower values in the target feature than category 5
- [ ] Missing data will be encoded as category 3

## When we ordinally encode a column, what extra information does the computer need that it doesn’t need for one-hot encoding? {#q-19jg .single}

- [ ] The order of the categorical columns
- [ ] The names of the columns being encoded
- [x] The order of the categories
- [ ] The training data
