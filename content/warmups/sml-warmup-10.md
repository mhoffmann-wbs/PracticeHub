---
id: sml-warmup-10
title: "SML 10: Pipelines and the overfitting trap"
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: diamonds
set: supervised-ml
series: sml-warmups
order: 10
packages: [pandas, scikit-learn, seaborn]
---

### Setup

```python
import pandas as pd
import seaborn as sns
from sklearn.model_selection import train_test_split, cross_validate, GridSearchCV
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor

from sklearn import set_config
set_config(transform_output='pandas')

# Load dataset and sample it so our grid search runs quickly in class!
df = pd.read_csv('/data/diamonds.csv').sample(5000, random_state=42)

# Separate features and target
X = df.drop(columns=['price'])
y = df['price']
```

## Train/Test Split {#t-cq8t}

Split X and y into training and testing sets. Use a 20% test size and a `random state= 42`

### Starter

```python
# Your code here
```

### Solution

```python
# Train test split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, 
    test_size=0.2, 
    random_state=42
)
```

## Build the Preprocessor(Use Pipeline instead of make_pipeline) {#t-pidf}

Create a ColumnTransformer that handles numeric, ordinal, and nominal features.

* Numeric: carat, depth, table, x, y, z (Impute median, StandardScaler)

* Ordinal: clarity (Impute `most frequent`, OrdinalEncoder `handle_unknown='use_encoded_value', unknown_value=-1`) Order: I1, SI2, SI1, VS2, VS1, VVS2, VVS1, IF

* Nominal: cut, color (Impute `most frequent`, OneHotEncoder dropping the first column)

### Starter

```python
# Your code here
```

### Solution

```python
# 1. Define column groups
num_feats = X_train.select_dtypes(include='number').columns
ord_feats = ['clarity']
nom_feats = ['cut', 'color']

# Define the exact ranking for clarity (Worst to Best)
clarity_order = ['I1', 'SI2', 'SI1', 'VS2', 'VS1', 'VVS2', 'VVS1', 'IF']

# 2. Build individual pipelines
num_pipe = Pipeline([
    ('imputer', SimpleImputer(strategy='median')),
    ('scaler', StandardScaler())
])

ord_pipe = Pipeline([
    ('imputer', SimpleImputer(strategy='most_frequent')),
    ('encoder', OrdinalEncoder(categories=[clarity_order], 
                               handle_unknown='use_encoded_value', unknown_value=-1))
])

nom_pipe = Pipeline([
    ('imputer', SimpleImputer(strategy='most_frequent')),
    ('encoder', OneHotEncoder(handle_unknown='ignore', sparse_output=False, drop='first'))
])

# 3. Combine into Preprocessor
preprocessor = ColumnTransformer([
    ('num', num_pipe, num_feats),
    ('ord', ord_pipe, ord_feats),
    ('nom', nom_pipe, nom_feats)
], remainder='drop')
```

## The Overfitting Trap {#t-qw0r}

Create a pipeline combining your preprocessor and a `DecisionTreeRegressor(random_state=42)`. Use `cross_validate` to check both the train and test R-squared scores.

### Starter

```python
# Your code here
```

### Solution

```python
# Create the pipeline
tree_pipe = Pipeline([
    ('preprocessor', preprocessor),
    ('model', DecisionTreeRegressor(random_state=42)) # Notice we didn't set max_depth!
])

# Run cross-validation and RETURN TRAIN SCORES
cv_results = cross_validate(
    tree_pipe, X_train, y_train, 
    cv=5, 
    scoring='r2',
    return_train_score=True# Crucial for spotting overfitting!
    
)

print(f"Mean Train R-squared: {cv_results['train_score'].mean():.4f}")
print(f"Mean Test R-squared:  {cv_results['test_score'].mean():.4f}")
```

## Create a Parameter Grid to fix the Overfitting {#t-xiqm}

Create a parameter grid to constrain the Decision Tree. Try limiting the `max_depth` and increasing the `min_samples_split`.

### Starter

```python
# Your code here
```

### Solution

```python
param_grid = {
    'model__max_depth': [3, 5, 8, 10, 12],
    'model__min_samples_split': [2, 5, 10, 20]
}
```

## Grid Search & The Cure {#t-n004}

Run a `GridSearchCV` with 10 folds using your parameter grid. Print out the best parameters, and check the new train and test scores of the winning model. Did we close the gap?

Hint: use the attribute `.best_index` to extract retrieve the train and test scores

### Starter

```python
# Your code here
```

### Solution

```python
# Set up Grid Search
grid_search = GridSearchCV(
    estimator=tree_pipe,
    param_grid=param_grid,
    scoring='r2',
    cv=10,
    return_train_score=True
)

# Fit the grid search

grid_search.fit(X_train, y_train)

# Extract the best model's scores
best_idx = grid_search.best_index_
tuned_train_r2 = grid_search.cv_results_['mean_train_score'][best_idx]
tuned_test_r2 = grid_search.cv_results_['mean_test_score'][best_idx]

print(f"\\nBest Parameters: {grid_search.best_params_}")
print(f"Tuned Train R-squared: {tuned_train_r2:.4f}")
print(f"Tuned Test R-squared:  {tuned_test_r2:.4f}")
```

## Final Prediction {#t-elxy}

Calculate the Root Mean Squared Error (RMSE) and Mean Absolute Percentage Error(MAPE) on the test set to see how far off our tuned model's predictions are in actual dollars.

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.metrics import root_mean_squared_error, mean_absolute_percentage_error

# Make predictions on the unseen test data
tuned_test_predictions = grid_search.predict(X_test)

# Calculate the error in actual dollars
dollar_error = root_mean_squared_error(y_test, tuned_test_predictions)

percentage_error = mean_absolute_percentage_error(y_test, tuned_test_predictions)

print(f"On average, our tuned model is off by: ${dollar_error:,.2f}")
print(f"On average, our tuned model is off by: {percentage_error:,.3f}%")
```
