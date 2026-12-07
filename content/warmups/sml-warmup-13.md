---
id: sml-warmup-13
title: "SML 13: Overfitting and underfitting"
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: supervised-ml
series: sml-warmups
order: 13
packages: [pandas, numpy, scikit-learn, matplotlib]
---

Today, we will explore the Bias-Variance Tradeoff by purposely breaking a K-Nearest Neighbors (KNN) model. Because real-world data (like customer behavior or stock prices) is messy, we are going to generate a custom dataset with 25% random noise built into it to simulate the unpredictability of the real world.

### Setup

```python
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt

from sklearn.datasets import make_classification
from sklearn.model_selection import cross_validate
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import KNeighborsClassifier

# Generate a messy dataset with 1000 rows, 10 features, and 25% random noise
X_arr, y_arr = make_classification(
    n_samples=1000, 
    n_features=10, 
    n_informative=5, 
    flip_y=0.25,       # This randomly flips 25% of the labels to create pure noise!
    random_state=42
)

# Convert to Pandas for readability
X = pd.DataFrame(X_arr, columns=[f"Feature_{i}" for i in range(10)])
y = pd.Series(y_arr, name="Target")

X.head()
```

## The Baseline Model {#t-mte6}

Let's build a standard KNN pipeline that includes a `StandardScaler` then a `KNeighborsClasifier` with `n_neighbors=20`. We will use a 10 fold `cross_validate` with `return_train_score=True` so we can see two report cards:

Train Score: How well did it memorize the data it studied?

Test Score: How well did it perform on the unseen final exam?

### Starter

```python
# Your code here
```

### Solution

```python
# Create a pipeline with a scaler and a default KNN (n_neighbors=5)
kn_pipe = make_pipeline(
    StandardScaler(),
    KNeighborsClassifier(n_neighbors=20) # Default is 5 neighbors
)

# Run cross-validation, ensuring we get the training scores back!
cv_results = cross_validate(kn_pipe, X, y, cv=10, return_train_score=True)

print(f"Mean Train Score: {cv_results['train_score'].mean():.4f}")
print(f"Mean Test Score:  {cv_results['test_score'].mean():.4f}")
```

## Forcing an Overfit (High Variance) {#t-523b}

Let's make the model overly complex. In KNN, complexity is controlled by n_neighbors. If we look at too few neighbors, the model becomes hyper-sensitive to every single noisy data point.

-  Copy the pipeline code from Exercise 1.
-  Change `KNeighborsClassifier()` to `KNeighborsClassifier(n_neighbors=1)`.
-  Re-run the cross-validation.


What is the train score now?

What happened to the test score? What does this tell us about memorising noisy data?

### Starter

```python
# Your code here
```

### Solution

```python
# Create a pipeline with a scaler and a default KNN (n_neighbors=5)
kn_pipe_2 = make_pipeline(
    StandardScaler(),
    KNeighborsClassifier(n_neighbors=1) 
)

# Run cross-validation, ensuring we get the training scores back!
cv_results_2 = cross_validate(kn_pipe_2, X, y, cv=5, return_train_score=True)

print(f"Mean Train Score: {cv_results_2['train_score'].mean():.4f}")
print(f"Mean Test Score:  {cv_results_2['test_score'].mean():.4f}")
```

## Forcing an Underfit (High Bias) {#t-rssr}

Now let's go the other way and make the model too simple. If we look at too many neighbors, the model stops seeing the distinct patterns and just blindly guesses the most common class.

1. Copy the pipeline code again.
2. Change `n_neighbors` to 800. (Remember, we only have 1000 rows!)
3. Re-run the cross-validation.

What happened to both scores?

Why is this considered "underfitting"?

### Starter

```python
# Your code here
```

### Solution

```python
# Create a pipeline with a scaler and a default KNN (n_neighbors=5)
kn_pipe_3 = make_pipeline(
    StandardScaler(),
    KNeighborsClassifier(n_neighbors=800) 
)

# Run cross-validation, ensuring we get the training scores back!
cv_results_3 = cross_validate(kn_pipe_3, X, y, cv=10, return_train_score=True)

print(f"Mean Train Score: {cv_results_3['train_score'].mean():.4f}")
print(f"Mean Test Score:  {cv_results_3['test_score'].mean():.4f}")
```

## Finding the Sweet Spot (Validation Curve) {#t-a7w6}

Somewhere between n_neighbors=1 and n_neighbors=800 is the "Goldilocks" zone—where the model ignores the noise but captures the true patterns.

Task: Run a `ValidationCurveDisplay.from_estimator` from 1 to 800 neighbors.

Looking at the graph, at what number of neighbors does the model peak before starting to underfit?

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.model_selection import ValidationCurveDisplay

display = ValidationCurveDisplay.from_estimator(
    estimator=kn_pipe, 
    X=X, 
    y=y,
    param_name="kneighborsclassifier__n_neighbors", 
    param_range=range(1, 801, 20), # Test neighbors from 1 to 100, skipping by 20
    scoring="accuracy",            
    cv=10,
    n_jobs=-1
);


display
```

## Exercise: Algorithm Showdown (KNN vs. Decision Tree) {#t-rb7b .bonus}

We just saw how KNN reacts to noise. But do all machine learning algorithms overfit in the same way?

Some models are naturally more prone to "memorizing" data than others. Let's compare our tuned KNN model to a default Decision Tree Classifier.

Task:

Create a new pipeline using a `StandardScaler` and a `DecisionTreeClassifier(random_state=42)`. (Note: We leave the tree at its default settings, meaning we do not restrict its max_depth).

Run the exact same cross_validate setup from Exercise 1.

Questions:

What is the train score and test score for the Decision Tree?

Comparing this to our baseline KNN from Exercise 1, which algorithm overfits more out-of-the-box?

Why do you think a default Decision Tree memorizes noise so easily?

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.tree import DecisionTreeClassifier

# 1. Create a pipeline for the Decision Tree
tree_pipe = make_pipeline(
    StandardScaler(),
    DecisionTreeClassifier(random_state=42) # Default settings!
)

# 2. Run cross-validation
tree_cv_results = cross_validate(tree_pipe, X, y, cv=10, return_train_score=True)

print("--- Default Decision Tree Results ---")
print(f"Mean Train Score: {tree_cv_results['train_score'].mean():.4f}")
print(f"Mean Test Score:  {tree_cv_results['test_score'].mean():.4f}")

print("\n--- Reminder: Baseline KNN (n=20) Results ---")
print(f"Mean Train Score: {cv_results['train_score'].mean():.4f}")
print(f"Mean Test Score:  {cv_results['test_score'].mean():.4f}")
```
