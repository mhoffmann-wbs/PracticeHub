---
id: pandas-warmup-3
title: "Pandas 3: Boolean indexing and debugging"
courses: [data-analytics, data-science]
topics: [python, pandas]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: pandas
series: pandas-warmups
order: 3
packages: [pandas]
---

### Setup

```python
import pandas as pd

data = {
    'Name': ['Alice', 'Bob', 'Claire', 'David', 'Emma'],
    'Age': [25, 30, 22, 28, 35],
    'Salary': [50000, 60000, 45000, 70000, 80000],
    'Contract': ['probation', 'unlimited', '6 months', '3 years', 'unlimited']
}

employees_df = pd.DataFrame(data)
```

## Select only the employees less than 30 years old {#t-z766}

### Hint

Place a conditional inside the brackets of a .loc to filter the data frame down to only the data that matches those conditions.

For instance `df.loc[df['col']==1]` filters the data frame down to just rows where the column `'col'` has the value `1`

You can also write this more spread out:
```
mask = df['col'] == 1
filtered_df = df.loc[mask]
```

### Starter

```python
# Your code here
```

## Select the employees that have a salary between 50 and 70 thousand {#t-jzcd}

### Hint

The method `.between()` can be useful here

### Starter

```python
# Your code here
```

## Get the minimum, maximum, and average salary of employees older than 25 {#t-ld2f}

### Hint

Putting a `~` before a condition negates it. We can think of it as meaning "not."

### Starter

```python
# Your code here
```

## Select all the employees that are either over 30 years old OR are NOT paid over 50000 {#t-3y4h}

### Hint

To combine two boolean masks, put them each in parentheses and a pipe between them.

For instance: `(x > 10) | (X == 5)`

### Starter

```python
# Your code here
```

## Bug fix the code below (keeping the same overall approach) so that it prints each employee name {#t-5v55}

### Hint

There are 3 errors:

- After we run `.set_index()`, check if `employees_df` has saved those changes
- The variable `index` was never defined. Where did we define the variable we are trying to use?
- Functions like print require some extra symbols to work
- You may also run into problems if you try to set the index to 'Name' twice

### Starter

```python
employees_df.set_index('Name')
for x in employees_df.index:
  print index
```

## Interpret the code below to understand what it is supposed to do and then fix the bugs while keeping the same overall structure {#t-rarf .bonus}

### Starter

```python
employees_df.set_index('Name')
e = employees_df.loc[employees_df.nlargest(3, 'Salary'), 'Name']
for p in e:
    $=e.loc[p, 'Salary']
    c=e.loc[p, 'Contract']
    if c='unlimited':
        print("{p}, who is paid ${employees_df['Salary'],} has an unlimited contract.")
    else c~='unlimited':
        print("{p}, who is paid ${employees_df['Salary']}, does not have an unlimited contract.")
```
