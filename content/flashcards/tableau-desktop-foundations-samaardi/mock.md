## {#c-idfegk}

Exam-style: which file type contains both the workbook and its extract?
- A. .twb
- B. .twbx
- C. .tds
- D. .hyper
???
**B. .twbx.** A `.twb` has no data, a `.tds` is data source metadata, and a `.hyper` is only the extract.

## {#c-jh2jz4}

Exam-style: two tables are at different levels of detail. Which way of combining them avoids duplicated values?
- A. Inner join
- B. Full outer join
- C. Relationship
- D. Union
???
**C. Relationship.** Tableau queries each table at its own level of detail.

## {#c-yos61t}

Exam-style: which TWO can you do on the Data Source page? (Choose 2)
- A. Pivot columns
- B. Add a reference line
- C. Add a data source filter
- D. Create a story
???
**A and C.** Reference lines and stories are made in worksheets and stories.

## {#c-h3szo7}

Exam-style: you want to show “NY” as “New York” in every view without changing the data. What do you use?
- A. Group
- B. Alias
- C. Set
- D. Calculated field
???
**B. Alias.** It changes how a value is displayed.

## {#c-x3aglp}

Exam-style: which pill colour means a field is continuous?
- A. Blue
- B. Green
- C. Grey
- D. Orange
???
**B. Green.** Blue is discrete; grey marks a context filter.

## {#c-eh59ey}

Exam-style: which chart needs at least two measures and no dimension?
- A. Bar chart
- B. Scatter plot
- C. Pie chart
- D. Highlight table
???
**B. Scatter plot** (one measure on each axis).

## {#c-mgeitb}

Exam-style: a Top 10 filter on customers ignores a State filter. What do you do with the State filter?
- A. Make it a measure filter
- B. Add it to context
- C. Make it a table calculation filter
- D. Show it as a slider
???
**B. Add it to context**, so it runs before the Top N filter.

## {#c-jxqv7u}

Exam-style: which is a table calculation?
- A. COUNTD
- B. Percent of Total
- C. DATEDIFF
- D. IFNULL
???
**B. Percent of Total.** The others are ordinary functions in calculated fields.

## {#c-7di89n}

Exam-style: which object lets a viewer change a value used in a calculation?
- A. Set
- B. Group
- C. Parameter
- D. Bin
???
**C. Parameter.**

## {#c-z7adqs}

Exam-style: which TWO create a group? (Choose 2)
- A. Select headers and click the paperclip
- B. Right-click a dimension > Create > Group
- C. Drag a field to Detail
- D. Add a reference band
???
**A and B.** You can also select marks and use the paperclip in the tooltip.

## {#c-icx97t}

Exam-style: what does Tableau create when you choose Histogram in Show Me with Quantity selected?
- A. A set
- B. A bin field
- C. A group
- D. A parameter
???
**B. A bin field** (Quantity (bin)) on Columns, with the count on Rows.

## {#c-g9zknl}

Exam-style: which action type changes the members of a set?
- A. Filter
- B. Highlight
- C. Change Set Values
- D. Go to URL
???
**C. Change Set Values** (a set action).

## {#c-61w98c}

Exam-style: which is NOT a dashboard size option?
- A. Fixed size
- B. Automatic
- C. Range
- D. Proportional
???
**D. Proportional.** The options are Fixed size, Automatic and Range.

## {#c-76zxnn}

Exam-style: which TWO formats can you export a dashboard to directly from Tableau Desktop? (Choose 2)
- A. PDF
- B. PowerPoint
- C. Word
- D. MP4
???
**A and B.** File > Print to PDF, and File > Export As PowerPoint. Images are also possible.

## {#c-txt7sx}

Exam-style: you add Category to a view of SUM(Sales) by Region. What happens to the SUM(Sales) values?
- A. They stay the same
- B. They split into smaller values per Region and Category
- C. They become averages
- D. They turn into a table calculation
???
**B.** Adding a dimension makes the view more detailed, so each mark aggregates fewer rows.

## {#c-x5eqdq}

Exam-style: which is a discrete date part?
- A. MONTH(Order Date) shown as May 2025
- B. MONTH(Order Date) shown as May, combining all years
- C. Exact Date
- D. DATETRUNC on a green pill
???
**B.** A date part combines the same month from every year.

## {#c-ck8j8y}

Exam-style: which filter runs FIRST?
- A. Context filter
- B. Dimension filter
- C. Data source filter
- D. Measure filter
???
**C. Data source filter** (only extract filters run earlier).

## {#c-5nqyis}

Exam-style: a measure in a dual-axis chart needs its own mark type. Where do you change it?
- A. Its own tab on the Marks card
- B. The All tab
- C. Format > Workbook
- D. The Analytics pane
???
**A.** Each measure in a dual-axis chart has its own Marks card tab.

## {#c-9nosj4}

Exam-style: which TWO are geographic roles in Tableau? (Choose 2)
- A. ZIP Code/Postcode
- B. Street address
- C. Country/Region
- D. Time zone
???
**A and C.** Tableau doesn’t geocode street addresses or time zones.

## {#c-mhw5q5}

Exam-style: what does Data Interpreter help with?
- A. Writing calculations
- B. Cleaning messy Excel, CSV, PDF or Google Sheets files
- C. Choosing chart types
- D. Publishing to Tableau Server
???
**B.**

## {#c-2mznh4}

Exam-style: which sort keeps the order when the data changes, because it follows a rule?
- A. Manual sort
- B. Computed sort
- C. Data source order
- D. Dragging headers
???
**B. Computed sort**, e.g. by SUM(Sales) descending.

## {#c-5zwbgi}

Exam-style: in View Data, which tab shows the aggregated values that are in the view?
- A. Summary
- B. Full Data
- C. Details
- D. Marks
???
**A. Summary.** The table tabs (or Full Data) show the underlying rows.

## {#c-2c3qu7}

Exam-style: which option makes a filter card list only values still possible after other filters?
- A. All values in database
- B. Only relevant values
- C. Show Apply button
- D. Include null values
???
**B. Only relevant values.**

## {#c-0vcaze}

Exam-style: which TWO apply to a live connection? (Choose 2)
- A. Data is always current
- B. Works offline
- C. Speed depends on the source database
- D. Data is stored in a .hyper file
???
**A and C.** Working offline and .hyper files belong to extracts.
