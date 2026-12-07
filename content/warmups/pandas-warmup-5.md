---
id: pandas-warmup-5
title: "Pandas 5: Recap"
courses: [data-analytics, data-science]
topics: [python, pandas]
visibility: hidden
authors: [mhoffmann-wbs]
language: python
set: pandas
series: pandas-warmups
order: 5
packages: [pandas]
---

### Setup

```python
data = {
    'Name': ['Alice', 'Bob', 'Claire', 'David', 'Emma', 'Alice', 'David', 'Eva', 'Frank', 'Grace', 'Henry', 'Isabel', 'Jack', 'Katie', 'Liam', 'Mia', 'Nora', 'Oliver', 'Penny'],
    'Age': [25, 30, 22, 28, 29, 25, 28, 24, 33, 27, 29, 31, 23, 26, 32, 34, 30, 36, 28],
    'Department': ['IT', 'HR', 'Finance', 'IT', 'Marketing', 'HR', 'IT', 'Sales', 'Operations', 'Research', 'Engineering', 'Legal', 'Design', 'Customer Service', 'Product Management', 'Analytics', 'Quality Assurance', 'Human Resources', 'Customer Service'],
    'Gender': ['Female', 'Male', 'Female', 'Male', 'Female', 'Female', 'Male', 'Female', 'Male', 'Female', 'Male', 'Female', 'Male', 'Female', 'Male', 'Female', 'Female', 'Male', 'Female'],
    'Salary': ['$50000', '$60000', '$45000', '$70000', '$80000', '$52000', '$72000', '$48000', '$65000', '$55000', '$75000', '$90000', '$51000', '$62000', '$73000', '$85000', '$68000', '$78000', '$54000'],
    'Rating': [4.5, 3.8, 4.2, 4.0, 4.7, 4.3, 3.9, 4.1, 3.7, 4.4, 4.6, 3.5, 4.0, 4.2, 4.8, 4.3, 4.6, 4.1, 3.9],
    'Favorite Color': ['Blue', 'Red', 'Green', 'Yellow', 'Purple', 'Pink', 'Orange', 'Blue', 'Purple', 'Red', 'Purple', 'Yellow', 'Pink', 'Orange', 'Blue', 'Green', 'Red', 'Purple', 'Yellow']
    }
```

## Create a data frame with the data above and save it to a variable called `employees_df`. {#t-rifd}

### Hint

`pd.DataFrame()`

### Starter

```python
# Your code here
```

## Select Liam's salary *without* using a boolean mask {#t-3t7y}

### Hint

If you set a column as the index, you can use the values in the index with `.loc`

### Starter

```python
# Your code here
```

## Select just female employees whose favorite color is purple {#t-fwgy}

### Hint

You can place a condition inside of `df.loc[`condition`]` to filter a data frame

### Starter

```python
# Your code here
```

## Fix the following code to make the salary column numerical {#t-qp9j}

### Hint

You'll need need to do more that correct the syntax, there is an important step missing.

### Starter

```python
employees_df('Salary')=pd.to_numeric('Salary' erors='raise').
```

## Create a new data frame with just the highest paid employee from each department {#t-vrz5}

### Hint

`.groupby().agg()`

To get the rest of the employee information, you'll need to merge it in.

### Starter

```python
# Your code here
```

## Plot a count of the employees in each department, coloring the columns with the favorite color of that department's top paid employee {#t-e7nk .bonus}

### Hint

1. Use the data frame from the last exercise to get the colors for each department
2. Use `.value_counts()` to get the number of employees in each department
3. Merge in the favorite colors for each department to the counts
4. Use the merged data frame to get a list of the favorite colors in the same order as the departments are listed in the merged data frame
5. Use `df.plot.bar(x=______, y=_____, color=______)` to create a colored bar chart

### Starter

```python
# Your code here
```
