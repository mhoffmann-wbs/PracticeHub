## How do you create bins? {#c-j7t364}

Right-click a **numeric** field > **Create** > **Bins…**, and set the bin size or use **Suggest Bin Size**. The result is a new **discrete dimension** like “Sales (bin)”.

## How do you build a histogram? {#c-ozunad}

Select one measure and choose **Histogram** in Show Me. Tableau creates a bin field, puts it on **Columns**, and puts the **count** of the measure (CNT) on **Rows**.

## What does a histogram show? {#c-15jf6f}

How values are **distributed**: how many records fall in each range (bin), e.g. how many orders are between 0–100, 100–200, and so on.

## Histogram vs bar chart? {#c-hnbzim}

A **bar chart** compares a measure across categories. A **histogram** shows how often values fall into **numeric ranges** of one measure.

## How do you change the size of existing bins? {#c-agz3mw}

Right-click the bin field > **Edit…** and change **Size of bins**. You can also use a parameter as the bin size.

## What does a bin label mean, e.g. “100” in Sales (bin) with size 100? {#c-rxbo1n}

The **lower edge** of the bin: values from 100 up to (not including) 200.

## Exam-style: to see how many orders fall in each 100 USD range of Sales, what do you create? {#c-cjta7p}

**Bins** on Sales with size 100, then a **histogram** (bin on Columns, count on Rows).

## Exam-style: customers’ ages should be grouped into 10-year bands. What do you do? {#c-ag4kab}

Calculate age (e.g. `DATEDIFF('year', [Birth Date], TODAY())`), then create **bins** of size 10 on it.
