## What are the three sections of the **Analytics pane**? {#c-8pjhvr}

- **Summarize**: Constant Line, Average Line, Median with Quartiles, Box Plot, Totals
- **Model**: Average with 95% CI, Median with 95% CI, Trend Line, Forecast, Cluster
- **Custom**: Reference Line, Reference Band, Distribution Band, Box Plot

## How do you add a reference line? {#c-fjmq4n}

Drag **Reference Line** (or Average Line, Constant Line) from the Analytics pane onto the view, or right-click an **axis** > **Add Reference Line**. A reference line needs a continuous axis.

## What scopes can a reference line have? {#c-hbr7k9}

**Entire Table**, **Per Pane** or **Per Cell**.

## What values can a reference line use? {#c-55c7kp}

A **constant**, an **aggregation** of a measure (Total, Sum, Minimum, Maximum, Average, Median), or a **parameter**.

## Reference line vs reference band vs distribution band? {#c-ewl3z2}

**Line**: one value.

**Band**: shades the area between two values.

**Distribution band**: shades ranges based on a distribution, e.g. 60% and 80% of the average, percentiles, quantiles or standard deviations.

## How do you edit or remove a reference line? {#c-e7ag1l}

Right-click the line (or the axis) > **Edit** or **Remove**. Edit lets you change the label, tooltip, line format and fill.

## Which models can a trend line use? {#c-e43efw}

**Linear, Logarithmic, Exponential, Power, Polynomial.**

## How do you see a trend line’s equation and R-squared? {#c-t7f7ua}

Hover the line, or right-click > **Describe Trend Line…** (or Describe Trend Model) to see the equation, R-squared and p-value.

## What does a trend line need in the view? {#c-m3hyos}

Fields on both axes that can be read as numbers: two measures, or a **continuous** date and a measure.

## What does Forecast need, and what method does it use? {#c-42oblr}

A **date** (or integer time field) and a **measure**. Tableau uses **exponential smoothing**. Add it from the Analytics pane or **Analysis** > **Forecast** > **Show Forecast**; set the length under **Forecast Options…**

## What does dragging **Cluster** onto a view do? {#c-h1mbq1}

Groups marks into clusters with k-means, based on the measures in the view. Drag the cluster pill to the Data pane to save it as a **group**.

## Average line vs constant line? {#c-q1pqj4}

An **average line** moves with the data (the average of the measure). A **constant line** stays at a fixed value you type, such as a target of 50,000.

## Exam-style: a bar chart by Sub-Category needs a line showing average sales, separately for each Category pane. What scope? {#c-or95ap}

**Per Pane**, with the value AVG(Sales).

## Exam-style: you want shaded areas at 60% and 80% of a target behind each bar. Which analytics object? {#c-xxyj1w}

A **distribution band** (as in a bullet graph).
