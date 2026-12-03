---
id: sql-warmup-3
title: "SQL-3 warmup: CTEs and window functions"
description: Each painting's average sale price next to its museum's.
courses: [data-analytics, data-science]
topics: [sql]
authors: [mhoffmann-wbs]
dataset: museum
set: advanced-sql
series: sql-warmups
order: 3
---

Warm up for the day on CTEs and window functions.

## Paintings and their museum's average {#t-hu13 tolerance=0.5}

For every work in a museum, show its `work_id`, its name, its average sale price and the average sale price of all works in the same museum, for comparison. Rounding doesn't matter.

### Hint

You can join a CTE with another table: compute the museum averages in a CTE first. Or try window functions: `AVG(…) OVER (PARTITION BY …)`.

### Solution

```sql
WITH avg_price_museum AS (
	SELECT museum_id, ROUND(AVG(sale_price)) AS avg_museum_price
	FROM works
	JOIN product_prices USING(work_id)
	GROUP BY museum_id
)
SELECT
	work_id,
	`name`,
	ROUND(AVG(sale_price)) AS avg_painting_price,
	avg_museum_price
FROM works
JOIN product_prices USING(work_id)
JOIN avg_price_museum USING(museum_id)
GROUP BY work_id, museum_id;
```

### Alternative solution

```sql
-- using window functions
SELECT DISTINCT
	work_id,
	w.name,
	ROUND(AVG(sale_price) OVER (PARTITION BY work_id), 2) AS avg_painting_price,
	ROUND(AVG(sale_price) OVER (PARTITION BY museum_id), 2) AS avg_museum_price
FROM works w
JOIN product_prices pp USING(work_id)
WHERE museum_id IS NOT NULL; -- paintings in a museum only
```
