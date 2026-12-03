## What is a group? {#c-rowc82}

A new dimension that **combines values** of a dimension into higher-level categories, e.g. Phones + Accessories = “Mobile”. It shows a **paperclip** icon.

## Name the three ways to create a group. {#c-foluvq}

- **Data pane**: right-click the dimension > Create > **Group…**
- **Headers**: select headers in the view > paperclip icon (Group Members)
- **Marks**: select marks in the view > paperclip icon in the tooltip

## What does **Include ‘Other’** do in a group? {#c-ej45ey}

Puts every value you didn’t group into one value called **Other**.

## What is a set? {#c-dfbgeb}

A custom field that splits a dimension into **IN** and **OUT** of the set, e.g. Top 10 customers. It shows a **Venn diagram** icon in the Data pane.

## Fixed set vs computed (dynamic) set? {#c-4gdvvc}

**Fixed**: you pick the members manually; they don’t change when the data changes.

**Computed**: defined by a **condition** (e.g. SUM(Profit) > 0) or a **Top N** rule; membership updates with the data.

## How do you create a set? {#c-94g9kd}

- Data pane: right-click a dimension > Create > **Set…**, with the **General**, **Condition** and **Top** tabs
- In the view: select marks > **Create Set** in the tooltip, or right-click > Create Set

## What is a **combined set**, and what are its options? {#c-js3c0z}

A set made from **two sets on the same dimension**. Select both > right-click > **Create Combined Set**. Options:

- All members in both sets
- Shared members in both sets
- Left set except shared members
- Right set except shared members

## Group vs set? {#c-qlr1os}

A **group** combines values into new categories (as many as you like).

A **set** splits values into **In / Out**, can be dynamic, and can be used in calculations and set actions.

## How do you show the members of a set instead of In/Out? {#c-2tqgt2}

Right-click the set pill > **Show Members in Set**. Choose **Show In/Out of Set** to switch back.

## How do you use a set in a calculation? {#c-cw9k7n}

A set returns TRUE for members, e.g. `IF [Top Customers] THEN "Top" ELSE "Other" END`.

## How do you create a hierarchy? {#c-m9k42s}

Drag one dimension **onto another** in the Data pane, or right-click > **Hierarchy** > **Create Hierarchy…**, then drag the other fields in, in order (e.g. Category > Sub-Category > Product Name).

## How do you drill down and up in a hierarchy? {#c-y9g3te}

Click the **+** on the pill (or on a header) to show the next level, and **−** to go back up.

## Does Tableau create any hierarchies by itself? {#c-0w2750}

Yes, for **dates**: Year > Quarter > Month > Day, which you drill into with **+**. Sample – Superstore also comes with ready-made hierarchies such as Location and Product.

## Exam-style: you want “Furniture” and “Office Supplies” shown as one category without changing the data. What do you create? {#c-l4ckkf}

A **group** on Category (or select both headers and click the paperclip).

## Exam-style: a chart should colour the 20 most profitable customers differently, and stay correct as data changes. What do you create? {#c-fyuwlr}

A **computed set** on Customer Name (Top tab: Top 20 by SUM(Profit)), placed on **Color**.
