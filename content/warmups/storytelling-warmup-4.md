---
id: storytelling-warmup-4
title: "Storytelling 4: Datetimes and data quality"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-clean
set: data-storytelling
series: storytelling-warmups
order: 4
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
orders_cl = import_csv(orders_url)
products_cl = import_csv(products_url)
brands_cl = import_csv(brands_url)
```

## Convert `orderlines_cl['date']` and `orders_cl['created_date']` to the correct data types {#t-fzg2}

### Hint

`pd.to_datetime()`

### Starter

```python
# Your code here
```

## Create a new column in the orderlines table with the day of the week (e.g. "Wednesday") {#t-0vx6}

### Hint

`.dt.day_name()`

### Starter

```python
# Your code here
```

## How many orders were completed between Oct 4th 2017 and Jan 3rd 2018? {#t-5m16}

### Hint

`.between('__-__-__', '__-__-__')`

Don't forget to filter to just completed orders!

### Starter

```python
# Your code here
```

## Are there any orders in the orderlines data frame that aren't in the orders data frame? What about orders in the orders data frame that arent in the orderlines data frame? {#t-ynq2}

### Hint

Compare the unique order ids

Consider using `set() - set()`

### Starter

```python
# Your code here
```

## Create a new column in the orders data frame with the total quantity of items in each order {#t-ucpm}

### Hint

You'll have to do a `.groupby()` to aggregate the quantities in the orderlines data frame and then merge those aggregates into the orders data frame.

### Starter

```python
# Your code here
```

## Plot how the average quantity per order evolved weekly over the snapshot in the orders data frame. (Bonus: include only completed orders) {#t-tvaq .bonus}

### Hint

Use resample with a weekly frequency string and average the new column you created in the previous exercise

`.resample(__, on=____).agg({___:___}).plot()`

### Starter

```python
# Your code here
```
