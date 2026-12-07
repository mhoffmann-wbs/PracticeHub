---
id: uml-warmup-2
title: "UML 2: K-means"
courses: [data-analytics, data-science]
topics: [machine-learning, unsupervised-learning, clustering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: food-ratings
set: unsupervised-ml
series: uml-warmups
order: 2
packages: [pandas]
---

### Setup

```python
import pandas as pd

sheet_id = '185k1MNCvigiJoCELPJA0IU0BAoD8lTkrRDASwbdZJfE'
sheet_gid = "0"
url = "/data/food-ratings.csv"
foods_df = pd.read_csv(url, index_col="student").drop(columns='age')
foods_df
```

## Import the K-Means model and initialize it with a random state and number of clusters {#t-tj3m}

### Hint

Take a look at the documentation [here](https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html)

At the very top it says `class sklearn.cluster.KMeans(`... This is kind of like a file path telling us where to find the model in the library. So to import it we run `from sklearn.cluster import KMeans`.

To initialize the model we call it like a function with parameters and assign the result to a variable: `model = KMeans(param = _____, param = _____)` You can look at the documentation to find what the names are for the parameters that we have to use to initialize it with a random state and number of clusters.

### Starter

```python
# Your code here
```

## Fit the model to the food data imported above {#t-h0ci}

### Hint

Fit the model to the data using the `.fit()` method

### Starter

```python
# Your code here
```

## Extract the cluster assignments from the model and add them as a new column to `foods_df` {#t-1k9d}

### Hint

Extract a list of cluster assignments from the model using `model.labels_`

### Starter

```python
# Your code here
```

## Sort the data frame by the cluster assignments to more easily see the groupings {#t-8ds3}

### Hint

`df.sort_values()`

### Starter

```python
# Your code here
```

## Try it again with a different number of clusters {#t-pkp4 .bonus}

### Hint

Simply adjust the `n_clusters` parameter when initializing and rerun the code you wrote before

### Starter

```python
# Your code here
```
