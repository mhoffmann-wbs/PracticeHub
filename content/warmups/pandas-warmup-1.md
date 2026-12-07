---
id: pandas-warmup-1
title: "Pandas 1: Iterables refresher"
courses: [data-analytics, data-science]
topics: [python, pandas]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: pandas
series: pandas-warmups
order: 1
---

## Create a list with the numbers `1`, `2`, `3`, `4`, and `5` in it and save it in a variable called `my_list` {#t-0lks}

### Hint

Lists are written by placing items between square brackets with the items separated by commas.

For instance, `['item_1', 'item_2', 'item_3']`

### Starter

```python
# Your code here
```

## Select the last item from your list from the previous step using indexing {#t-ma9b}

### Hint

You can grab specific items from lists using their index: the position the item has in the list. You do this by putting the index in brackets right after the list. (Remember indexes start at 0!)

For instance, `[10, 14, 72, 34][1]` will return `14` because this is the second item in the list being indexed.

### Starter

```python
# Your code here
```

## Take a slice of your list, grabbing the last 3 items {#t-15rk}

### Hint

You can grab several items from a list at once using slices. Here you provide a start and end index and it will return all the items between. You can do this by again putting the index in brackets, but now you put a colon between the start and end index. The slice will include the element corresponding with the start index but exclude the item corresponding with the end index. (Remember indexes start at 0!)

For instance, `["hello", "my", "name", "is", "Bob"][2:4]` will return `["name", "is"]`

### Starter

```python
# Your code here
```

## Create a dictionary where the keys are the strings `'dictionary'`, `'list'`, and `'string'` and the values are numbers from 1-5 representing how comfortable you feel coding with each data type. Save it to a variable called `comfort_levels` {#t-fpnr}

### Hint

Dictionaries are made up of key-value pairs. In this case the keys are the strings and the values paired with them are your ratings. See an example of the syntax below:

```
my_dict = {key: value, key: value, key: value}
```

### Starter

```python
# Your code here
```

## Add together your ratings for lists and dictionaries by using the keys to access the values in the dictionary {#t-rusc}

### Hint

You can access a value in the dictionary by using the key that corresponds with it.

For instance:
```
my_dict = {'pandas':'has its own data types'}
print(my_dict['pandas'])
```
will print "has its own data types"

### Starter

```python
# Your code here
```

## Write a loop that adds up all your confidence ratings. Then print the total {#t-numh .bonus}

##### Hint 1:

A for loop will iterate through all the items in a collection. When the collection is a dictionary, the "iterative variable" will store the keys as it loops through

You can add to an existing variable with `+=`. For instance,
```
x = 10
x += 1
print(x)
```
will print `11`

##### Hint 2: Example of looping through a dictionary

Here is an example of the syntax for looping through a dictionary:
```
for key in my_dictionary:
  print(my_dictionary[key])
```
This code will print all the ***values*** stored in the dictionary

### Starter

```python
# Your code here
```
