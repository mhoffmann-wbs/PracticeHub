## What information do dimensions usually contain? {#c-zqfx4f}

**Qualitative** values: names, categories, dates, places, IDs. They **slice** the data and set the level of detail of the view.

## What information do measures usually contain? {#c-ghq7iz}

**Quantitative**, numeric values you can calculate with: Sales, Profit, Quantity. Measures are **aggregated** in the view (SUM by default).

## What happens when you put a dimension vs a measure on Rows? {#c-4cba8o}

A **dimension** creates **headers** (one row per value).

A **measure** creates an **axis** and is aggregated, e.g. SUM(Sales).

## Is every number a measure? {#c-g8if8l}

No. Numbers like **Postal Code**, **Order ID** or **Row ID** are labels, not quantities. Convert them to dimensions so Tableau doesn’t add them up.

## How does Tableau decide whether a field is a dimension or a measure? {#c-urdelu}

When you connect, numbers usually become measures; text, dates and Booleans become dimensions. You can convert a field either way afterwards.

## What are **Measure Names** and **Measure Values**? {#c-vs24f7}

Generated fields. **Measure Values** holds the values of several measures in one field; **Measure Names** holds their names. Used for crosstabs with many measures and for combined axes.

## Can you use a measure as a dimension? {#c-oey3mq}

Yes: right-click > **Convert to Dimension** (e.g. Discount levels 0%, 10%, 20% as categories). Each distinct value becomes a header.

## Exam-style: you drag Postal Code into the view and get one huge number. What went wrong? {#c-ug587w}

Postal Code is treated as a **measure** and was **summed**. Convert it to a **dimension** (and give it a geographic role).

## Exam-style: which TWO fields in Superstore are usually measures? Sales, Region, Quantity, Order Date. {#c-jh8d2d}

**Sales** and **Quantity**. Region and Order Date are dimensions.
