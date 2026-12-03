## Why does Tableau aggregate measures? {#c-rjgmfh}

A data source can have thousands of rows, but a view shows **one mark per combination of the dimension values** in the view. Tableau aggregates the measures (SUM by default) to that level of detail.

## What is the default aggregation for measures? {#c-qlq4x4}

**SUM.** You can change it per pill (right-click > **Measure (Sum)** > Average, Median, Count…), or for every new view in **Default Properties** > **Aggregation**.

## Which aggregations can you choose for a measure? {#c-8gx8sa}

Sum, Average, Median, Count, Count (Distinct), Minimum, Maximum, Percentile, Std. Dev, Std. Dev (Pop.), Variance, Variance (Pop.), and Attribute or Dimension.

## How does an aggregated measure change when you add a dimension to the view? {#c-fkgp3v}

The view becomes **more detailed**: there are more marks, and each mark aggregates **fewer rows**. SUM(Sales) by Region becomes SUM(Sales) for each Region **and** Category.

## What sets the level of detail of a view? {#c-9jho3x}

The **dimensions** in the view: on Rows, Columns, and the Marks card (Color, Size, Label, Detail, Shape, Path). A dimension only on the Filters shelf does **not** change the level of detail.

## What does disaggregating measures do? {#c-wcctzv}

**Analysis** > untick **Aggregate Measures**. Tableau draws **one mark per row** of data. Useful for scatter plots of individual records.

## Exam-style: a view shows SUM(Sales) with no dimensions. How many marks are there? {#c-p7rg5q}

**One** mark: the total of all sales left after filters.

## Exam-style: you add Segment (3 values) to Color on a bar chart of SUM(Sales) by Region (4 values). How many marks? {#c-jpshpl}

**12** (4 regions × 3 segments). Each mark sums fewer rows.

## What is the default aggregation of a dimension used as an attribute? {#c-0q49vi}

**ATTR**: it shows the value if all rows in a mark share it, otherwise `*` (an asterisk).

## AVG(Profit) by Region vs SUM(Profit) by Region: what changes? {#c-g1t7o5}

Same marks, different number per mark: **SUM** adds all rows in the region; **AVG** divides that by the number of rows.
