---
id: sml-warmup-7
title: "SML 7: Regression"
courses: [data-science]
topics: [machine-learning, supervised-learning, model-evaluation]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: diamonds
set: supervised-ml
series: sml-warmups
order: 7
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
preprocessor
```

## Import a regressor model and create a pipeline with the regressor and the preprocessor created above {#t-7u5h}

### Hint

```
from sklearn.pipeline import ________________
from sklearn.________ import ________________

_________ = ________________(preprocessor,
                             ________________())
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.linear_model import LinearRegression, Lasso, Ridge
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, RobustScaler, MinMaxScaler


pipeline = Pipeline([
    ('preprocessor', preprocessor),
    ('scaler', StandardScaler()),
    ('regressor',LinearRegression())
])
```

## Create a parameter grid for the regression model {#t-e7et}

### Hint

```
param_grid = {
   ____________________:__________,
   ... # your choice of hyperparameter options
}
```

### Starter

```python
# Your code here
```

### Solution

```python
pipeline.get_params()['scaler'].get_params()

param_grid = [
    # Search Space 1: Only for StandardScaler
    {
        'scaler': [StandardScaler()],
        'scaler__with_std': [True, False],
        'scaler__with_mean': [True, False]
    },
    
    # Search Space 2: Only for RobustScaler
    {
        'scaler': [RobustScaler()],
        'scaler__with_centering': [True, False],
        'scaler__with_scaling': [True, False]
    }
]
```

## Tune the regression model with a grid search to optimize the R-squared score. Then look at the best parameters {#t-uidr}

### Hint

```
from sklearn.________ import GridSearchCV

search = GridSearchCV(________,
                      ________,
                      scoring = _____,
                      ...)

search.fit(X_train, y_train)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.model_selection import GridSearchCV

search = GridSearchCV(
    pipeline,
    param_grid,
    scoring='r2',
    n_jobs=-1,
    verbose=1
)
search.fit(X_train, y_train)

search.best_params_
```

## Tune the regression model with a grid search to optimize the mean absolute error. Then look at the best parameters {#t-wy4l}

### Hint

```
search = GridSearchCV(________,
                      ________,
                      scoring = _____,
                      ...)

search.fit(X_train, y_train)
```

### Starter

```python
# Your code here
```

### Solution

```python
search = GridSearchCV(
    pipeline,
    param_grid,
    scoring='neg_mean_absolute_error',
    n_jobs=-1,
    verbose=1
)
search.fit(X_train, y_train)

search.best_params_
```

## Create a function that takes in predictions and labels and returns a data frame with the model's performance with at least 4 different regression performance metrics {#t-ej9j .bonus}

### Hint

```
from sklearn.metrics import ...

def reg_scores(y_true, y_pred):
  ... #calculate each score and combine into data frame
  return scores_df
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.metrics import (
    mean_absolute_error,
    mean_absolute_percentage_error,
    mean_squared_error,
    root_mean_squared_error,
    r2_score
)

def score_all(y_true, y_pred, model_name='Model'):
    return pd.DataFrame({
        'MAE': mean_absolute_error(y_true, y_pred),
        'MAPE': mean_absolute_percentage_error(y_true, y_pred),
        'MSE': mean_squared_error(y_true, y_pred),
        'RMSE': root_mean_squared_error(y_true, y_pred),
        'R-Squared': r2_score(y_true, y_pred)
    }, index=[model_name])

score_all(y_test, search.predict(X_test), 'Ridge')
```
