## How can you sort a view? Give four ways. {#c-pzapdo}

- **Toolbar** sort ascending / descending buttons
- The **sort icon** on an axis or header
- **Drag** a header to a new position (manual sort)
- Right-click the dimension pill > **Sort…**

## What options does the **Sort** dialog on a dimension offer? {#c-iukvvg}

**Data source order**, **Alphabetic**, **Field** (by a measure and aggregation, which need not be in the view), **Manual**, and **Nested**, each ascending or descending.

## Computed sort vs manual sort? {#c-mntta4}

A **computed** sort follows a rule (e.g. by SUM(Sales)) and updates when the data changes. A **manual** sort is an order you dragged or set, and stays fixed.

## What is a nested sort? {#c-nbao78}

Sorting the inner dimension separately **within each** value of the outer dimension, e.g. Sub-Categories sorted by sales within each Category.

## Exam-style: Loyalty Tier sorts as Bronze, Gold, Platinum, Silver. How do you fix it? {#c-w8yxs3}

Use a **manual** sort (Sort dialog > Manual, or drag the headers), or set the field’s **Default Properties > Sort**.

## How do you show grand totals and subtotals? {#c-mv8tqo}

**Analysis** > **Totals** > **Show Column Grand Totals**, **Show Row Grand Totals** or **Add All Subtotals**. Or drag **Totals** from the Analytics pane.

## How do you move grand totals to the top or left? {#c-wtxeof}

**Analysis** > **Totals** > **Column Totals to Top** or **Row Totals to Left**.

## How are grand totals calculated by default? {#c-3kekah}

With the measure’s **Total Using** setting, which defaults to **Automatic**: a total calculated from the underlying data with the measure’s own aggregation. Change it per pill > **Total Using** (e.g. Sum, Average).

## Exam-style: a crosstab of Sales by Region and Category needs one total per region and one overall total. What do you add? {#c-7tnqrt}

**Row Grand Totals** (one total per region row) and **Column Grand Totals** (the overall line at the bottom), via Analysis > Totals.

## Can you sort by a measure that isn’t in the view? {#c-ttr24s}

Yes. In the Sort dialog choose **Field** and pick any measure and aggregation, e.g. sort Sub-Category by AVG(Discount).
