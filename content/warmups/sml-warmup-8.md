---
id: sml-warmup-8
title: "SML 8: Feature selection"
courses: [data-science]
topics: [machine-learning, supervised-learning, feature-engineering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: diamonds
set: supervised-ml
series: sml-warmups
order: 8
packages: [pandas, scikit-learn, seaborn]
---

### Setup

```python
import pandas as pd
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.compose import make_column_transformer
from sklearn.preprocessing import OrdinalEncoder

# Get data
data = pd.read_csv('/data/diamonds.csv')

# Separate predictor features and target feature
X = data.copy()
y = X.pop('price')

# Train test split
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Identify different data types
cat_feats = X_train.select_dtypes(exclude='number').columns
num_feats = X_train.select_dtypes(include='number').columns

# Make explicit the category of ordinal features
cut = ['Fair', 'Good', 'Very Good', 'Premium', 'Ideal']
color = ['D','E','F','G','H','I','J']
clarity = ['I1', 'SI2', 'SI1', 'VS2', 'VS1', 'VVS2', 'VVS1', 'IF']
categories = [cut, color, clarity]

# Ordinally encode categorical features, do nothing to the numerical features
preprocessor = make_column_transformer(
    (OrdinalEncoder(categories=categories), cat_feats), # all diamonds categorical features are ordinal
    ("passthrough", num_feats) # no preprocessing needed for the diamonds numerical features
)
```

## Combine the preprocessor, `SelectKBest` and a regressor in a pipeline {#t-1xv9}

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
from sklearn.tree import DecisionTreeRegressor
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline
from sklearn.feature_selection import SelectKBest, f_regression, mutual_info_regression

dt_pipe = Pipeline([
    ('preprocessor', preprocessor),
    ('selector', SelectKBest(score_func=mutual_info_regression)),
    ('tree', DecisionTreeRegressor())
])
```

## Create a parameter grid trying out different values for k for the feature selector {#t-urrg}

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
param_grid = {
    'selector__k': range(1, 10)
}
```

## Tune the pipeline with a grid search. Then look at the best k {#t-6ljg}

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
from sklearn.model_selection import GridSearchCV, RandomizedSearchCV

search = GridSearchCV(
    dt_pipe,
    param_grid,
    scoring='neg_mean_squared_error',
    verbose=2
)

search.fit(X_train, y_train)

search.best_params_
```

## Create a new pipeline combining the preprocessor and `SelectFromModel` with a regressor. Use a decision tree for the feature selection {#t-htuw}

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

### Solution

```python
from sklearn.feature_selection import SelectFromModel
from sklearn.neighbors import KNeighborsRegressor
from sklearn.model_selection import cross_val_score

dt_pipe = Pipeline([
    ('preprocessor', preprocessor),
    ('selector', SelectFromModel(DecisionTreeRegressor())),
    ('tree', KNeighborsRegressor())
])

cross_val_score(dt_pipe, X_train, y_train).mean()
```

## Create a parameter grid with `SelectFromModel` that tries selecting the features using a decision tree and tries using a linear regression model. Run a grid search to make sure the grid works {#t-pnv2 .bonus}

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
