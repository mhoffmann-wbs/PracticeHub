---
id: sql-warmup-2
title: "SQL-2 warmup: aggregates and subqueries"
description: Average sale prices, and the Baroque paintings sold below them.
courses: [data-analytics, data-science]
topics: [sql]
authors: [mhoffmann-wbs]
dataset: museum
set: advanced-sql
series: sql-warmups
order: 2
---

Warm up for the day on maths functions and CTEs. Write each query in the editor, run it, then check it against the reference solution.

## Average sale price {#t-80rv}

What is the average sales price of paintings?

### Hint

`AVG()` over the `sale_price` column of `product_prices`.

### Solution

```sql
SELECT AVG(sale_price)
FROM product_prices;
```

## Baroque paintings below average {#t-9uic}

Which Baroque paintings were ever sold below this average price? Show each painting's name once.

### Hint

Join `works` and `product_prices` on `work_id`. Use the average from the first task, or compute it in a subquery.

### Solution

```sql
SELECT DISTINCT `name`
FROM works
JOIN product_prices USING(work_id)
WHERE style = 'Baroque'
	AND sale_price < (SELECT AVG(sale_price) FROM product_prices);
```

### Alternative solution

```sql
-- with the average from the first task (413.60)
SELECT DISTINCT `name`
FROM works
JOIN product_prices USING(work_id)
WHERE style = 'Baroque' AND sale_price < 413.5962;
```
