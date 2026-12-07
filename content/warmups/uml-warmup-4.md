---
id: uml-warmup-4
title: "UML 4: PCA"
courses: [data-analytics, data-science]
topics: [machine-learning, unsupervised-learning, clustering, dimensionality-reduction, scaling]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: food-preferences
set: unsupervised-ml
series: uml-warmups
order: 4
packages: [pandas]
---

### Setup

```python
import pandas as pd

sheet_id = "1gYXqOBLEYIr99YmKGq2nIvK3CJmoWzsvwfwR9adfo2w"
sheet_gid = "18136796"
url = "/data/food-preferences.csv"
foods_df = pd.read_csv(url, index_col="student")
foods_df
```

## Scale the Data {#t-f0m3}

### Hint

```
scaler = _____________()
scaled_data = scaler.____________(data)
```

### Starter

```python
# Your code here
```

## Use PCA to reduce the scaled data's dimensionality, keeping at least 95% of the original variance {#t-dgzp}

### Hint

```
_______ = ____(____________=0.95)
denoised_data = _______.fit_transform(data)
```

### Starter

```python
# Your code here
```

## Cluster the data with K-Means {#t-91b9}

### Hint

```
model = _________(n_clusters=____)
model.fit(data)
```

### Starter

```python
# Your code here
```

## Add the cluster labels to the data frame and sort it to see the different clusters {#t-cce4}

### Hint

Extract a list of cluster assignments from the model using `model.labels_`

`df.sort_values()`

### Starter

```python
# Your code here
```
