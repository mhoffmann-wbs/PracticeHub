---
id: kmeans-food-preferences
title: K-means on food preferences
description: Scale the data, cluster it with K-means, and judge the clusters with inertia and the silhouette score.
courses: [data-science]
topics: [python, machine-learning, unsupervised-learning, clustering, scaling]
language: python
dataset: food-preferences
set: unsupervised-ml
series: uml-warmups
order: 3
packages: [pandas, scikit-learn, matplotlib, seaborn]
---

A class rated nine foods from 0 (not at all) to 10 (love it). Can K-means find groups of students with similar tastes?

The tasks build on each other, like the cells of a notebook: run them in order.

### Setup

```python
import pandas as pd
import seaborn as sns

foods_df = pd.read_csv("/data/food-preferences.csv", index_col="student")
foods_df
```

## Import a scaler and initialize it {#t-sc01}

K-means measures distances, so all columns should be on the same scale. Import `StandardScaler` from scikit-learn and create one called `scaler`.

### Hint

Google "sklearn StandardScaler" to find the scaler's documentation.

At the very top it says `class sklearn.______.______(`... This is kind of like a file path telling us where to find the model in the library. So to import it we run `from sklearn.______ import ______`.

To initialize the scaler we call it like a function and assign the result to a variable: `scaler = ______()`

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.preprocessing import StandardScaler

scaler = StandardScaler()
```

### Check

```python
from sklearn.preprocessing import StandardScaler

assert "scaler" in globals(), "Store your scaler in a variable called scaler."
assert isinstance(scaler, StandardScaler), f"scaler is a {type(scaler).__name__}: use StandardScaler() from sklearn.preprocessing."
```

## Scale the food data using your scaler {#t-sc02 check=variable:scaled_data}

Fit the scaler to `foods_df` and transform it in one go. Call the result `scaled_data`.

### Hint

`scaled_data = scaler.fit_transform(data)`

### Starter

```python
# Your code here
```

### Solution

```python
scaled_data = scaler.fit_transform(foods_df)
scaled_data
```

## Initialize a K-means model and fit it to the scaled data {#t-km03}

Create a `KMeans` model called `model` with 3 clusters and `random_state=42` (so everybody gets the same clusters), and fit it to `scaled_data`.

### Hint

```
model = _________(n_clusters=____, random_state=42)
model.fit(scaled_data)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.cluster import KMeans

model = KMeans(n_clusters=3, random_state=42)
model.fit(scaled_data)
```

### Check

```python
from sklearn.cluster import KMeans

assert "model" in globals(), "Store your model in a variable called model."
assert isinstance(model, KMeans), f"model is a {type(model).__name__}: use KMeans from sklearn.cluster."
assert model.n_clusters == 3, f"model has n_clusters={model.n_clusters}: use 3."
assert hasattr(model, "labels_"), "The model isn't fitted yet: call model.fit(scaled_data)."
```

## Add the cluster labels to the data and sort by them {#t-km04}

Extract the labels from the fitted model, add them to `foods_df` as a column `cluster`, and sort `foods_df` by that column to see the groups more easily.

### Hint

Extract a list of cluster assignments from the model using `model.labels_`.

`df.sort_values()` sorts a data frame; assign the result back to `foods_df`.

### Starter

```python
# Your code here
```

### Solution

```python
foods_df["cluster"] = model.labels_
foods_df = foods_df.sort_values("cluster")
foods_df
```

### Check

```python
assert "cluster" in foods_df.columns, "foods_df has no column cluster yet."
assert sorted(foods_df["cluster"]) == sorted(model.labels_), "The cluster column should hold model.labels_."
assert foods_df["cluster"].is_monotonic_increasing, "Sort foods_df by cluster (and assign the result back to foods_df)."
```

## Get the inertia and silhouette score of the results {#t-km05}

Store the model's inertia in `inertia` and its silhouette score in `sscore`.

### Hint

Check [the attributes section of the KMeans documentation](https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html) to see where you can get the model's labels and the inertia score.

Check [the silhouette score documentation](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.silhouette_score.html) to see where you need to import the function from and what you need to input into it:

```
from sklearn.________ import silhouette_score
sscore = silhouette_score(_____, ______)
```

### Starter

```python
# Your code here
```

### Solution

```python
from sklearn.metrics import silhouette_score

inertia = model.inertia_
sscore = silhouette_score(scaled_data, model.labels_)
print(inertia, sscore)
```

### Check

```python
from sklearn.metrics import silhouette_score

assert abs(inertia - model.inertia_) < 1e-6, "inertia should be the model's inertia_."
assert abs(sscore - silhouette_score(scaled_data, model.labels_)) < 1e-6, "sscore should be the silhouette score of scaled_data with the model's labels."
```

## Loop over k and score every model {#t-bn06 .bonus}

Write a loop that fits a K-means model for every k from 2 to 7 and collects the inertia and the silhouette score of each. Put the results in a data frame `scores_df` with the columns `k`, `inertia` and `sil_score`.

### Hint

```
k_scores = []
for k in range(2, 8):
    model = ___________
    model.fit(scaled_data)

    scores = {
      'k': k,
      'inertia': _________,
      'sil_score': __________________________
    }
    k_scores.append(scores)

scores_df = pd.DataFrame(k_scores)
```

### Starter

```python
# Your code here
```

### Solution

```python
k_scores = []
for k in range(2, 8):
    model_k = KMeans(n_clusters=k, random_state=42)
    model_k.fit(scaled_data)
    k_scores.append({"k": k, "inertia": model_k.inertia_, "sil_score": silhouette_score(scaled_data, model_k.labels_)})

scores_df = pd.DataFrame(k_scores)
scores_df
```

### Check

```python
assert set(scores_df.columns) >= {"k", "inertia", "sil_score"}, f"scores_df needs the columns k, inertia and sil_score; it has {list(scores_df.columns)}."
assert list(scores_df["k"]) == list(range(2, 8)), "scores_df should have one row for every k from 2 to 7."
```

## Plot the scores to decide on a number of clusters {#t-bn07 .bonus}

Draw both scores against k. Where does the inertia stop dropping fast (the "elbow")? Which k has the best silhouette score?

### Hint

```
sns.relplot(
    kind='line',
    data=scores_df,
    x='k',
    y='inertia'
)
```

```
sns.relplot(
    kind='line',
    data=scores_df,
    x='k',
    y='sil_score'
)
```

### Starter

```python
# Your code here
```

### Solution

```python
sns.relplot(kind="line", data=scores_df, x="k", y="inertia")
sns.relplot(kind="line", data=scores_df, x="k", y="sil_score")
```
