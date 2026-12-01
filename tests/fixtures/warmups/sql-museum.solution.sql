/* SQL Interview prep warm up exercises */
# NOTE: WARMUP  DAYS LINE UP WITH SHORT COURSE
-- SQL-1 Warmup: SQL recap - math
-- [They haven’t downloaded and imported the database yet]

-- SQL-2 Warmup: math - CTEs, etc.:
-- 1. What is the average sales price of paintings?
-- 2. Which Baroque paintings were ever sold below this average price?

-- 1. 
SELECT AVG(sale_price)
FROM product_prices;

-- 2. we need the results from the first query to be able to do this
-- avg_price = 413.60
SELECT 
	DISTINCT `name`
FROM works
JOIN product_prices USING(work_id)
WHERE style = 'Baroque' AND sale_price < 413.5962;

-- using a subquery (after lectures of this day)
SELECT 
	DISTINCT `name`
FROM works
JOIN product_prices USING(work_id)
WHERE style = 'Baroque' 
	AND sale_price < (SELECT AVG(sale_price) AS avg_saleprice FROM product_prices);

-- SQL-3 Warmup: CTEs, etc. - window functions
-- For every work, display its name, average sale price, and the average sale price of all works in the same museum for comparison.
-- Tip: you can also join a CTE with another table
WITH avg_price_museum AS (
SELECT 
	museum_id,
    ROUND(AVG(sale_price)) AS avg_museum_price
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

-- using window function
SELECT
	DISTINCT work_id,
    w.name,
    ROUND(AVG(sale_price) OVER (PARTITION BY work_id), 2) AS AvgSalePricePerWork,
	ROUND(AVG(sale_price) OVER (PARTITION BY museum_id),2) AS AvgSalePricePerMuseum
FROM works w
JOIN product_prices pp USING(work_id)
WHERE museum_id IS NOT NULL -- exclude paintings that are not in a museum
;

-- SQL-4 Warmup: window functions - stored routines:
-- 1. Find all museums that house works from artists of three or more different nationalities.
-- 2. Rank the museums based on the number of different nationalities in their collection and find the musum with the most distict nationalities in each country.
CREATE TEMPORARY TABLE nationalities_musem AS (
SELECT
	m.country,
    m.`name`,
    COUNT(DISTINCT nationality) as num_nationality,
    RANK() OVER (PARTITION BY m.country ORDER BY COUNT(DISTINCT nationality) DESC) AS rank_
FROM museums m
JOIN works w USING(museum_id)
JOIN artists USING(artist_id)
GROUP BY museum_id
HAVING num_nationality >= 3);

-- 1.
SELECT * FROM nationalities_musem;

-- 2.
SELECT * FROM nationalities_musem
WHERE rank_ = 1;

