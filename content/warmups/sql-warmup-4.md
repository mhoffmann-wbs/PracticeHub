---
id: sql-warmup-4
title: "SQL-4 warmup: nationalities per museum"
description: Museums with works from many nationalities, and the most varied one per country.
courses: [data-analytics, data-science]
topics: [sql]
authors: [mhoffmann-wbs]
dataset: museum
set: advanced-sql
series: sql-warmups
order: 4
---

Warm up for the day on window functions and stored routines. A temporary table can hold a result you need in both tasks: in the browser it lasts for one run, so create it again in every query that uses it.

## Three or more nationalities {#t-jikn}

Find all museums that house works from artists of three or more different nationalities. Show the museum's name and the number of nationalities.

### Hint

Join `museums`, `works` and `artists`, group by museum and count the distinct nationalities.

### Solution

```sql
SELECT m.`name`, COUNT(DISTINCT nationality) AS num_nationality
FROM museums m
JOIN works USING(museum_id)
JOIN artists USING(artist_id)
GROUP BY museum_id
HAVING num_nationality >= 3;
```

## Most varied museum per country {#t-ffk2}

Rank the museums of each country by the number of different nationalities in their collection, and find the museum with the most distinct nationalities in each country (among the museums of the first task). Show the country, the museum's name and the number of nationalities.

### Hint

`RANK() OVER (PARTITION BY country ORDER BY …)` numbers the museums within each country; keep rank 1.

### Solution

```sql
CREATE TEMPORARY TABLE nationalities_museum AS (
	SELECT
		m.country,
		m.`name`,
		COUNT(DISTINCT nationality) AS num_nationality,
		RANK() OVER (PARTITION BY m.country ORDER BY COUNT(DISTINCT nationality) DESC) AS rank_
	FROM museums m
	JOIN works USING(museum_id)
	JOIN artists USING(artist_id)
	GROUP BY museum_id
	HAVING num_nationality >= 3
);

SELECT country, `name`, num_nationality
FROM nationalities_museum
WHERE rank_ = 1;
```

### Alternative solution

```sql
-- with a CTE instead of a temporary table
WITH ranked AS (
	SELECT
		m.country,
		m.`name`,
		COUNT(DISTINCT nationality) AS num_nationality,
		RANK() OVER (PARTITION BY m.country ORDER BY COUNT(DISTINCT nationality) DESC) AS rank_
	FROM museums m
	JOIN works USING(museum_id)
	JOIN artists USING(artist_id)
	GROUP BY museum_id
	HAVING num_nationality >= 3
)
SELECT country, `name`, num_nationality FROM ranked WHERE rank_ = 1;
```
