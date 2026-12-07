---
id: sml-warmup-14
title: "SML 14: Navigating pipelines"
courses: [data-science]
topics: [machine-learning, supervised-learning]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: supervised-ml
series: sml-warmups
order: 14
packages: [pandas, scikit-learn]
---

When you call .fit() on a Pipeline, SKLearn calculates dozens of internal metrics, parameters, and generated features. In SKLearn, any attribute that is learned from the data during training ends with a trailing underscore (e.g., model.coef_).

Today, we are going to navigate inside fitted pipelines to extract the model's inner thoughts.

### imports

### preprocessor

### Random Forest Classifier = `rf_pipe`

### Linear Regression = `lr_pipe`

### Setup

```python
import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LinearRegression

# --- Setup: A simple dataset and two fitted pipelines ---
data = pd.DataFrame({
    'age': [25, 30, 35, 40, 45, 50],
    'city': ['NY', 'LA', 'NY', 'SF', 'LA', 'SF'],
    'site_visits': [5, 10, 3, 12, 8, 15],
    'spent_dollars': [100, 250, 120, 300, 200, 350], # Regression Target
    'clicked_ad': [0, 1, 0, 1, 0, 1]                 # Classification Target
})

X = data[['age', 'city', 'site_visits']]
y_class = data['clicked_ad']
y_reg = data['spent_dollars']

# The Preprocessor
preprocessor = ColumnTransformer([
    ('num', StandardScaler(), ['age', 'site_visits']),
    ('cat', OneHotEncoder(sparse_output=False), ['city'])
])

# Pipeline 1: Random Forest Classifier
rf_pipe = Pipeline([
    ('prep', preprocessor),
    ('rf', RandomForestClassifier(random_state=42))
])
rf_pipe.fit(X, y_class)

# Pipeline 2: Linear Regression
lr_pipe = Pipeline([
    ('prep', preprocessor),
    ('lr', LinearRegression())
])
lr_pipe.fit(X, y_reg)
```

## Extracting Generated Feature Names {#t-ig6a}

Because our `ColumnTransformer` contains a `OneHotEncoder`, it generated brand new columns for our cities (city_NY, city_LA,......). The model learned from these new columns, so we need to know exactly what they are named.

Access the 'prep' step inside the `rf_pipe`. Call `.get_feature_names_out()` on it and save the result to a variable called feature_names. Print the result.

### Starter

```python
# your code here baby!
```

### Solution

```python
# 1. Use .named_steps to unlock the pipeline and access the preprocessor
# 2. Call the built-in function to extract the generated column names
feature_names = rf_pipe.named_steps['prep'].get_feature_names_out()


feature_names
```

## Extracting Feature Importances {#t-a41f}

Access the 'rf' step inside the `rf_pipe`. Extract the `.feature_importances_` array and save it to a variable called importances.

### Starter

```python
# your code here baby!
```

### Solution

```python
# 1. Access the Random Forest step using its name ('rf')
# 2. Pull the learned attribute using the trailing underscore
importances = rf_pipe.named_steps['rf'].feature_importances_


importances
```

## Zipping them together {#t-t4g7}

Create a Pandas Series where the data is your importances from Q2, and the index is your feature_names from Q1. Sort the series from highest to lowest.

### Starter

```python
# your code here baby!
```

### Solution

```python
importance_series = pd.Series(data=importances, index=feature_names)

importance_series.sort_values(ascending=False)
```

## Linear Regression Coefficients {#t-1j0d}

Unlike Random Forests, Linear Regression models don't have "feature importances". Instead, they calculate mathematical coefficients (the m in y = mx + b) and an intercept (the b).

Access the 'lr' step inside the `lr_pipe` and extract the coefficients and intercept

### Starter

```python
# your code here baby!
```

### Solution

```python
# 1. Access the Linear Regression step
lr_model = lr_pipe.named_steps['lr']

# 2. Extract the learned math parameters (notice the trailing underscores!)
print("Linear Regression Coefficients (The Weights):")
print(lr_model.coef_)

print("\nLinear Regression Intercept (The Baseline):")
print(lr_model.intercept_)
```

## The Russian Nesting Doll (OneHotEncoder Categories) {#t-47uo}

Because the OneHotEncoder is hiding inside the ColumnTransformer, which is hiding inside the Pipeline, we have to chain our commands to reach it.

1. Access the 'prep' step of the `rf_pipe`.
2. Because 'prep' is a `ColumnTransformer`, use `.named_transformers_`to access the 'cat' step.
3. Extract and print the `.categories_` attribute.

### Starter

```python
# your code here baby!
```

### Solution

```python
# 1. Unlock the pipeline to get the ColumnTransformer
preprocessor_step = rf_pipe.named_steps['prep']

# 2. Unlock the ColumnTransformer to get the OneHotEncoder
ohe_step = preprocessor_step.named_transformers_['cat']

# 3. Extract the exact categories it learned during .fit()
learned_categories = ohe_step.categories_

print("Categories learned by the OneHotEncoder:")
print(learned_categories)
```
