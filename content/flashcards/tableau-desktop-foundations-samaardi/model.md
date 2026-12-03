## What are the two layers of the Tableau data model? {#c-hjhkno}

**Logical layer** (what you see first): logical tables connected by **relationships** (the “noodles”).

**Physical layer**: double-click a logical table to open it. Inside, you combine tables with **joins** and **unions**. One logical table can contain many physical tables.

## What is a relationship? {#c-70as3l}

A flexible connection between two logical tables based on matching fields. Tableau picks the join type **at query time**, using only the tables needed for the fields in the view. Each table keeps its own level of detail, so values are **not duplicated**.

## Why are relationships the default and usually safer than joins? {#c-4ab4bw}

- No need to choose a join type
- Tables at different levels of detail don’t duplicate measures
- Unmatched rows are kept
- Only the tables needed for the current view are queried

## How do you add a relationship? {#c-7n1mt6}

Drag a second table onto the canvas next to the first (logical layer). Tableau draws a noodle; choose the matching fields in the dialog. You can add more field pairs, or use a calculation as the key.

## What do a relationship’s **Performance Options** default to? {#c-mwri3w}

Cardinality **Many** to **Many**, and referential integrity **Some records match**. Change them only if you know the data, e.g. Many-to-One with All records match can make queries faster.

## Name the four join types and what each keeps. {#c-h21lgi}

- **Inner**: only rows that match in both tables
- **Left**: all rows from the left table, plus matches from the right
- **Right**: all rows from the right table, plus matches from the left
- **Full outer**: all rows from both tables

## In a left join, what appears in the right table’s fields when there is no match? {#c-jkir90}

**Null**.

## How do you create a join? {#c-uqizhp}

Double-click a logical table to open the physical layer, then drag a second table next to it. Click the **join icon** (the two circles) to choose the join type and the join clause.

## Which operators can a join clause use? {#c-s9m6k5}

`=`, `<>`, `<`, `<=`, `>`, `>=`. You can also join on a calculation (**Create Join Calculation…**).

## What is a union? {#c-2je42u}

Appending rows: tables with the same columns are **stacked on top of each other** (e.g. Orders_2024 + Orders_2025). The result is longer, not wider.

## Join vs union in one sentence? {#c-ogwpa8}

A **join** adds **columns** (combines tables side by side on a key). A **union** adds **rows** (stacks tables with the same columns).

## How do you create a union? {#c-3mmf88}

In the physical layer, drag a table **below** another until “Drag table to union” appears, or drag **New Union** from the left pane. A **wildcard union** picks files or sheets by name pattern, e.g. `Orders*`.

## What extra fields does a union add? {#c-9vki5l}

Fields showing where each row came from: **Sheet** and **Table Name** for Excel, **Path** and **Table Name** for files. If columns are named differently, select them and use **Merge Mismatched Fields**.

## When should you use a join instead of a relationship? {#c-tsx6vc}

When you need **control of the join type** (e.g. an inner join to keep only matches), or you need one flat table at a single level of detail. Otherwise relationships are recommended.

## Exam-style: you join Orders (one row per order line) to Targets (one row per region). Sales totals are now far too high. What happened? {#c-woigdd}

The join **duplicated rows**, because the tables have different levels of detail. Use a **relationship** instead, or aggregate one table first.

## Relationship vs data blend? {#c-16iqhe}

Both combine data at different levels of detail. A **relationship** is defined once in the data source. A **blend** is set up per worksheet between two separate data sources (primary and secondary); the secondary is aggregated and combined like a left join.

## How do you recognise the primary and secondary data source in a blend? {#c-kjdikv}

The **primary** source has a **blue** check mark; the **secondary** has an **orange** one. Linking fields show an **orange chain** icon. The first source you use in a sheet becomes primary.

## Exam-style: you need every customer from Customers, including those who never ordered, next to their orders. Which join? {#c-6g12db}

A **left join** from Customers to Orders (or a relationship, which keeps unmatched rows too). Customers with no orders get nulls in the order fields.
