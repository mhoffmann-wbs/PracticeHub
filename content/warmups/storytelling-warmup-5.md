---
id: storytelling-warmup-5
title: "Storytelling 5: Quality and discounts"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-clean
set: data-storytelling
series: storytelling-warmups
order: 5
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

orderlines_cl = import_csv(orderlines_url)
orderlines_cl['date'] = pd.to_datetime(orderlines_cl['date'])
orders_cl = import_csv(orders_url)
orders_cl['created_date'] = pd.to_datetime(orders_cl['created_date'])
products_cl = import_csv(products_url)
brands_cl = import_csv(brands_url)
```

## How many different orders are in the orderlines data frame? {#t-twbn}

### Hint

`.nunique()`

### Starter

```python
# Your code here
```

## How many orders are in *both* the orderlines and orders data frames {#t-rv3l}

### Hint

1. Get the sets of order ids in either table using `set()`
2. Look at the intersection of those sets with `&`
3. Use `len()` to get a count of how many orders there are in this intersection

### Starter

```python
# Your code here
```

## How many orders have more than 3 *different* products in them? {#t-bx6t}

### Hint

`.groupby(______).agg({______:'nunique'})`

Once you have the number of unique products for each order, there are several ways you can count up how many orders have more than 3

### Starter

```python
# Your code here
```

## In which quarter do we usually see the most items "sold"? {#t-6yhw}

(Bonus: only include completed orders)

### Hint

`.dt.quarter`

`.groupby().agg()`

To incorporate state, you will need to merge with the orders data frame

### Starter

```python
# Your code here
```

## Create a line plot visualizing the evolution of the total quantity of products being "sold" daily {#t-6mbx}

(Bonus: only plot completed orders)

### Hint

`.resample().agg().plot()`

To incorporate state, you will need to merge with the orders data frame

### Starter

```python
# Your code here
```

## Create a new column called 'revenue' in the orderlines data frame by multiplying the unit price by the quantity. Create another line plot visualizing the evolution of revenue over time {#t-csrv .bonus}

(Bonus: only plot completed orders)

### Hint

`df[] = df[] * df[]`

`.resample().agg().plot()`

To incorporate state, you will need to merge with the orders data frame

### Starter

```python
# Your code here
```
