---
id: sml-day-3
title: "SML Day 3: Baseline models, imputation and decision trees"
description: Baseline and heuristic models, imputation, fit and predict, and how decision trees predict.
courses: [data-science]
topics: [machine-learning, supervised-learning]
lang: en
set: supervised-ml
order: 3
visibility: hidden
authors: [mhoffmann-wbs]
---

## What are examples of baseline models? {#q-7vpu .multi}

- [x] Dummy models that just predict the most common class in the training data every time
- [x] Heuristic models handcrafted based on domain knowledge and/or basic data exploration
- [x] Very simple ML models like a small decision tree
- [ ] Principal component analysis for dimensionality reduction

## What is the purpose of a heuristic model? {#q-sftg .multi}

- [x] To determine whether machine learning is actually necessary
- [x] To provide a baseline to compare model performance against
- [x] To get a sense of the problem the algorithm will have to solve
- [ ] To test your skill as an analyst

## What is imputation? {#q-fntg .single}

- [x] The method of filling in missing values for models that can’t handle them
- [ ] The method of converting non numerical data to numbers
- [ ] The method of rescaling data so that it is all on a comparable scale
- [ ] The method of fitting a model to data so that it can make predictions

## What happens when we run .fit( ) and what are the required parameters? {#q-cqfn .single}

- [ ] The model makes a prediction (pattern exploitation) using X data
- [ ] The algorithm trains a model with the data (pattern detection) using X data
- [ ] The model makes a prediction (pattern exploitation) using X and y data
- [x] The algorithm trains a model with the data (pattern detection) using X and y data

## What happens when we run .predict( ) and what are the required parameters? {#q-j79d .single}

- [x] The model makes a prediction (pattern exploitation) using X data
- [ ] The algorithm trains a model with the data (pattern detection) using X data
- [ ] The model makes a prediction (pattern exploitation) using X and y data
- [ ] The algorithm trains a model with the data (pattern detection) using X and y data

## What happens when a decision tree is used to predict data? {#q-hbaq .single}

- [x] Each decision node asks a question of the data which determines which branch it follows. At the end it predicts the most common label in the leaf node
- [ ] Each data point is asked all of the questions in the tree. It then predicts the most common label among all the nodes where the answer was “yes”
- [ ] The algorithm creates a new tree for each data point and predicts the average answer of the leaf nodes
- [ ] The data is used to water the tree. The prediction is based on whether the tree grows or wilts
