## When you drag Order Date to Columns, what does Tableau show by default? {#c-jmfs9h}

`YEAR(Order Date)`, a **discrete date part** (blue). Click **+** to drill down to quarter, month and day.

## Discrete date parts vs continuous date values? {#c-6eq10h}

**Date parts** (discrete, blue): YEAR, QUARTER, MONTH… each part is a category; all Januaries from every year are combined.

**Date values** (continuous, green): dates truncated to a level on a timeline, e.g. January 2024 and January 2025 are separate points.

## In a date pill’s menu, which part gives date parts and which gives date values? {#c-kdappa}

The **upper** group (Year, Quarter, Month, Day…) gives **date parts** (discrete). The **lower** group (e.g. “Month May 2015”) gives **date values** (continuous). There are also Exact Date, Attribute and Measure.

## How do you show a trend over the whole period on one continuous line? {#c-fchv7i}

Use a **continuous** date value, e.g. `MONTH(Order Date)` from the lower group of the date menu.

## How do you show seasonality, e.g. which month is strongest every year? {#c-0rk5et}

Use **discrete** `MONTH(Order Date)` on Columns and put `YEAR(Order Date)` on Color, so each year is a line across the 12 months.

## What date filter options do you get when you drag a date to Filters? {#c-zjl046}

**Relative dates**, **Range of dates**, **Starting date**, **Ending date**, a **date part** (Years, Quarters, Months…), or **Individual dates**, plus options such as count.

## What is a relative date filter? {#c-jqtm81}

A filter relative to today (or an anchor date), e.g. **last 3 months**, **this year**, **year to date**, **next 2 weeks**. It updates automatically as time passes.

## Range of dates vs relative date filter? {#c-i9y3pi}

**Range of dates** uses fixed start and end dates. A **relative date** filter moves with the current date.

## What is a custom date? {#c-enygjo}

A new field at one fixed level, e.g. Order Date by Month. Right-click the date > **Create** > **Custom Date…**, choose the level and whether you want date parts or date values.

## How do you show months that have no data in a date axis or header? {#c-p5tksh}

Right-click the date header > **Show Missing Values**.

## Where do you set the fiscal year? {#c-jloan3}

Right-click the date > **Default Properties** > **Fiscal Year Start**, e.g. April.

## `DATEPART`, `DATENAME`, `DATETRUNC`: what does each return? {#c-b50ec2}

- `DATEPART('month', [Order Date])` → an **integer** (3)
- `DATENAME('month', [Order Date])` → a **string** (“March”)
- `DATETRUNC('month', [Order Date])` → a **date** (1 March)

## What do `DATEDIFF` and `DATEADD` do? {#c-4virbr}

`DATEDIFF('day', [Order Date], [Ship Date])` → the number of days between two dates (days to ship).

`DATEADD('month', 3, [Order Date])` → the date 3 months later.

## What do `TODAY()` and `NOW()` return? {#c-mhh2n5}

`TODAY()` returns today’s **date**; `NOW()` returns the current **date and time**.

## What do `YEAR()`, `MONTH()` and `DAY()` return? {#c-f69zro}

Integers, e.g. `YEAR([Order Date])` = 2025. They are shortcuts for DATEPART.

## What does `DATEPARSE` do? {#c-ibbgo3}

Turns a **string** into a date using a format you give, e.g. `DATEPARSE("MMM yyyy", [Month])` for “Jan 2025”. `DATE()` also converts simple strings and numbers to dates.

## Exam-style: you need a filter that always shows the last 12 months without editing it. Which filter? {#c-vm3a8g}

A **relative date** filter: Months > Last **12** months.
