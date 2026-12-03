## How do you create a packaged workbook? {#c-ejrv9d}

**File** > **Save As** > **Tableau Packaged Workbook (.twbx)**, or **File** > **Export Packaged Workbook…**

## What does a `.twbx` include? {#c-6j6901}

The workbook plus **extracts**, **local file data** (Excel, CSV), **images** and custom shapes. It does **not** contain data from a live connection to a database server.

## Which free app opens a `.twbx` without editing it? {#c-mjl2tg}

**Tableau Reader**. It can open and interact with packaged workbooks but not edit them.

## How do you export a sheet or dashboard as an image? {#c-35gwl9}

**Worksheet** > **Export** > **Image…** or **Dashboard** > **Export Image…** (PNG, JPEG, BMP, EMF).

## How do you save a workbook as a PDF? {#c-3sp1ph}

**File** > **Print to PDF…** Choose **Entire workbook**, **Active sheet** or **Selected sheets**, plus paper size and scaling.

## How do you export to PowerPoint? {#c-seyxmc}

**File** > **Export As PowerPoint…** Each selected sheet, dashboard or story point becomes an **image** on its own slide.

## How do you open the underlying data of a view? {#c-ls4dfz}

Select marks > **View Data** in the tooltip, or **Analysis** > **View Data**, or right-click the view > **View Data**. The Data pane and Data Source page also have View Data icons.

## What tabs does the View Data window show? {#c-l1wi0o}

A **Summary** tab with the aggregated values in the view, and a tab per **table** with the underlying rows (or **Full Data** for a single-table source). Use **Show Fields** to add columns.

## How do you export the underlying data? {#c-9tdjig}

In View Data, click **Download** (CSV, all rows). Or **Worksheet** > **Export** > **Data…**, **Worksheet** > **Export** > **Crosstab to Excel**, or **Worksheet** > **Copy** > Data / Crosstab / Image.

## What does **Duplicate as Crosstab** do? {#c-itbjq4}

Creates a new sheet that shows the current view as a **text table**. Right-click the sheet tab, or **Worksheet** > **Duplicate as Crosstab**.

## How do you publish a workbook to Tableau Server or Tableau Cloud? {#c-l8d7hy}

**Server** > **Publish Workbook…** Sign in, then choose the project, name, tags, **permissions**, which sheets to include, **Show sheets as tabs**, how data sources are published (embedded or separate) and authentication.

## How do you publish a data source so others can reuse it? {#c-yvp25p}

**Server** > **Publish Data Source** > choose the source. Others then connect to it on Tableau Server or Cloud.

## What is special about saving to Tableau Public? {#c-olmmkw}

The workbook becomes visible to **everyone** on the internet, and its data must be an **extract**.

## Exam-style: a colleague needs to open exactly what you see. They have Tableau Desktop but can’t reach your files. What do you send? {#c-sujsa6}

A **packaged workbook (.twbx)**.

## Exam-style: your manager wants the rows behind the 2025 bar in Excel. What is the fastest way? {#c-yu0cut}

Right-click the bar > **View Data** > the table (Full Data) tab > **Download**, or **Worksheet** > **Export** > **Crosstab to Excel**.

## Exam-style: you need every dashboard of a workbook in one file for a printed report. What do you use? {#c-d6jksr}

**File** > **Print to PDF** with **Entire workbook** (or Selected sheets).
