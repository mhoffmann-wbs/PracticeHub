---
id: storytelling-warmup-2
title: "Storytelling 2: Exploration and cleaning"
courses: [data-analytics, data-science]
topics: [python, pandas, data-visualization]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
dataset: eniac-raw
set: data-storytelling
series: storytelling-warmups
order: 2
packages: [pandas]
---

### Setup

```python
import pandas as pd
# orderlines.csv
url = "/data/orderlines.csv"
path = url
orderlines_df = pd.read_csv(path)
```

## Create a function based on the code above that takes in the path of a CSV file and returns a data frame. Then use that function to import the 3 other data frames using the paths below, saving them to variables named `orders_df`, `products_df`, and `brands_df` respectively. {#t-fr5g}

### Hint

```
def function_name(input):
  #do something with the input
  return output
```

### Starter

```python
orders_path = "/data/orders.csv"
products_path = "/data/products.csv"
brands_path = "/data/brands.csv"
# Your code here
```

## Get a count of how many orders are in each state {#t-bi76}

### Hint

`.value_counts()`

### Starter

```python
# Your code here
```

## Check the data types of the products data frame {#t-a5kl}

### Hint

`.info()`

### Starter

```python
# Your code here
```

## Why can't the price column in the products data frame be converted to a numerical data type? {#t-65sm}

### Hint

`pd.to_numeric()`

### Starter

```python
# Your code here
```

## How many rows have prices with more than 1 period in them? What percentage is this of the total data frame? (Careful of regex!) {#t-44xe}

### Hint

`.str.count()`

`'.'` is a special character in regex which is a wild card. A count of `'.'` will be a count of the total characters in the string. To count actual periods, you need to use a backslash to turn it back into a normal character: `'\.'`

### Starter

```python
# Your code here
```

## Create a new column in the products data frame called `"corrupted"` and set it to `False` for all rows. Select rows where the price has more than 1 period in it and set the corrupted column for those rows to equal `True`. {#t-25tm .bonus}

### Hint

Create a new column and assign it a constant value with the following syntax: `df['new_column'] = constant_value_for_all_rows`

You can alter a columns value under specific conditions with the following syntax: `df.loc[boolean_mask, 'column_to_alter'] = new_value`

### Starter

```python
# Your code here
```
