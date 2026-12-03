## What is a table calculation? {#c-blfqno}

A calculation done on the **aggregated values in the view**, such as a running total or percent of total. The pill shows a **Δ (triangle)**.

## List the quick table calculations. {#c-250xbx}

Running Total, Difference, Percent Difference, Percent of Total, Rank, Percentile, Moving Average, YTD Total, Compound Growth Rate, Year over Year Growth, YTD Growth.

## How do you add a quick table calculation? {#c-foiha8}

Right-click a measure pill in the view > **Quick Table Calculation** > choose one.

## What does **Compute Using** control? {#c-ezhuxl}

The direction and scope: **Table (across)**, **Table (down)**, **Table (across then down)**, **Pane (across/down)**, **Cell**, or **Specific Dimensions**.

## Running Total vs Difference vs Percent Difference? {#c-4dkr2y}

- **Running Total**: adds each value to the ones before
- **Difference**: this value minus the previous one
- **Percent Difference**: that difference as a % of the previous value

## Rank vs Percentile? {#c-9bz87e}

**Rank** gives a position (1, 2, 3…). **Percentile** gives the position as a percentage (0–100%).

## Moving Average: what does it show? {#c-judr3o}

The average of the current value and a number of values before it (by default the previous 2 and the current one). It smooths a noisy line.

## YTD Total vs YTD Growth vs Year over Year Growth? {#c-n42ucy}

- **YTD Total**: running total that restarts each year
- **YTD Growth**: this year’s YTD total vs last year’s
- **Year over Year Growth**: each period vs the same period last year

## Exam-style: Percent of Total shows 100% on every row. What is the likely fix? {#c-csd945}

Change **Compute Using**. It is computing per **Cell** or in the wrong direction, so each value is its own total. Use Table (down) or the right dimension.

## How do you edit a quick table calculation in detail? {#c-scuf53}

Right-click the Δ pill > **Edit Table Calculation…** to change the type, the Compute Using, and where it restarts.

## How do you remove a table calculation from a pill? {#c-uqxijs}

Right-click the pill > **Clear Table Calculation**.

## How do you save a quick table calculation as a calculated field? {#c-h0zkab}

**Ctrl+drag** (or drag) the Δ pill into the Data pane. Tableau creates a calculated field with the formula, e.g. `RUNNING_SUM(SUM([Sales]))`.

## Exam-style: you need each Region’s share of total sales in one bar chart. Which quick table calculation? {#c-hm8cs4}

**Percent of Total** on SUM(Sales), computed across the regions (Table across or down, depending on the layout).
