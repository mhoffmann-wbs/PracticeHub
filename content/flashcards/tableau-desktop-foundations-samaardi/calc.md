## How do you create a calculated field? {#c-k64rkp}

**Analysis** > **Create Calculated Field…**, or right-click in the Data pane > **Create Calculated Field…**, or right-click a field > **Create** > **Calculated Field…** The editor shows whether the formula is valid and lists functions.

## Write a calculation for profit ratio. {#c-0v0lko}

`SUM([Profit]) / SUM([Sales])`

Aggregate **before** dividing. `[Profit] / [Sales]` would compute a ratio per row, and the view would then **sum** those ratios, which is wrong.

## What does the error “Cannot mix aggregate and non-aggregate arguments” mean? {#c-9sylas}

You combined a row-level field and an aggregated one, e.g. `[Sales] - SUM([Profit])`. Make both aggregated or both row-level.

## Write an IF statement that labels orders with sales over 500 as “Large”. {#c-gfssz1}

`IF [Sales] > 500 THEN "Large" ELSE "Small" END`

Add more conditions with `ELSEIF`. Every IF ends with `END`.

## What do `IIF` and `CASE` do? {#c-a6l2th}

- `IIF([Profit] > 0, "Profit", "Loss")`: a short IF
- `CASE [Region] WHEN "West" THEN 1 ELSE 0 END`: compares one field to a list of values

## What do `IFNULL`, `ZN` and `ISNULL` do? {#c-omd5m0}

- `IFNULL([Profit], 0)` replaces null with a value you choose
- `ZN([Profit])` replaces null with **zero**
- `ISNULL([Profit])` returns TRUE if the value is null

## Which logical operators can you use? {#c-j8c9nr}

`AND`, `OR`, `NOT`, and comparisons `=` (or `==`), `<>` (or `!=`), `<`, `<=`, `>`, `>=`.

## Name common string functions. {#c-fpy8mx}

`LEFT`, `RIGHT`, `MID`, `LEN`, `UPPER`, `LOWER`, `TRIM`, `CONTAINS`, `STARTSWITH`, `ENDSWITH`, `REPLACE`, `SPLIT`, `FIND`. Join strings with `+`.

## How do you get the email domain from “anna@example.com”? {#c-tjiu9t}

`SPLIT([Email], "@", 2)` returns “example.com”, the second part after splitting on @.

## How do you combine a string and a number in a calculation? {#c-tgqrt1}

Convert the number with `STR()`: `[Customer Name] + " – " + STR([Quantity])`. Other conversions: `INT()`, `FLOAT()`, `DATE()`.

## Name common number functions. {#c-4d8xmx}

`ROUND([Sales], 2)`, `ABS()`, `CEILING()`, `FLOOR()`, `SQRT()`, `POWER()`, `MIN()` and `MAX()` of two values, and `%` for the remainder.

## `COUNT` vs `COUNTD`? {#c-9ux97t}

`COUNT` counts all non-null values. `COUNTD` counts **distinct** values, e.g. `COUNTD([Customer Name])` = number of unique customers.

## What does `ATTR([Field])` return? {#c-e4p27b}

The value if every row in the mark has the **same** value; otherwise `*` (an asterisk).

## How do you write a comment in a calculation? {#c-0wdhx6}

Start the line with `//`. Tableau ignores the rest of the line.

## Is a new calculated field a dimension or a measure? {#c-wh9y3w}

It depends on the result: a **number** usually becomes a measure; a **string, date or Boolean** becomes a dimension. You can convert it afterwards.

## Where can you use a calculated field after you create it? {#c-mqqg1k}

In **every sheet** that uses the same data source. It is saved with the data source in the workbook (and in a `.tds` if you save one).

## Exam-style: you need a field that shows “High” when Discount is at least 20%, otherwise “Normal”. Write it. {#c-yyht82}

`IF [Discount] >= 0.2 THEN "High" ELSE "Normal" END`

## Exam-style: Profit has nulls that break a calculation. Which function replaces them with 0? {#c-uieghx}

`ZN([Profit])` (or `IFNULL([Profit], 0)`).
