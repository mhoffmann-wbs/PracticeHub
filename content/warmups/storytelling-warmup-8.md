---
id: storytelling-warmup-8
title: "Storytelling 8: Plotting recap"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-quality
set: data-storytelling
series: storytelling-warmups
order: 8
packages: [pandas, seaborn]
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

# Importing csvs and correcting data types
orderlines_qu = import_csv(orderlines_url)
orderlines_qu['date'] = pd.to_datetime(orderlines_qu['date'])
orders_qu = import_csv(orders_url)
orders_qu['created_date'] = pd.to_datetime(orders_qu['created_date'])
products_cl = import_csv(products_url)
brands_cl = import_csv(brands_url)

# Incorporating additional information into orderlines data frame
orderlines_qu['short'] = orderlines_qu['sku'].str[:3]
orderlines_expanded = (
    orderlines_qu
    .merge(products_cl, on='sku')
    .merge(brands_cl, on='short')
    .rename(columns={'long': 'brand'})
    .drop(columns=['short'])
)
# Creating composite columns
orderlines_expanded['revenue'] = (
    orderlines_expanded['unit_price'] * orderlines_expanded['product_quantity']
)
orderlines_expanded['discount'] = (
    orderlines_expanded['price'] - orderlines_expanded['unit_price']
)
orderlines_expanded['total_discount'] = (
    orderlines_expanded['discount'] * orderlines_expanded['product_quantity']
)
orderlines_expanded['percentage_discount'] = (
    100 * orderlines_expanded['discount'] / orderlines_expanded['price']
)
```

## Import Seaborn and use a scatterplot to see if revenue and total discount are correlated {#t-vzhs}

### Hint

No need to do any work in pandas, just jump right into `sns.relplot()`

### Starter

```python
# Your code here
```

## Use Seaborn to plot the total discounted each month as a line plot {#t-3fud}

### Hint

```
monthly_discount = df.resample().agg()
sns._______(data=monthly_discount,
            ...
)
```

### Starter

```python
# Your code here
```

## Use seaborn to plot a scatterplot visualizing the relationship between the total quantity sold and the average percentage discount for each product {#t-q2q1}

(To simplify this exercise, you don't need to take into account `'product_quantity'` in the average discount percentage)

### Hint

```
aggs = df.groupby(___).agg({__:__, __:__})
sns._______(data=aggs,
            ...
)
```

### Starter

```python
# Your code here
```

## Use Seaborn to plot the quantity of iPhone cases sold as a line plot {#t-5nth}

### Hint

You'll have to use string methods with `.str` to filter the data frame, then `.resample().agg()` to aggregate and then `sns.relplot()` to plot the results

### Starter

```python
# Your code here
```

## Write a Python function that takes in a data frame and the name of a numerical column and returns a mask that could be used to select outlier rows {#t-2co7}

Hint 1 reminds you what the rule is in statistics for determining if data is an outlier and well as the pandas function necessary to get the required numbers

Hint 2 gives further guidance on how to complete the function

##### Hint 1:

The rule for whether data is an outlier is based on the interquartile range. If the data is 1.5 times the interquartile range outside the interquartile range it is considered an outlier. In other words:

`q1 - (1.5 * iqr) < not_outlier < q3 + (1.5 * iqr)`

If you don't remember what the interquartile range is, feel free to Google it.

To get the quartiles with pandas, you can use the method `pd.Series.quantile()` For instance: `q1 = df[].quantile(0.25)`

##### Hint 2:

You will have to calculate the 1st and 3rd quartiles, then get the interquartile range, and use it to create two boolean masks. Then combine those masks and return them as one composite mask

```
def outliers_filter(df, num_col):
  q1 = df[num_col].quantile(0.25)
  ...
  return outlier_mask
```

### Starter

```python
# Your code here
```

## Use Seaborn to plot the average percentage discount and total number of orders daily. Plot them in separate plots, one above the other {#t-1dmm .bonus}

To simplify things, don't bother weighting the average percentage discount according to the quantity

### Hint

These will need to be separate line plots since we are plotting different variables. You cannot use `col=` or `row=` because these parameters just segment the data, each plot still plots the same variables

```
daily_aggs = df.resample().agg()
sns.relplot(...)
sns.relplot(...)
```

#### Demo: How to overlay two lines with different y axes (this will be shown during solutions)

### Starter

```python
# Instructor's code here
```
