---
id: sml-warmup-11
title: "SML 11: K-fold and stratified folds"
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: supervised-ml
series: sml-warmups
order: 11
packages: [pandas, numpy, scikit-learn]
---

### Setup

```python
import pandas as pd
import numpy as np
from sklearn.datasets import make_classification
from sklearn.model_selection import KFold, StratifiedKFold, cross_validate
from sklearn.tree import DecisionTreeClassifier

X, y = make_classification(
    n_samples=500, 
    n_features=10, 
    weights=[0.90, 0.1],
    random_state=314
)


model = DecisionTreeClassifier(max_depth= 5, random_state=42)
```

## Standard K-Fold Cross Validation {#t-lz9u}

Implement standard KFold cross-validation with 5 splits. Run cross_validate tracking both train and test recall, then print the train and test scores for each fold.

### Starter

```python
# Youre awesome code here
```

### Solution

```python
# Set up standard K-Fold
kf = KFold(n_splits=5)

# Run cross-validation
cv_kfold_results = cross_validate(
    estimator=model,
    X=X,
    y=y,
    cv=kf,
    scoring='recall',
    return_train_score=True
)

print("Standard K-Fold Recall Scores:")
print(f"train: {np.round(cv_kfold_results['train_score'], 4)}")
print(f"test: {np.round(cv_kfold_results['test_score'], 4)}")
print(f"Score Variance (Std Dev): {cv_kfold_results['test_score'].std():.4f}")
```

## Stratified K-Fold Cross Validation {#t-mwts}

Now, swap out KFold for StratifiedKFold. Keep the 5 splits, and set shuffle=True, and random_state=314. Run the exact same cross-validation and compare the stability of the scores.

### Starter

```python
# Youre inspired code here
```

### Solution

```python
# Set up Stratified K-Fold
skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=314)

# Run cross-validation
cv_strat_results = cross_validate(
    estimator=model,
    X=X,
    y=y,
    cv=skf,
    scoring='recall',
    return_train_score=True
)
print("Stratified K-Fold Scores (Fold by Fold):")
print(f"train: {np.round(cv_strat_results['train_score'], 4)}")
print(f"test: {np.round(cv_strat_results['test_score'], 4)}")
print(f"Score Variance (Std Dev): {cv_strat_results['test_score'].std():.4f}")
```

## Analyzing the Train vs. Test Gap {#t-qoej}

Cross-validation isn't just about test scores; it is our best tool for diagnosing overfitting. Using the results from your StratifiedKFold, compare the mean training score to the mean testing score.

### Starter

```python
# Youre jaw-dropping code here
```

### Solution

```python
mean_train = cv_strat_results['train_score'].mean()
mean_test = cv_strat_results['test_score'].mean()
gap = mean_train - mean_test

print(f"Mean Train Recall: {mean_train:.4f}")
print(f"Mean Test Recall:  {mean_test:.4f}")
print(f"Performance Gap:     {gap:.4f}")
```
