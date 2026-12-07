---
id: storytelling-warmup-7
title: "Storytelling 7: Categories and plotting"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-quality
set: data-storytelling
series: storytelling-warmups
order: 7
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

## Merge the brands and products data frames into the orderlines data frame {#t-crs3}

### Hint

`.merge()`

To merge in brands, you will need to match the short brand names with the first three letters of the sku using the string accessor (`.str`) and slices `[:]`

### Starter

```python
# Your code here
```

## Create a column called `'revenue'` in the orderlines data frame by multiplying the unit price by the quantity, and a column called `'percentage discount'` by comparing the price from the products table with the price in the orderlines table {#t-egy9}

### Hint

`df[] = df[] * df[]`

`df[] = 100 * (df[] - df[]) / df[]`

### Starter

```python
# Your code here
```

## Get the top 10 brands with the most revenue {#t-2dv0}

### Hint

`.groupby().agg().nlargest()`

### Starter

```python
# Your code here
```

## Plot the monthly revenue from apple products {#t-h6cn}

### Hint

`.loc[].resample().agg().plot()`

### Starter

```python
# Your code here
```

## Plot the average monthly discount of apple products (ignore the product quantity) {#t-r8ua}

### Hint

`.loc[].resample().agg().plot`

### Starter

```python
# Your code here
```

## Repeat the previous exercise, taking quantity into account (orderlines with a quantity of 2 should have twice the weight in the average) {#t-pvjq .bonus}

##### Hints 1 and 2:

The `.agg()` will not use `'mean'`

Remember how we got the average unit price by dividing the total revenue by the total quantity. We can do something similar here although it is less intuitive with percentages.

##### Hints 3 and 4:

Create a new column mutliplying the percentage discount by the quantity.

Resample with two aggregations, then create a new column combining their results and plot the new column

### Starter

```python
# Your code here
```

## Turn the code from the bonus exercise into a function that can take the quantity into account for any time you want to plot an average over time {#t-j66p .bonus}

### Starter

```python
# Your code here
```
