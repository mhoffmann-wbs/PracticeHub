---
id: sml-day-6
title: "SML Day 6: Encoding"
description: One-hot and ordinal encoding, plus a question on Bayesian reasoning.
courses: [data-science]
topics: [machine-learning, supervised-learning, feature-engineering]
lang: en
set: supervised-ml
order: 6
visibility: hidden
authors: [mhoffmann-wbs]
---

## What is encoding? {#q-hp9y .single}

- [ ] The process of creating a new column for each category in a categorical column
- [ ] The process of categorizing data
- [ ] The process of filling in missing values in a dataset
- [x] The process of converting non-numerical features into numbers

## When do you use one-hot encoding? {#q-d3e2 .multi}

- [x] When the different categories being encoded are all equally dissimilar
- [ ] When you want to preserve the order of the categories
- [x] When there is no order to the categories
- [x] When you want to numerically represent non-numerical data

## If we ordinally encode a column with 5 categories, what does this mean for the computer? {#q-cm2x .single}

- [x] Category 1 is more similar to category 2 than it is to category 5
- [ ] All the categories are equally dissimilar to each other
- [ ] Category 1 is associated with lower values in the target feature than category 5
- [ ] Missing data will be encoded as category 3

## When we ordinally encode a column, what extra information does the computer need that it doesn’t need for one-hot encoding? {#q-6f2e .single}

- [ ] The order of the categorical columns
- [ ] The names of the columns being encoded
- [x] The order of the categories
- [ ] The training data

## Bayesian reasoning {#q-hh6i .info}

## A random person is selected from the German population. All you know about them is that they love books. Which profession would you guess they have? {#q-zumu .poll}

- [ ] Cook
- [ ] Librarian
