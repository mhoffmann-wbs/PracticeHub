## How do you add a filter to a view? {#c-cwexrj}

Drag a field to the **Filters** shelf, or right-click a pill > **Filter…**, or select marks or headers > **Keep Only** / **Exclude**.

## **Keep Only** vs **Exclude**? {#c-gswpsk}

Both appear when you select marks. **Keep Only** removes everything except the selection; **Exclude** removes the selection. Both add a filter to the Filters shelf.

## What are the four tabs of a dimension filter? {#c-h21mb7}

- **General**: tick values, or use a custom list
- **Wildcard**: contains / starts with / ends with / exactly matches
- **Condition**: by field or formula, e.g. SUM(Sales) > 10,000
- **Top**: Top or Bottom N by a field

## What options does a filter on a measure give? {#c-nr1ahr}

First choose the aggregation (or All values for row level). Then **Range of values**, **At least**, **At most** or **Special** (null / non-null values).

## How do you show a filter so viewers can change it? {#c-0eewj2}

Right-click the field on the Filters shelf > **Show Filter**. On a dashboard: the sheet’s drop-down menu > **Filters** > the field.

## Name some filter card styles for a dimension. {#c-9xg5dy}

Single value (list, drop-down, slider), multiple values (list, drop-down), multiple values (custom list), wildcard match. Measures and continuous dates use **sliders**.

## “All values in database” vs “Only relevant values” on a filter card? {#c-5m1aif}

**All values in database** always lists every value. **Only relevant values** lists only values still possible after the other filters, so choosing Region = West shows only Western states.

## What can you customise on a filter card? {#c-xyosur}

From its menu: show the **(All)** value, the **search** button, an **Apply** button, **Include/Exclude** values, and the title.

## How do you apply a filter to more than one sheet? {#c-6mczkr}

Right-click the filter pill > **Apply to Worksheets** >

- **All Using Related Data Sources**
- **All Using This Data Source**
- **Selected Worksheets…**
- **Only This Worksheet** (default)

## What does the small icon on a filter pill tell you? {#c-a1hwo1}

That the filter applies to more than one sheet (all sheets using the data source, or selected worksheets).

## What is a **context filter**, and why use one? {#c-ghdk94}

A filter that runs **before** Top N filters, sets, conditional filters and FIXED calculations. Right-click > **Add to Context**; the pill turns **grey**. Use it so a Top N works on already filtered data, or to speed up large data sources.

## What colour is a context filter pill? {#c-8aptzf}

**Grey.**

## Exam-style: you filter Top 10 Products by Sales and Region = West, but see fewer than 10 products. How do you fix it? {#c-ywir7z}

Add the **Region** filter to **context**. Without context, Tableau finds the top 10 products across **all** regions and then the West filter removes some.

## What is Tableau’s order of operations? {#c-2qma1b}

1. Extract filters
2. Data source filters
3. Context filters
4. Sets, conditional and Top N filters, FIXED LOD
5. Dimension filters
6. Data blending
7. INCLUDE and EXCLUDE LOD
8. Measure filters
9. Forecasts, table calculations, clusters, totals
10. Trend lines and reference lines

## Where do filters on table calculations fit? {#c-epo2t5}

They act **last**: they only hide marks after the table calculation is computed. So a Percent of Total still uses all the data.

## Dimension filter vs measure filter: which runs first? {#c-0y346m}

**Dimension filters** run before measure filters. A measure filter tests the aggregated values that are left.

## How do you include or exclude null values with a measure filter? {#c-kl7pmz}

Choose **Special** > Null values / Non-null values / All values. Range filters also have an **Include null values** checkbox.

## Exam-style: one filter should affect every sheet that uses Superstore. What do you choose? {#c-jgsdp1}

Right-click the filter > **Apply to Worksheets** > **All Using This Data Source**.
