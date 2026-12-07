---
id: sml-warmup-2
title: "SML 2: Decision trees"
courses: [data-science]
topics: [machine-learning, supervised-learning]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: titanic
set: supervised-ml
series: sml-warmups
order: 2
packages: [pandas, scikit-learn]
---

### Setup

```python
import pandas as pd

url = "/data/titanic.csv"
path = url

to_drop = ['PassengerId', 'Name', 'Sex', 'Ticket', 'Cabin', 'Embarked']
data = pd.read_csv(path).drop(columns=to_drop)
```

## Pop out the `'Survived'` column from the rest of the data and store it in a variable called `y`. Store the other features in a variable called `X` {#t-533v}

### Hint

```
y = _________.pop('Survived')
```

### Starter

```python
# Your code here
```

### Solution

```python
X = data.copy()
y = X.pop('Survived')
```

## Perform a train-test split, setting aside 20% of the data for testing {#t-c4af}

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

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=.2, random_state=42)
```

## Import the `SimpleImputer` and initialize it with the `strategy` `'median'` {#t-9w6j}

### Hint

Find the documentation [here](https://scikit-learn.org/stable/modules/generated/sklearn.impute.SimpleImputer.html)
```
from sklearn.________ import _______________
imputer = SimpleImputer(_____=_____)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.impute import SimpleImputer
imputer = SimpleImputer(strategy='median')
```

## Fit the imputer to the training data and then use it to fill the missing values in both the training and testing data {#t-6rym}

### Hint

`imputer.fit()`

`imputer.transform()`

### Starter

```python
# Your code here
```

### Solution

```python
X_train = imputer.fit_transform(X_train)
X_test = imputer.transform(X_test)
```

## Import and initialize the `DecisionTreeClassifier` and fit it to the training data. Then predict the labels for the testing data {#t-7qa9 .bonus}

Feel free to regularize the model for improved performance

### Hint

Find the documentation [here](https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeClassifier.html)
```
from sklearn._______ import DecisionTreeClassifier
model = ________________()
model.fit(_____, _____)
test_pred = model._______(X_test)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.tree import DecisionTreeClassifier
my_tree = DecisionTreeClassifier()

my_tree.fit(X_train, y_train)

test_pred = my_tree.predict(X_test)
train_pred = my_tree.predict(X_train)
```

## Score the testing accuracy of the decision tree {#t-wx40 .bonus}

### Hint

Find the documentation [here](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.accuracy_score.html)
```
from sklearn._______ import accuracy_score
accuracy_score(_______, _______)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.metrics import accuracy_score

accuracy_score(y_true = y_test,
               y_pred = test_pred)

X.duplicated().sum()
```
