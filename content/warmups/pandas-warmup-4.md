---
id: pandas-warmup-4
title: "Pandas 4: Updating and string methods"
courses: [data-analytics, data-science]
topics: [python, pandas]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: pandas
series: pandas-warmups
order: 4
packages: [pandas]
---

### Setup

```python
import pandas as pd

data = {
    'Name': ['alice', 'bob', 'claire', 'david', 'emma'],
    'Age': [25, 30, 22, 28, 35],
    'Salary': ['$50000', '60,000', 45000, '70000€', 80000],
    'Contract': ['probation', 'unlimited', '6 months', '3 years', 'unlimited']
}

employees_df = pd.DataFrame(data)
```

## Change Bob's age to 45 {#t-t1yj}

### Hint

We can access specific cells either by using their index or by using conditionals inside `.loc`

### Starter

```python
# Your code here
```

## Update the names in the dataframe to include the following last names {#t-fowe}

'alice' -> 'alice evans'

'bob' -> 'bob smith'

'claire' -> 'claire scott'

'david' -> 'david wolpert'

'emma' -> 'emma wilson'

### Hint

The `.replace()` method can take in a dictionary that maps these first names to full names

### Starter

```python
# Your code here
```

## Change the names to title case (first letter of both names is capitalized) {#t-eovb}

### Hint

We will need to use the string accessor (`.str`) in order to use string methods like `.title()` on entire series

### Starter

```python
# Your code here
```

## Create two new columns, one with the first name and one with the last name {#t-et9e}

### Hint

The string method `.split()` can split a longer string into a list of smaller strings, splitting along spaces.

We'll need to use the string accessor again in order to index specific elements from these lists.

### Starter

```python
# Your code here
```

## Change the salary column to be stored as a number (this will require more than 1 step) {#t-ofmx .bonus}

##### Hint 1:

`pd.to_numeric()` will allow us to convert the data type of the column once there are no more special characters in it.

##### Hint 2:

The string method `.replace()` can edit strings by replacing certain characters with other characters (including the option of replacing them with an empty string, effectively deleting them).

### Starter

```python
# Your code here
```
