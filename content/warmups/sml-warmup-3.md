---
id: sml-warmup-3
title: "SML 3: Cross-validation"
courses: [data-science]
topics: [machine-learning, supervised-learning, cross-validation]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: titanic
set: supervised-ml
series: sml-warmups
order: 3
packages: [pandas, scikit-learn]
---

### Setup

```python
import pandas as pd

url = "/data/titanic.csv"
path = url

to_drop = ['PassengerId', 'Name', 'Sex', 'Ticket', 'Cabin', 'Embarked']
data = pd.read_csv(path).drop(columns=to_drop)

X = data.copy()
y = X.pop('Survived')
```

## Perform a train-test split, setting aside 20% of the data for testing {#t-txv5}

### Hint

Find the documentation [here](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.train_test_split.html)
```
from sklearn.____________ import ________________
X_train, X_test, y_train, y_test = train_test_split(________________)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(X, y, 
                                                    test_size=0.2, 
                                                    random_state=42, 
                                                   #stratify=y
                                                    )

y_train.value_counts(normalize=True), y_test.value_counts(normalize=True)
```

## Import and initialize an imputer and a decision tree classifier {#t-ouj9}

### Hint

Google "sklearn simple imputer" and "sklearn decision tree classifier" to find the documentation. This will tell you where to import them from

```
from sklearn._______ import __________
from sklearn._______ import __________

imputer = _________
tree = ______________
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.impute import SimpleImputer
from sklearn.tree import DecisionTreeClassifier

imputer = SimpleImputer()
tree = DecisionTreeClassifier()
```

## Create a pipeline containing both your imputer and your model {#t-m4lr}

### Hint

Google "sklearn make pipeline" to find the documentation
```
pipe = ____________(________,
                    ________)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.pipeline import Pipeline, make_pipeline


pipe = Pipeline([
    ('imputer', SimpleImputer()),
    ('tree', DecisionTreeClassifier(random_state=42))
])
pipe

#pipe = make_pipeline(
 #   SimpleImputer(),
 #   DecisionTreeClassifier()
#)
```

## Create a parameter grid that will try 'mean' and 'median' for the imputation strategy and 1-10 for the max depth of the decision tree. {#t-c8h7}

### Hint

A parameter grid is a dictionary. The keys say where the parameter is in the pipeline while the values provide a list or range of options for the algorithm to try out during the cross validation search.

The code for this looks something like the following:
```
param_grid = {
  'transformer__parameter': [option1, option2],
  'model__parameter': range(lowest, highest)
}
```
You would replace "transformer" with a specific transformer like `simpleimputer`,  "parameter" with specific parameters like `max_depth`, and so on. In each case, we have some part of the pipeline, then two underscores __, and then the name of parameter we want to try different values of.

### Starter

```python
# Your code here
```

### Solution

```python
pipe.get_params()

# 2 X imputers X 10 max_depth = 20$ total model combinations are being tested.
param_grid = {
    'imputer__strategy': ['median', 'mean'],
    'tree__max_depth': range(1, 11)
}
```

## Initialize a cross validation grid search with your pipeline and parameter grid. Then run the search to find the optimal configuration of hyperparameters {#t-x6gx}

### Hint

Find the documentation [here](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.GridSearchCV.html)
Once we've initialized the search, running `search.fit()` with the training data will perform the search, trying out all the combinations of parameters in the grid and scoring them with cross validation.
```
from sklearn._______ import GridSearchCV

search = ________(estimator=______,
                  param_grid=______,
                  cv=5,
                  scoring='accuracy',
                  verbose=1)

search.___(______, _______)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.model_selection import GridSearchCV

search = GridSearchCV(
    pipe,
    param_grid,
    scoring='accuracy',
    cv=5,
    verbose=1,
    n_jobs= -1
)

search.fit(X_train, y_train)
```

## Use one of the search's attributes to see what the optimal hyperparameter combination was {#t-dkjq .bonus}

### Hint

Find the documentation [here](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.GridSearchCV.html)

Look in the Attributes section of the documentation for an attribute that stores the best parameter configuration. Then run something like `search.attribute` to display that information

### Starter

```python
# Your code here
```

### Solution

```python
search.best_params_, search.best_score_, search.best_estimator_
```

## Get the training and testing accuracy of a decision tree fit with the optimal hyperparameters {#t-2j1b .bonus}

### Hint

Sklearn's grid search will actually fit this model for us during the `search.fit()` step. Once it has found the optimal hyperparameter configuration, it will then fit a new model to the whole training data using those optimal settings. To predict with that optimized model we can run `.predict()` with the search object e.g. `train_pred = search.predict(X_train)`

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.metrics import accuracy_score

train_preds = search.predict(X_train)
train_acc = accuracy_score(y_train, train_preds)

test_preds = search.predict(X_test)
test_acc = accuracy_score(y_test, test_preds)

print(f'Train Acc: {train_acc}, Test Acc: {test_acc}')

# The .score() method uses the 'best_estimator_' by default
print(f"Training Accuracy: {search.score(X_train, y_train)}")
print(f"Testing Accuracy: {search.score(X_test, y_test)}")

pd.DataFrame(search.cv_results_).sort_values(by='rank_test_score')

y_test.value_counts(), pd.Series(test_preds).value_counts()

#from sklearn.metrics import classification_report

#print(classification_report(y_true=y_test, y_pred=test_preds,
                      #target_names=['not survived', 'survived'] ))
```
