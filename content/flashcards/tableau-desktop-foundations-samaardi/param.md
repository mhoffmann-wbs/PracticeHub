## What is a parameter? {#c-k7u4yy}

A **single value** the viewer can choose (a number, date or string) that you use in calculations, filters, reference lines or bins. On its own a parameter does nothing; it must be **referenced** somewhere.

## Which data types can a parameter have? {#c-b4dw1u}

**Float, Integer, String, Boolean, Date** and **Date & Time**.

## What are the allowable values of a parameter? {#c-6zetw5}

**All** (any value), **List** (fixed values, or values from a field), or **Range** (minimum, maximum and step size).

## How do you create and show a parameter? {#c-fabfw8}

Data pane menu (or right-click a field) > **Create Parameter…** Then right-click the parameter > **Show Parameter** to display its control.

## When should you use a parameter? Give three examples. {#c-q4hm7d}

- A **Top N** that the viewer chooses (Top 5 / 10 / 20)
- **Swap measures**: choose Sales, Profit or Quantity in one chart
- **What-if** analysis, e.g. a target or growth rate on a reference line

## Parameter vs filter? {#c-ru17jg}

A **filter** removes data and can take several values. A **parameter** is one value that can be used **anywhere** (calculations, reference lines, Top N, bins) and isn’t tied to one field or data source.

## How do you let viewers choose which measure a chart shows? {#c-lg0pu1}

Create a String parameter with the list Sales, Profit, Quantity, then a calculation:

`CASE [Choose Measure] WHEN "Sales" THEN SUM([Sales]) WHEN "Profit" THEN SUM([Profit]) ELSE SUM([Quantity]) END`

Use the calculation in the view and show the parameter.

## How do you make a Top N filter controlled by a parameter? {#c-81qf89}

Create an Integer parameter (e.g. range 5–20). In the filter’s **Top** tab, choose **By field**, then pick the parameter in the number drop-down instead of a fixed number.

## How do you keep a parameter list up to date when the data changes? {#c-j0wt4p}

Use **List** > **When workbook opens** > **Add values from** a field, so the list refreshes each time the workbook opens.

## Name parameter control styles. {#c-4bkk50}

**Type in**, **Slider** (for ranges), **Single value list** and **Compact list** (drop-down).

## Can a parameter change when the viewer clicks a mark? {#c-um7hk4}

Yes, with a **parameter action** (Dashboard or Worksheet > **Actions** > Add Action > **Change Parameter**).

## Exam-style: a manager wants to change the sales target line on a chart from a drop-down. What do you create? {#c-qzz3su}

A **parameter** for the target value, shown as a control, and a **reference line** whose value is that parameter.

## Exam-style: TRUE or FALSE? A parameter can hold several selected values at once. {#c-6m2tvl}

**False.** A parameter holds **one** value at a time. Use a filter for multiple selections.
