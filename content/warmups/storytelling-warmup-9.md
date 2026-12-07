---
id: storytelling-warmup-9
title: "Storytelling 9: Final warmup (draft)"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-quality
set: data-storytelling
series: storytelling-warmups
order: 9
packages: [pandas]
---

### Setup

```python
import pandas as pd

orders_url = "/data/orders.csv"
orderlines_url = "/data/orderlines.csv"
products_url = "/data/products.csv"
brands_url = "/data/brands.csv"

def import_csv(url):
  path = url
  return pd.read_csv(path)

orderlines_qu = import_csv(orderlines_url)
orderlines_qu['date'] = pd.to_datetime(orderlines_qu['date'])
orders_cl = import_csv(orders_url)
products_cl = import_csv(products_url)
brands_cl = import_csv(brands_url)
```

## Exercise 1: {#t-epql}

### Starter

```python
# Your code here
```

## Exercise 2: {#t-iu59}

### Starter

```python
# Your code here
```

## Exercise 3: {#t-nyqu}

### Starter

```python
# Your code here
```

## Exercise 4: {#t-9tre}

### Starter

```python
# Your code here
```

## Exercise 5: {#t-ylce}

### Starter

```python
# Your code here
```

## Bonus: {#t-0r47 .bonus}

### Starter

```python
# Your code here
```
