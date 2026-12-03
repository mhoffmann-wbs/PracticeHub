## How do you rename a field, and does it change the source? {#c-d9ue0a}

Right-click > **Rename**, or double-click the name. Only the name in Tableau changes, not the source data.

## What is an alias? {#c-su1wol}

A display name for a **value** (member) of a dimension, e.g. show “CA” as “California”. Right-click the field > **Aliases…** It changes labels only, not the data.

## Which fields can’t have aliases? {#c-oq2j7z}

**Measures**, **continuous dimensions** and **dates**. Aliases work only for members of discrete dimensions.

## How do you assign a geographic role? {#c-rvkpmp}

Right-click the field > **Geographic Role** > choose one. The field’s icon becomes a **globe**, and Tableau generates **Latitude (generated)** and **Longitude (generated)**.

## Name some geographic roles. {#c-58fioa}

Airport, Area Code (U.S.), CBSA/MSA (U.S.), City, Congressional District (U.S.), Country/Region, County, NUTS Europe, State/Province, ZIP Code/Postcode. Plus **Latitude** and **Longitude** for your own coordinates.

## Name the data types in Tableau and their icons. {#c-yn4c0e}

- **String**: Abc
- **Number** (decimal or whole): #
- **Date**: calendar
- **Date & Time**: calendar with a clock
- **Boolean**: T|F
- **Geographic**: globe

## How do you change a field’s data type? {#c-mddv79}

Click the data type **icon** next to the field (Data pane or Data Source page) and pick a new type, or right-click > **Change Data Type**.

## Which default properties can you set on a **measure**? {#c-wws7ea}

Right-click > **Default Properties** > **Comment**, **Color**, **Number Format**, **Aggregation**, **Total Using**.

## Which default properties can you set on a **dimension**? {#c-024hla}

**Comment**, **Color**, **Shape**, **Sort** and **Aliases**.

## Which default properties are special to **date** fields? {#c-s590uc}

**Date Format** and **Fiscal Year Start**.

## Why set default properties instead of formatting each sheet? {#c-n5tq2c}

They apply to **every new view** that uses the field, so Profit is always currency and Ship Mode always gets the same colours across the workbook.

## How do you make a numeric field like Postal Code a dimension? {#c-nji0k4}

Right-click > **Convert to Dimension** (or drag it above the line). Use **Convert to Discrete** to make its pill blue.

## How do you hide fields you don’t need? {#c-imkbr2}

Right-click > **Hide**. Show them again with the Data pane menu > **Show Hidden Fields**. Hidden fields are left out when you create an extract.

## How do you organise a long Data pane with folders? {#c-ckngzy}

Data pane menu > **Group by Folder**, then right-click > **Folders** > **Create Folder…** and drag fields into it.

## What is the field “Orders (Count)”? {#c-mxv8v1}

A generated measure that counts the rows of the Orders table. Before Tableau 2020.2 it was called **Number of Records**.

## What does an **=** sign before a field’s icon mean? {#c-gvz0si}

It is a **calculated field** created in Tableau, not a column from the source.

## Exam-style: every new chart shows Profit as 12345.678. How do you show it as $12,346 everywhere? {#c-xbkr5k}

Right-click Profit > **Default Properties** > **Number Format…** > **Currency (Custom)** with 0 decimals.
