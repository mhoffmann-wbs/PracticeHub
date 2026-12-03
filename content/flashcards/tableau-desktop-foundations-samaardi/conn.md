## What is the difference between a live connection and an extract? {#c-4wxjqy}

**Live**: Tableau sends queries straight to the source every time the view changes. Data is always current; speed depends on the database.

**Extract**: a compressed snapshot of the data saved in a `.hyper` file. Usually faster, works offline, but is only as current as its last refresh.

## Give three reasons to use an extract instead of a live connection. {#c-gcfkd5}

- The source is slow, or you don’t want to load the production database
- You need to work **offline** or share a packaged workbook without database access
- You only need part of the data (extract filters, aggregation, hidden fields)

Workbooks on **Tableau Public** must also use extracts.

## When is a live connection the better choice? {#c-anuep5}

When people need **real-time** data, when the database is already fast, or when security rules don’t allow copying data out of the source.

## How do you create a live connection to an Excel file? {#c-9432py}

Start page **Connect** pane > **Microsoft Excel** > choose the file. Drag a sheet onto the canvas. **Live** is the default on the Data Source page.

## Where do you choose between Live and Extract when you connect? {#c-iu04ip}

On the **Data Source page**, top right: the **Connection** options **Live** / **Extract**. Click **Edit** next to Extract to set its options.

## How else can you create an extract after you have started building views? {#c-1irbu0}

**Data** menu > *data source name* > **Extract Data…**, or right-click the data source in the Data pane > **Extract Data…**

## What file extension does a modern Tableau extract use? {#c-65sazg}

`.hyper` (since Tableau 10.5). Older versions used `.tde`.

## What options can you set when you create an extract? {#c-vxcxmy}

- **Filters** (extract filters) to keep only some rows
- **Aggregate data for visible dimensions**, optionally rolling dates up to a level
- **Number of rows**: All rows (with optional incremental refresh), Top N, or Sample
- **Hide All Unused Fields**
- Store data as a single table or multiple tables

## Full refresh vs incremental refresh of an extract? {#c-goc1fl}

**Full refresh** replaces all the data in the extract.

**Incremental refresh** only adds rows that are new since the last refresh, based on a column that increases, such as a date or ID. It does **not** update changed or deleted rows.

## How do you refresh an extract in Tableau Desktop? {#c-d84mz6}

**Data** menu > *data source* > **Extract** > **Refresh**, or right-click the data source > **Extract** > **Refresh**.

## How do you switch an extract back to a live connection? {#c-reyxr7}

Right-click the data source > **Extract** > **Remove**, or untick **Use Extract**, or choose **Live** on the Data Source page.

## What does a `.tds` file save? {#c-qz93xo}

The **connection information and metadata**: file path or server, renamed fields, aliases, groups, sets, calculated fields, default properties and folders.

It contains **no data**, so the user still needs access to the original source.

## `.tds` vs `.tdsx`? {#c-9eay21}

`.tds` = data source definition only (metadata).

`.tdsx` = **packaged** data source: the `.tds` plus local data (an extract or local file), so someone without access to the original can open it.

## How do you save a data source with its metadata so you can reuse it? {#c-lh6rhc}

Right-click the data source in the Data pane > **Add to Saved Data Sources…** It saves a `.tds` (or `.tdsx`), which then appears under **Saved Data Sources** on the Connect pane.

## Match the file types: `.twb`, `.twbx`, `.tds`, `.tdsx`, `.hyper`, `.tbm`. {#c-qgmy2v}

- `.twb` workbook (**no data**)
- `.twbx` **packaged workbook**: workbook + extracts, local files, images
- `.tds` data source metadata
- `.tdsx` packaged data source
- `.hyper` extract
- `.tbm` bookmark (one worksheet)

## What are the groups in the Connect pane? {#c-v6b0l3}

- **To a File**: Microsoft Excel, Text file, JSON file, PDF file, Spatial file, Statistical file, and more
- **To a Server**: databases and cloud sources
- **Saved Data Sources**: e.g. Sample – Superstore and your own `.tds` files

## How do you create one data source that uses more than one connection? {#c-lpk1rw}

On the Data Source page, click **Add** next to **Connections** and connect to a second source. You can then relate or join tables across the two sources (a **cross-database** join). Each connection gets its own colour.

## Exam-style: you send a colleague a `.twb` built on an Excel file on your laptop. They see no data. Why, and what should you send? {#c-xyj7wa}

A `.twb` has no data, only a link to *your* file path. Send a **packaged workbook (`.twbx`)**, which includes the Excel file or extract.

## Exam-style: a dashboard on a slow database takes 30 seconds to load, and the data only changes once a day. What do you change? {#c-8cyp24}

Use an **extract** and refresh it once a day (for example on a schedule on Tableau Server). Queries then run against the fast `.hyper` file instead of the database.
