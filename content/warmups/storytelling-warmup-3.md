---
id: storytelling-warmup-3
title: "Storytelling 3: Cleaning and groupby"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-raw
set: data-storytelling
series: storytelling-warmups
order: 3
packages: [pandas]
---

### Setup

```python
import pandas as pd

def import_csv(url):
  path = url
  return pd.read_csv(path)

orderlines_url = "/data/orderlines.csv"
orders_url = "/data/orders.csv"
products_url = "/data/products.csv"
brands_url = "/data/brands.csv"

orderlines_df = import_csv(orderlines_url)
orders_df = import_csv(orders_url)
product_df = import_csv(products_url)
brands_df = import_csv(brands_url)
```

## Convert the date column in the orderlines table into a datetime {#t-jkx5}

### Starter

```python
# Your code here
```

## Use `.loc` to filter the orderlines data frame down to just rows where the `unit_price` does not have multiple periods. Then convert the column to numeric {#t-rt0u}

### Hint

`df = df.loc[~(______)]`

`pd.to_numeric()`

### Starter

```python
# Your code here
```

## Calculate the difference between the maximum and minimum `unit_price` {#t-rapu}

### Hint

`.max()`

`.min()`

### Starter

```python
# Your code here
```

## Get the total quantity of items grouped by the order and save it in a data frame called `order_quantities` {#t-smzs}

### Hint

`.groupby().agg({})`

### Starter

```python
# Your code here
```

## merge `order_quantities` with `orders_df` {#t-mpks}

### Hint

```
df.merge(df2,
         left_on=_____,
         right_on=_____,
         how=_____)
```

### Starter

```python
# Your code here
```

## Get the total quantity of items in each state (shopping basket, completed, etc.) {#t-lfl5 .bonus}

### Hint

`.groupby()`

### Starter

```python
# Your code here
```
