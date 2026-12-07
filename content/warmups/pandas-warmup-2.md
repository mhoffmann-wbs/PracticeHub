---
id: pandas-warmup-2
title: "Pandas 2: Indexing data frames"
courses: [data-analytics, data-science]
topics: [python, pandas]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: pandas
series: pandas-warmups
order: 2
packages: [pandas]
---

## Turn the following dictionary into a pandas data frame and save it to a variable called `employees_df` {#t-hwow}

### Hint

You can use `pd.DataFrame()` to create data frames out of other data types that fit the tabluar shape.

(Remember you'll have to import pandas first!)

### Starter

```python
data = {
    'Name': ['Alice', 'Bob', 'Claire', 'David', 'Emma'],
    'Age': [25, 30, 22, 28, 35],
    'Salary': [50000, 60000, 45000, 70000, 80000],
    'Contract': ['probation', 'unlimited', '6 months', '3 years', 'unlimited']
}

# Your code here
```

## Grab the `'Salary'` column and store it in a variable called `salary_series`. Do this *without* using `.loc` or `.iloc` {#t-0xxj}

### Hint

You can grab a column of a data frame similarly to how you would if it were a dictionary: `df['columns_name']`

### Starter

```python
# Your code here
```

## Use the describe method to get summary statistics about `salary_series` {#t-npga}

### Hint

`.describe()` will give you summary statistics about numerical series or data frames.

Methods come after the variable with the syntax `variable.method()`

### Starter

```python
# Your code here
```

## Make the `Name` column the index of the employees data frame {#t-22nt}

### Hint

You can use `df.set_index('column_name')` to make one of the columns the index. (Remember this won't automatically save!)

### Starter

```python
# Your code here
```

## Now that the name is the index, use `.loc` to access Alice's salary {#t-z5ku}

### Hint

`df.loc[rows, columns]` will select that subset of rows and columns from the data frame

### Starter

```python
# Your code here
```

## Use `.loc` to create a new data frame with just Alice and Emma and just their salaries and contracts and assign it to a variable called `new_df` {#t-y5l7 .bonus}

### Hint

`df.loc[rows, columns]` will select that subset of rows and columns from the data frame

### Starter

```python
# Your code here
```
