---
id: engineering-warmup-1
title: "Engineering 1: Loops and iterables"
courses: [data-analytics, data-science]
topics: [python, data-engineering]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: data-engineering
series: engineering-warmups
order: 1
---

### Setup

```python
complex_data_object = {'SQL':['Subqueries', 'CTEs', 'Temporary Tables', 'Window Functions', 'Stored Views', 'Stored Procedures', 'Stored Functions'], 'Python':['Data Types', 'Conditionals', 'Loops', {'Pandas':['Dataframes', '.loc[]', 'Boolean Masks', '.groupby().agg()']}, {'Seaborn':['Catplot', 'Displot', 'Relplot']}]}
```

## Use keys and indexes to locate the string `'Loops'` in the `complex_data_object` variable {#t-lnmd}

### Hint

Access elements of dictionaries using their keys:
```
dictionary = {'key':'value'}
dictionary['key'] #returns 'value'
```

Access elements of lists using their indexes:
```
example_list = ['item1', 'item2', 'item3']
example_list[1] #returns 'item2' (remmeber indexes start at 0!)
```

### Starter

```python
# Your code here
```

## Use keys and indexes to locate the string `'Boolean Masks'` in the `complex_data_object` variable {#t-gn1x}

### Starter

```python
# Your code here
```

## Loop through all the SQL skills in the `complex_data_object`, printing each one {#t-15bl}

### Hint

You can loop through lists easily with for loops:
```
for item in list:
  print(item)
```

### Starter

```python
# Your code here
```

## Write a loop that prints the names of all the python libraries you've worked with (pandas and seaborn), without explicitly providing the indexes for them. (They can print as dictionaries, e.g. `{'Pandas': ['Dataframes ...`) {#t-zp5n}

### Hint

`type(variable)` will return the data type of the variable. If it is a dictionary, it will return `dict`

Use a conditional inside a loop to ask a question of each element:
```
for item in list:
  if item == desired_item
    print(item)
```

### Starter

```python
# Your code here
```

## Write a function that takes as an argument a list and prints each item in the list. Then run the function with the Pandas skills as an input {#t-rx4l}

### Hint

To create a function, write code like this:

```
# defining the function
def function_name(input):
  # some code you want to execute when the function is called

# calling the function
function_name(some_input)
```

### Starter

```python
# Your code here
```
