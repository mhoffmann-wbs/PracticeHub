---
id: sml-warmup-9
title: "SML 9: Recall"
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: titanic
set: supervised-ml
series: sml-warmups
order: 9
packages: [pandas, scikit-learn]
---

### Setup

```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.compose import make_column_transformer, ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline, Pipeline
from sklearn.preprocessing import OneHotEncoder

from sklearn import set_config
set_config(transform_output='pandas')

url = "/data/titanic.csv"
path = url

to_drop = ['PassengerId', 'Name', 'Ticket', 'Cabin']
data = pd.read_csv(path).drop(columns=to_drop)

# Separate predictor features and target feature
X = data.copy()
y = X.pop('Survived')
```

## Use `train_test_split` for X and y, using 20% for testing {#t-s9tt}

### Starter

```python
# Your code here
```

### Solution

```python
# Train test split
X_train, X_test, y_train, y_test = train_test_split(X, y, 
test_size=0.2, random_state=42, stratify=y)
```

## Build a `numerical` and `categorical` preprocessor that includes imputing. Use only `OneHotEncoder` for categorical data {#t-s9pp}

### Starter

```python
# Your code here
```

### Solution

```python
# Identify different data types
cat_feats = X_train.select_dtypes(exclude='number').columns
num_feats = X_train.select_dtypes(include='number').columns


num_pipe = Pipeline([
    ('num_imputer',  SimpleImputer(strategy="mean"))
])

cat_pipe = Pipeline([
    ('cat_imputer', SimpleImputer(strategy="most_frequent")),
    ('cat_encoder', OneHotEncoder(handle_unknown="ignore",
                            sparse_output=False
                            ))
])

preprocessor = ColumnTransformer([
    ('num_pipe', num_pipe, num_feats),
    ('cat_pipe', cat_pipe, cat_feats),
],
remainder='drop')
```

## Combine the preprocessor, `SelectKBest` and a classifier in a pipeline {#t-h955}

### Hint

```
pipe = ________________(preprocessor,
                        _____________(),
                        _____________())
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.feature_selection import SelectKBest
from sklearn.tree import DecisionTreeClassifier
from sklearn.pipeline import make_pipeline

# Create the pipeline combining preprocessing, feature selection, and modeling
pipe_kbest = make_pipeline(
    preprocessor,
    SelectKBest(),
    DecisionTreeClassifier(random_state=42) # Increased max_iter to prevent convergence warnings
)

# Optional: show the pipeline steps to the students
pipe_kbest
```

## Create a parameter grid trying out different values for k for the feature selector {#t-jkhj}

### Hint

```
param_grid = {
   ____________________:__________,
}
```

### Starter

```python
# Your code here
```

### Solution

```python
processed_columns = preprocessor.fit_transform(X_train).columns

len(processed_columns)

# Create the parameter grid
# We will test selecting 3, 5, 7, and 'all' features to see what works best
param_grid = {
    'selectkbest__k': range(1, len(processed_columns)+ 1)
}
```

## Tune the pipeline with a grid search scoring with recall. Then look at the best k. Also check the training accuracy. {#t-eywt}

### Hint

```
search = GridSearchCV(________,
                      ________,
                      ...)

__________(X_train, y_train)

search._________
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.model_selection import GridSearchCV

# 1. Set up the Grid Search
grid_search = GridSearchCV(
    estimator=pipe_kbest,
    param_grid=param_grid,
    scoring='recall',           # Optimizing to find as many survivors as possible
    cv=5,
    return_train_score=True     # Critical for checking if we are overfitting!
)


grid_search.fit(X_train, y_train)


print(f"Best Parameters: {grid_search.best_params_}")


# 4. Check the training recall for the winning model
# We find the row index of the winning model, and pull its training score
best_idx = grid_search.best_index_
train_recall = grid_search.cv_results_['mean_train_score'][best_idx]
test_recall = grid_search.cv_results_['mean_test_score'][best_idx]
print(f"Training Recall: {train_recall:.4f}")
print(f"Training Recall: {test_recall:.4f}")
```

## Create a new pipeline combining the preprocessor and `SelectFromModel` with a classifier. Use a decision tree for the feature selection {#t-hv1e}

### Hint

```
pipe = make_pipeline(preprocessor,
                     ____________(__________()),
                     ____________()
)
```

### Starter

```python
# Your code here
```

## Create a parameter grid with `SelectFromModel` that tries selecting the features using a decision tree and tries using a logistic regression model. Run a grid search to make sure the grid works {#t-5ku0 .bonus}

### Hint

```
param_grid = {
  'selectfrommodel__        ': [DecisionTreeRegressor(), SVR(______=______)]
}
```

### Starter

```python
# Your code here
```
