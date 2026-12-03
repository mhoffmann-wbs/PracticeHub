## Name the main parts of the Tableau Desktop workspace. {#c-8nn6o5}

- **Toolbar** across the top
- **Side Bar** with the **Data pane** and **Analytics pane**
- **Cards and shelves**: Columns, Rows, Pages, Filters, Marks
- The **view** (canvas)
- **Sheet tabs** and the **Data Source** tab at the bottom
- The **status bar** at the very bottom

## What three panes does the Start page have? {#c-e81xmi}

**Connect** (To a File, To a Server, Saved Data Sources), **Open** (recent workbooks) and **Discover** (training and resources). The Tableau icon on the toolbar takes you back to it.

## How is the Data pane organised in Tableau 2022.3? {#c-vloj0h}

Fields are grouped **by table**. Inside each table, **dimensions** are above a grey line and **measures** below it. Parameters have their own section at the bottom. Generated fields such as Measure Names, Measure Values and Latitude/Longitude (generated) also appear.

## What are the shelves in a worksheet? {#c-favtsz}

**Columns**, **Rows**, **Filters** and **Pages**, plus the **Marks** card. Fields on Columns make columns across the view; fields on Rows make rows down the view.

## What does the **Pages** shelf do? {#c-wy1ewp}

Splits the view into a series of pages, one per value of the field (e.g. one page per month). A player control lets you step or play through them, like an animation.

## What does the status bar show? {#c-raicio}

Information about the view, e.g. **“48 marks, 12 rows by 4 columns, SUM(Sales): 2,297,201”**, plus descriptions of menu items. Show or hide it with **Window > Show Status Bar**.

## What is the **special values indicator**, e.g. “12 nulls”? {#c-knpvn7}

A small label at the bottom right of a view. It appears when a field has **null values**, **unknown geographic locations**, or zero/negative values on a log axis. Click it to filter the values, show them at a default position, or edit locations.

## How does **Show Me** mark its recommended chart? {#c-2bz2t6}

With an **orange outline**. Charts you can’t build with the selected fields are greyed out. Open Show Me with the toolbar button or **Ctrl+1**.

## What do **Pause Auto Updates** and **Run Update** do? {#c-rim8um}

**Pause Auto Updates (F10)** stops Tableau from querying after every change, which helps with large data. **Run Update (F9)** runs the query once while updates are paused.

## What does the toolbar **Clear** button do? {#c-rnkvrt}

Clears the worksheet. Its drop-down clears only **filters**, **formatting**, **sizing** or **axis ranges**. Shortcut to clear the sheet: Alt+Shift+Backspace.

## What does the toolbar **New Worksheet** drop-down let you create? {#c-xiwtkp}

A new **worksheet**, **dashboard** or **story**. Shortcut for a new worksheet: **Ctrl+M**. You can also use the three icons next to the sheet tabs.

## What happens when you **right-drag** a field onto a shelf? {#c-1ypykn}

The **Drop Field** menu opens, so you choose exactly what to add, e.g. MONTH(Order Date) as a continuous value, or AVG(Sales) instead of SUM(Sales). On a Mac, use Option-drag.

## How do you copy a pill from one shelf to another? {#c-3kfzn7}

Hold **Ctrl** (Windows) or **Command** (Mac) while you drag it. Without Ctrl the pill moves.

## How do you open presentation mode? {#c-fa4e0x}

**F7** (or Ctrl+H), or the **Presentation Mode** toolbar button. It hides everything except the view.

## Match the shortcuts: Ctrl+D, Ctrl+M, Ctrl+W, F5, Ctrl+E. {#c-8pnblu}

- **Ctrl+D** connect to data
- **Ctrl+M** new worksheet
- **Ctrl+W** swap rows and columns
- **F5** refresh the data source
- **Ctrl+E** describe sheet

## How far back can **Undo** go? {#c-b52k6a}

Back to the last time you **opened** the workbook, even past a save. Ctrl+Z undoes, Ctrl+Y redoes.

## What does the **Fix Axes** toolbar button do? {#c-sq4m5s}

Switches an axis between a **fixed** range and an **automatic** one, so the axis doesn’t jump when filters change.
