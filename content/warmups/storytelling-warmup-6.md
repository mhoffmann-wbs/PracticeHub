---
id: storytelling-warmup-6
title: "Storytelling 6: Discounts and categories"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-quality
set: data-storytelling
series: storytelling-warmups
order: 6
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
orders_qu = import_csv(orders_url)
orders_qu['created_date'] = pd.to_datetime(orders_qu['created_date'])
products_cl = import_csv(products_url)
brands_cl = import_csv(brands_url)
```

## Create a new column in the orderlines data frame called `'revenue'` by multiplying quantity by unit price {#t-q0yl}

### Hint

`df[] = df[] * df[]`

### Starter

```python
# Your code here
```

## Incorporate the total revenue for each order into the orders data frame {#t-su69}

### Hint

First the orderlines data frame will need to be grouped by the order,

then it will need to be merged into the orders data frame

### Starter

```python
# Your code here
```

## Plot the monthly revenue of completed orders as a line plot {#t-3bkj}

### Hint

First filter down to completed orders,

then use `.resample.agg().plot()`

### Starter

```python
# Your code here
```

## Get the average price in the products table of items that contain the word "iPhone" in their name, but do *not* contain the word "case" in their description {#t-6e2c}

(Bonus: make the code not case-sensitive)

### Hint

`.str.contains()`

`(condition1) & ~(condition2)`

### Starter

```python
# Your code here
```

## Get the average price those products were *sold* at {#t-zslw}

(Bonus: Take the quantity into account in the averaging)

### Hint

1. First, join the orderlines with the products
2. Then filter to just iPhone-related non-case products
3. Then get the average unit price

To more easily incorporate the quantity, *don't* use an in-built `mean` function.

### Starter

```python
# Your code here
```

## Write a python function that takes as inputs a data frame, the name of a datetime column, and the name of a numerical column, and plots the daily average of the numerical column. {#t-01vu .bonus}

### Hint

```
def plot_daily(df, date_col, num_col):
  # use .resample() and .plot() to create the line

# Check the function works
plot_daily(orders_qu, 'created_date', 'total_paid')
plot_daily(orderlines_qu, 'date', 'unit_price')
```

### Starter

```python
# Your code here
```
