---
id: tableau-desktop-foundations
title: Tableau Desktop Foundations practice quiz
description: "A review of Tableau Desktop: charts, dimensions and measures, packaged workbooks, geographic roles, filters, joins, relationships and unions, groups, axes, hierarchies, sorting, table calculations and stories."
courses: [data-analytics]
topics: [tableau]
lang: en
set: tableau-practice
order: 9
visibility: hidden
authors: [mhoffmann-wbs]
---

## What chart will be created, if you double-click the same measure? {#q-jyp8 .single}

- [ ] A scatter plot
- [x] A bar chart
- [ ] A map
- [ ] A hierarchy

## For which chart / mark type is the Size option not available to resize individual marks? {#q-ojt5 .single}

- [x] Area chart
- [ ] Shape mark
- [ ] Bar chart
- [ ] Circle mark

## Where can you turn worksheet/workbook animations on or off, and what are the two animation styles? {#q-1oe6 .single}

- [ ] Worksheet > Actions; Instant and Delayed
- [ ] Analysis > Animations; Linear and Exponential
- [ ] Dashboard > Objects; Fast and Slow
- [x] Format > Animations; Simultaneous and Sequential

## Which statements about a Tableau packaged workbook .twbx are correct? {#q-swen .multi}

- [x] It is no longer linked to the original local file sources included in the package.
- [x] It is saved with the .twbx extension.
- [ ] It can only be opened in Tableau Server.
- [ ] It encrypts all data so that nobody can inspect the contents.
- [x] It can include background images and extract files.
- [x] It contains the workbook together with supporting local file data sources.

## Which of the following are valid Tableau geographic roles? Select three. {#q-kwpx .multi}

- [ ] Discount
- [ ] Measure Names
- [x] ZIP Code/Postcode
- [x] State/Province
- [ ] Profit
- [x] City

## Which statements are correct? Select two. {#q-s5m8 .multi}

- [ ] DATETRUNC() returns a string value.
- [ ] CONTAINS() returns the number of matching characters.
- [x] DATETRUNC('month', TODAY()) can return the first day of the current month.
- [ ] TODAY([Order Date]) is valid syntax for comparing a date field with today.
- [x] CONTAINS([Product Name], "chair") returns a Boolean value.

## Which tabs can appear in the dimension filter dialog? {#q-8psp .multi}

- [x] Top
- [x] Wildcard
- [ ] Relative Date
- [ ] Range of Values
- [x] General
- [x] Condition

## How do you create a join in Tableau’s current data model? {#q-6q5t .single}

- [x] Open a logical table to access the physical layer, then join physical tables using matching fields and a join type.
- [ ] Use Format > Join Tables.
- [ ] Drag two tables to the logical layer and Tableau automatically creates a join.
- [ ] Drag one measure onto another measure in the view.

## In which cases are relationships usually preferable to joins? Select two. {#q-7sts .multi}

- [ ] When you need to append rows from tables with the same column structure.
- [x] When tables have different levels of detail and you want Tableau to preserve correct aggregation.
- [x] When you want to reduce the risk of unwanted duplication or data loss from a fixed join.
- [ ] When you specifically need one flat physical table before analysis.

## Which statements about relationships are correct? Select three. {#q-cu3d .multi}

- [x] Relationships are defined between logical tables.
- [ ] Relationships require a fixed join type such as inner, left, right, or full outer.
- [ ] Relationships always produce a single row-level table before analysis begins.
- [x] Tableau can choose appropriate joins during analysis based on the fields used in the view.
- [x] Related tables remain separate instead of being merged into one physical table.

## Which statements about dimensions are correct? Select three. {#q-utct .multi}

- [ ] Dimensions are aggregated by default.
- [x] Dimensions are used to group, segment, or categorize data.
- [x] Dimensions affect the level of detail in the view.
- [ ] Dimensions always create continuous axes.
- [x] Dimensions are typically qualitative fields such as names, dates, or geographic fields.

## Where is unwanted row duplication most likely to occur? {#q-73ef .single}

- [x] In a join between physical tables, especially when tables have different levels of detail
- [ ] In a relationship between logical tables
- [ ] In a hierarchy
- [ ] In a story point

## You have two monthly tables with the same columns and you union them in Tableau. Which statement is correct? {#q-47gf .single}

- [ ] A union requires a join clause and join type.
- [x] A union is created in the physical layer; unioned physical tables act as one logical table for analysis.
- [ ] A union is the same as a dual-axis chart.
- [ ] A union is created between logical tables in the relationship layer.

## How can you create a group directly from marks in a view? Select two. {#q-opd5 .multi}

- [ ] Create a relationship in the Data Source page.
- [x] Select marks, right-click, and choose Group.
- [ ] Edit the color legend.
- [ ] Drag a measure to Size.
- [x] Select marks and click the group/paperclip icon in the tooltip or toolbar.

## A continuous color range is hard to interpret because the gradient is too subtle. What can make it clearer? {#q-j4ah .single}

- [ ] Turn off aggregation
- [x] Use Stepped Color in the Edit Colors dialog
- [ ] Convert every measure to a dimension
- [ ] Hide the legend

## How do you create a combined or blended axis for multiple measures? {#q-9nuv .single}

- [ ] Use Data > New Union.
- [ ] Right-click the sheet tab and choose Duplicate.
- [x] Drag one measure onto an existing axis until Tableau indicates the measures will share one axis.
- [ ] Drag a dimension to Shape.

## How can you create a dual-axis chart? {#q-glts .single}

- [ ] Use a wildcard union.
- [ ] Place two dimensions on Rows.
- [ ] Create a story point.
- [x] Add a second measure and choose Dual Axis, or drag the second measure to the side of the view until Tableau creates a second axis.

## How do you create a basic scatter plot in Tableau? {#q-ccn6 .single}

- [ ] Use only one date field.
- [ ] Place one dimension on Columns and one dimension on Rows.
- [ ] Place a geographic role on Detail.
- [x] Place one measure on Columns and another measure on Rows.

## Which chart type can be created using only measures and no dimension? {#q-pe06 .single}

- [ ] Treemap
- [ ] Stacked bar chart by category
- [ ] Filled map
- [x] Scatter plot

## How do you create a hierarchy in the Data pane? {#q-d2r0 .single}

- [ ] Use Format > Animations.
- [ ] Use Analysis > Totals.
- [x] Drag one field and drop it directly on top of another field.
- [ ] Drag a measure to Color.

## Where can sorting be accessed in Tableau? {#q-af0p .multi}

- [x] Manual drag-and-drop of headers or legend items
- [x] Toolbar sort buttons
- [x] Field pill menu / Sort option
- [x] Header or axis sort controls in the view
- [ ] Only on the Data Source page

## How can you apply a quick table calculation? {#q-f1sp .single}

- [ ] Open the Data Source page and create a relationship.
- [x] Right-click a measure pill and choose Quick Table Calculation, then select an option such as Running Total or Percent of Total.
- [ ] Choose Format > Story.
- [ ] Assign a geographic role.

## What is a story point in Tableau? {#q-kcg5 .single}

- [ ] A calculated field.
- [x] One individual point or step within a Tableau story, usually containing a view, dashboard, or text.
- [ ] A single mark in a scatter plot.
- [ ] A data connection.
