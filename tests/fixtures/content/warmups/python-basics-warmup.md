---
id: python-basics-warmup
title: Python basics warmup
description: A data frame, a mean and a plot.
courses: [data-science]
topics: [python]
language: python
dataset: grades
packages: [pandas, matplotlib]
---

Grades of five students.

### Setup

```python
import pandas as pd

grades = pd.read_csv("/data/grades.csv")
```

## Mean grade {#t-pm01 check=variable:mean_grade}

Store the mean of the column `grade` in `mean_grade`.

### Hint

`grades["grade"].mean()`

### Starter

```python
# Your code here
```

### Solution

```python
mean_grade = grades["grade"].mean()
```

## Best student {#t-pm02}

Store the name of the student with the best (lowest) grade in `best`.

### Solution

```python
best = grades.loc[grades["grade"].idxmin(), "name"]
```

### Check

```python
assert best == "Dia", "best should be the name of the student with the lowest grade."
```

## Plot {#t-pm03 .bonus}

Plot hours against grade.

### Solution

```python
grades.plot.scatter(x="hours", y="grade")
```
