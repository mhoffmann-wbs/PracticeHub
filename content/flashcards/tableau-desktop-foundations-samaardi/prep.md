## What does **Data Interpreter** do? {#c-lofjzc}

Cleans messy **Excel, CSV, PDF and Google Sheets** files: it skips titles, notes and blank rows, and finds the real table and headers. Turn it on with **Use Data Interpreter** on the Data Source page. **Review the results** opens an Excel file showing what it kept.

## What does **Pivot** do on the Data Source page? {#c-slkxv8}

Turns columns into rows. Select several columns (e.g. Jan, Feb, Mar) > right-click > **Pivot**. You get two new fields: **Pivot Field Names** and **Pivot Field Values**. Rename them, e.g. Month and Sales.

## When do you need to pivot data? {#c-0cai8x}

When the same kind of value is spread across many columns, for example one column per year or month. Tableau works best with one column per variable, so you pivot those columns into rows.

## How do you split “Smith, Anna” into a last name and a first name? {#c-7n8y9l}

Right-click the field > **Transform** > **Split** (automatic) or **Custom Split…** (choose the separator, e.g. a comma, and which parts to keep). Works on the Data Source page and in the Data pane.

## What is a data source filter, and where do you add it? {#c-lj16bu}

A filter that limits the rows for **every sheet** using that data source. Add it on the **Data Source page**, top right: **Filters > Add**. It works for live connections and extracts.

## Extract filter vs data source filter? {#c-qy0bk5}

An **extract filter** limits which rows go **into** the extract file.

A **data source filter** limits rows for all sheets using the data source, live or extract.

Both run before any filter on a worksheet.

## How do you point a workbook at a different data source with the same fields? {#c-yb3tk3}

**Data** menu > **Replace Data Source…** Sheets keep working if the field names match.

## How do you point a data source at a new copy of its file? {#c-52c8go}

On the Data Source page, use **Edit Connection** on the connection, or Data menu > *data source* > **Edit Data Source**, then pick the new file.

## How do you rename a table or connection on the Data Source page? {#c-3lq3hk}

Double-click its name (or right-click > **Rename**). Renaming a data source in the Data pane works the same way and doesn’t change the file.

## Exam-style: an Excel export has a logo, two title rows and a total row at the bottom. Tableau reads the headers as F1, F2, F3. What do you try first? {#c-bssk8k}

Turn on **Data Interpreter**. Then exclude the total row with a filter if it remains.
