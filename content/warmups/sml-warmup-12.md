---
id: sml-warmup-12
title: "SML 12: Nested cross-validation"
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation, model-evaluation]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: supervised-ml
series: sml-warmups
order: 12
packages: [pandas, numpy, scikit-learn]
---

### Setup

```python
import pandas as pd
import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import StratifiedKFold, GridSearchCV, cross_validate, KFold
from sklearn.tree import DecisionTreeClassifier

# Load dataset (flipping labels so 1 = Malignant)
X, y = load_breast_cancer(return_X_y=True, as_frame=True)


model = DecisionTreeClassifier(random_state=42)

# Set up a hyperparameter grid
param_grid = {
    'max_depth': [2, 5, 9, 12],
    'min_samples_leaf': [2, 5, 9, 13]
}
```

## The "Biased" Way (Standard Grid Search) {#t-llbb}

Set up a standard GridSearchCV using a 5-fold KFold with shuffle=True and random_state=42. Fit it to the entire dataset and print the best params and recall score

### Starter

```python
# Your code here
```

### Solution

```python
# 1. Define the CV strategy
standard_cv = KFold(n_splits=5, shuffle=True, random_state=42)

# 2. Set up the Grid Search
grid_search = GridSearchCV(
    estimator=model,
    param_grid=param_grid,
    cv=standard_cv,
    scoring='recall',
    return_train_score=True
)

# 3. Fit on the ENTIRE dataset
grid_search.fit(X, y)

print(f"Best Hyperparameters: {grid_search.best_params_}")
print(f"Expected Performance (Standard Grid Search): {grid_search.best_score_:.4f}")
```

## The "Honest" Way (Nested CV) {#t-jhfv}

To get an honest score, we need an Inner Loop to tune the hyperparameters, and a completely separate Outer Loop to test the winning model on fresh data.

Use cross_val_score to wrap your grid_search inside a new 5-fold KFold. Print out the scores per grid search and the best params per fold

### Starter

```python
# Your code here
```

### Solution

```python
# 1. Define the OUTER loop (The Final Exam)
outer_cv = KFold(n_splits=5, shuffle=True, random_state=0) 

# 2. Define the INNER loop (The Practice Exams)
inner_cv = KFold(n_splits=5, shuffle=True, random_state=42)

# 3. Re-create the Grid Search specifically for the Inner Loop
nested_grid_search = GridSearchCV(
    estimator=model,
    param_grid=param_grid,
    cv=inner_cv,
    scoring='recall'
)

# 4. Run Nested CV by passing the Grid Search INTO cross_val_score!
nested_scores = cross_validate(
    estimator=nested_grid_search, 
    X=X, 
    y=y, 
    cv=outer_cv,
    return_estimator=True
)

honest_test_scores = nested_scores['test_score']

for i in range(0, 5):
    print(nested_scores['estimator'][i].best_params_)

# Extract the HONEST test scores from the outer loop
honest_test_scores = nested_scores['test_score']

print("Nested CV Scores (Fold by Fold):")
print(np.round(honest_test_scores, 4))
print(f"\nHonest Expected Performance (Nested CV): {honest_test_scores.mean():.4f}")
```

## Parameter Stability across different splits {#t-8zuf}

Write a for loop that runs 10 times.

Inside the loop, create a new StratifiedKFold using the loop index (seed) as the random_state.

Run a GridSearchCV and view the best params across each

### Starter

```python
# Your code here
```

### Solution

```python
from collections import Counter

repeat_runs = 10
best_search_params = []

for seed in range(repeat_runs):
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=seed)
    gs = GridSearchCV(model, param_grid, cv=cv, scoring='recall')
    gs.fit(X, y)
    best_search_params.append(gs.best_params_)
   
best_search_params
# Convert each dictionary to a string and count them
#counts = Counter(str(params) for params in best_search_params)

#print("--- Hyperparameter Lottery Results ---")
#for params, count in counts.most_common():
    #print(f"{params}: {count} times")
```
