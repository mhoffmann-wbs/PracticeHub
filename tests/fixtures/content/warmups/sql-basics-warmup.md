---
id: sql-basics-warmup
title: SQL basics warmup
description: Counting, grouping and a temporary table.
courses: [data-analytics]
topics: [sql]
dataset: museum
series: sql-test-warmups
order: 1
---

Three short tasks on the museum database.

## Works per museum {#t-wm01}

How many works does each museum have? Show the museum's name and the number of works.

### Hint

Join `museums` and `works`, then `GROUP BY`.

### Starter

```sql
SELECT
```

### Solution

```sql
SELECT m.`name`, COUNT(*) AS works
FROM museums m
JOIN works w USING(museum_id)
GROUP BY m.museum_id;
```

## Cheap prints {#t-cp01}

The temporary table `cheap` holds the prices below 400. How many distinct works are in it?

### Setup

```sql
CREATE TEMPORARY TABLE cheap AS (SELECT * FROM product_prices WHERE sale_price < 400);
```

### Solution

```sql
SELECT COUNT(DISTINCT work_id) FROM cheap;
```

## Explore {#t-ex01}

Look around the tables and try a query of your own.
