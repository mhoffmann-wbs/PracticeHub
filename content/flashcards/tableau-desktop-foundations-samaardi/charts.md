## How do you build a bar chart? {#c-w77sz4}

A dimension on Rows (or Columns) and a measure on the other shelf, e.g. `Category` on Rows and `SUM(Sales)` on Columns. The Automatic mark type becomes **Bar**.

## How do you make a **stacked** bar chart? {#c-67c9fz}

Build a bar chart, then drag a second dimension to **Color** on the Marks card (e.g. Segment).

## How do you make a side-by-side bar chart? {#c-93lnrr}

Put two dimensions on the same shelf, e.g. `Region` and `Segment` on Columns, with SUM(Sales) on Rows. Add Segment to Color too, to make it easier to read.

## How do you build a line chart? {#c-xlatid}

A **date** on Columns and a measure on Rows. The Automatic mark type becomes **Line**.

## How do you build a scatter plot? {#c-33de9s}

A **measure on Rows and a measure on Columns** (e.g. Sales vs Profit). You get one mark until you add a dimension to **Detail** (e.g. Customer Name).

## How do you build a text table (crosstab)? {#c-jtjuaa}

Dimensions on Rows and Columns and a measure on **Text** on the Marks card. With several measures, **Measure Names** goes on Columns and **Measure Values** on Text.

## How do you turn a text table into a **highlight table**? {#c-yr3g58}

Put the measure on **Color** as well, with the **Square** mark type. Each cell is coloured by its value. Show Me needs 1 or more dimensions and exactly 1 measure.

## What does a **heat map** look like in Tableau? {#c-9aqobd}

A grid of squares sized and/or coloured by measures, like a highlight table without the numbers. Show Me needs 1 or more dimensions and 1 or 2 measures.

## What does a **treemap** need and show? {#c-vdeygc}

1 or more dimensions and 1 or 2 measures. Nested rectangles: **size** by one measure, **colour** by another. Good for part-to-whole with many categories.

## How do you make a pie chart? {#c-4j84c5}

Mark type **Pie**: a dimension on **Color** and a measure on **Angle**. Increase Size to make it bigger. Show Me needs 1 or more dimensions and 1 or 2 measures.

## What does a box plot show? {#c-9c6kvz}

The distribution of a measure: the median, the quartiles (the box is the middle 50%), and whiskers to the furthest point within **1.5 × IQR**. Add it from Show Me or the Analytics pane.

## What is a **bullet graph**? {#c-zlwa03}

A bar for the actual value, a **reference line** for the target, and **distribution bands** in the background. Show Me needs 2 measures.

## What is a Gantt chart used for? {#c-ezwfxz}

Showing duration over time: mark type **Gantt Bar**, a date on Columns and a duration measure on **Size** (e.g. days to ship).

## What does the Automatic mark type choose? {#c-p66gnt}

- Dimension + measure → **Bar**
- Date + measure → **Line**
- Measure + measure → **Shape** (a scatter plot)
- Dimensions only → **Text**

## List the mark types in the Marks card drop-down. {#c-vpyap8}

Automatic, Bar, Line, Area, Square, Circle, Shape, Text, **Map**, Pie, Gantt Bar, Polygon, **Density**.

## Name the property buttons on the Marks card. {#c-b5048l}

**Color, Size, Label, Detail, Tooltip**, plus **Shape** (Shape marks), **Path** (Line and Polygon marks) and **Angle** (Pie marks).

## What does dropping a field on **Detail** do? {#c-gq06ji}

It splits the view into more marks (one per value) **without** adding colour, size or headers. It changes the level of detail.

## What does the **Swap Rows and Columns** button do? {#c-4z94zl}

Exchanges everything on Rows with Columns, e.g. vertical bars become horizontal. Toolbar button, or **Ctrl+W**.

## How do you read Show Me’s requirements for a chart? {#c-nmfrrz}

Hover a chart type: the bottom of the panel says what it needs, e.g. “For horizontal bars try 0 or more Dimensions, 1 or more Measures”.

## How do you show the same chart for each region in a small multiples grid? {#c-pnmc28}

Add `Region` to Rows or Columns next to the existing fields. Each region gets its own pane with the same axis.

## Exam-style: which chart is best to show the relationship between Discount and Profit across thousands of order lines? {#c-9xvpe1}

A **scatter plot**, with Discount and Profit as the two measures. Disaggregate measures (or add Row ID to Detail) to get one mark per line.

## Exam-style: you want exact sales values per Category and Region, coloured so high values stand out. Which chart? {#c-py5mhh}

A **highlight table**: Category and Region as headers, SUM(Sales) on Text and on Color, Square marks.
