---
id: sml-warmup-4
title: "SML 4: Encoding"
courses: [data-science]
topics: [machine-learning, supervised-learning, feature-engineering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: titanic
set: supervised-ml
series: sml-warmups
order: 4
packages: [pandas, numpy, scikit-learn]
---

### Setup

```python
import pandas as pd
from sklearn.model_selection import train_test_split

url = "/data/titanic.csv"
path = url

to_drop = ['PassengerId', 'Name', 'Ticket', 'Cabin']
data = pd.read_csv(path).drop(columns=to_drop)

X = data.copy()
y = X.pop('Survived')

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
```

## Create a pipeline for processing your numeric data that just has an imputer in it with the `strategy` `'mean'`. Store the pipeline in a variable called `num_pipe`. {#t-efeb}

### Hint

```
from sklearn.pipeline import ________________
from sklearn.impute import ________________

num_pipe = ________________(________________())
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.impute import SimpleImputer

num_pipe = Pipeline([
    ('num_imputer', SimpleImputer(strategy='mean'))
])

# num_pipe = make_pipeline(
#     SimpleImputer(strategy='mean')
# )
```

## Create a pipeline called for processing your categorical data that has an imputer with the `strategy` `'most_frequent'` and a one-hot encoder. Make sure the encoder can handle unknown categories when transforming new data. Store the pipeline in a variable called `cat_pipe`. {#t-ro0y}

### Hint

```
from sklearn.____________ import OneHotEncoder

cat_pipe = ________________(_____________(_________='most_frequent'),
                            OneHotEncoder(handle_unknown=___________)
                            )
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.preprocessing import OneHotEncoder

oh_encoder = OneHotEncoder(
    sparse_output=False,
    handle_unknown='infrequent_if_exist'
)

cat_pipe = Pipeline([
    ('cat_imputer', SimpleImputer(strategy='most_frequent', 
                                  #fill_value='N_A'
                                  )),
    ('oh_encoder', oh_encoder)
])

# cat_pipe = make_pipeline(
#     SimpleImputer(strategy='most_frequent'),
#     oh_encoder
# )
# cat_pipe
```

## Get the names of the columns containing your numeric data and store them in a variable called `num_cols`. Do the same for your categorical features and store them in a variable called `cat_cols`. {#t-yf8c}

### Hint

`df.select_dtypes(_______=_______).columns`

### Starter

```python
# Your code here
```

### Solution

```python
num_cols = X_train.select_dtypes(include='number').columns
cat_cols = X_train.select_dtypes(exclude='number').columns
```

## Create a column transformer that sends the `num_cols` to `num_pipe` and the `cat_cols` to `cat_pipe`. Store the column transformer in a variable called `preprocessor`. {#t-9pjj}

### Hint

```
from sklearn.________ import make_column_transformer

preprocessor = make_column_transformer(
  (________, ________),
  (________, ________)
)


```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.compose import ColumnTransformer, make_column_transformer

preprocessor = ColumnTransformer([
    ('num', num_pipe, num_cols),
    ('cat', cat_pipe, cat_cols)
])
preprocessor

# preprocessor = make_column_transformer(
#     (num_pipe, num_cols),
#     (cat_pipe, cat_cols)
# )
# preprocessor

preprocessor.set_output(transform="pandas")
X_train_transformed = preprocessor.fit_transform(X_train)
X_train_transformed.head()
```

## Create a pipeline combining your preprocessor with a decision tree model and save it in a variable called `dt_pipe`. {#t-64kh}

### Hint

```
from sklearn.tree import ______________

dt_pipe = _____________(_______________,
                        _______________())
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.tree import DecisionTreeClassifier

dt_pipe = Pipeline([
    ('preprocessor', preprocessor),
    ('tree', DecisionTreeClassifier())
])
dt_pipe

# dt_pipe = make_pipeline(
#     preprocessor,
#     DecisionTreeClassifier()
# )
# dt_pipe
```

## Use a grid search to tune the pipeline {#t-c0zj .bonus}

### Hint

```
from sklearn.________ import GridSearchCV


param_grid = {
   ____________________:__________,
   ... # your choice of hyperparameter options
}


dt_search = GridSearchCV(________,
                         ________,
                         ...)

dt_search.fit(X_train, y_train)
```

### Starter

```python
# Your code here
```

### Solution

```python
from numpy import arange
from sklearn.model_selection import GridSearchCV

param_grid = {
    'tree__max_depth': range(2, 14)
}

# param_grid = {
#     'decisiontreeclassifier__max_depth': range(2, 7),
#     'columntransformer__pipeline-2__simpleimputer__strategy': ['most_frequent', 'constant']
# }

search = GridSearchCV(
    dt_pipe,
    param_grid,
    n_jobs=-1,
    verbose=1,
    scoring = 'accuracy',
    return_train_score = True
)
search.fit(X_train, y_train)

search.best_params_
```

## Get the training and testing accuracy of the tuned model {#t-8wix .bonus}

### Hint

Sklearn's grid search will fit the tuned model for us during the `search.fit()` step. Once it has found the optimal hyperparameter configuration, it will then fit a new model to the whole training data using those optimal settings. To predict with that optimized model we can run `.predict()` with the search object e.g. `train_pred = search.predict(X_train)`

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.model_selection import ValidationCurveDisplay

ValidationCurveDisplay.from_estimator(
    estimator= dt_pipe,
    X= X_train, 
    y=y_train,
    param_name='tree__max_depth',
    param_range=range(2, 14),
    scoring="accuracy",
    cv=5
);

train_scores = search.cv_results_['mean_train_score']
test_scores = search.cv_results_['mean_test_score']

train_scores

test_scores
```
