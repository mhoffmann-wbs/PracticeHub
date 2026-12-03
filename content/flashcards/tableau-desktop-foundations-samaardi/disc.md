## What colour are discrete and continuous pills? {#c-vbzgff}

`Discrete` = **blue**. `Continuous` = **green**.

Colour shows discrete vs continuous, **not** dimension vs measure.

## How are discrete fields displayed in a view? {#c-ittdg6}

As **headers** (labels) on Rows and Columns, as a **categorical** colour legend, and as a **list** of values in a filter.

## How are continuous fields displayed in a view? {#c-n5oy5q}

As an **axis**, as a colour **gradient**, and as a **range slider** in a filter.

## Can a dimension be continuous, or a measure discrete? {#c-mvbcus}

Yes. A **continuous date** is a continuous dimension. A measure set to **Discrete** becomes headers (blue) instead of an axis.

## What happens when you change a pill from discrete to continuous? {#c-xvg11h}

Headers change to an **axis** (and back). The pill changes from blue to green.

## How do you switch a field between discrete and continuous? {#c-w786w6}

Right-click the pill or the field > **Discrete** or **Continuous** (in the Data pane: **Convert to Discrete / Continuous**).

## Discrete date parts vs continuous date values: which shows each year separately? {#c-4dpm3o}

**Continuous date values** (green): January 2024 and January 2025 are separate points. **Date parts** (blue) combine all Januaries into one header.

## Exam-style: you want to compare sales in each month across all years to see seasonality. Discrete or continuous month? {#c-j0ca8h}

**Discrete** `MONTH(Order Date)`: 12 headers, each combining that month from all years.

## Exam-style: a continuous measure on Color gives a gradient. What does a discrete dimension on Color give? {#c-t8y4ye}

A **categorical** palette with a separate colour for each value.

## Exam-style: you need a filter with a slider for Sales. Discrete or continuous? {#c-chhvev}

**Continuous**. Continuous fields give range sliders; discrete fields give lists of values.
