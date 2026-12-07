---
id: engineering-warmup-2
title: "Engineering 2: Relational databases"
courses: [data-analytics, data-science]
topics: [python, data-engineering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: data-engineering
series: engineering-warmups
order: 2
packages: [pandas]
---

### Setup

```python
#@title Answer the warmup questions about this hypothetical data frame
import pandas as pd
data_placeholder = ['data'] * 5
pd.DataFrame({
    'Product SKU': data_placeholder,
    'Product Weight': data_placeholder,
    'Product Quantity': data_placeholder,
    'Order Date': data_placeholder,
    'Shipping Address': data_placeholder,
    'Billing Address': data_placeholder,
    'Customer Email': data_placeholder,
    'Customer Username': data_placeholder,
})
```

## How many tables should the data frame be split into to turn it from a flatfile to a relational database? {#t-bzi8}

It might be helpful to draw out the schema to complete the rest of these exercises

### Hint

Relational databases will need separate tables for each different kind of entity being represented. They will also need additional bridge tables any time there is a many-to-many relationship between connected tables.

In the end a schema should be organized in a way that (at least nearly) eliminates redundant storage of any information that isn't a foreign key (i.e. IDs that refer to other tables can and should be repeated, but descriptive information like customer names, which aren't keys used to reference other tables, should not be repeated)

### Starter

```python
# Your answer here (as comments)
```

## What is the cardinality of the relationships between the tables you came up with for the previous exercise? (one-to-one, one-to-many, or many-to-many?) {#t-pvzf}

### Hint

Think about a single row in one of your tables, how many rows in the connected table can this single row connect/refer to? (For instance, thinking about the Gans example, how many rows in the flights table can a single row in the airports table refer to?) Then consider the same question in reverse (How many airports could a single flight refer to?).

### Starter

```python
# Your answer here (as comments)
```

## Where would the foreign keys need to be to connect those tables? {#t-prpe}

(For instance, to connect the weather and city tables in the Gans database we placed the city_id as a foreign key in the weather table)

### Hint

Since we cannot have a list of ids in a single row, the foreign key must always be in the table on the many side of a one-to-many relationship.

### Starter

```python
# Your answer here (as comments)
```
