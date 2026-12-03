## What happens when you double-click a field with a geographic role, like State? {#c-jkjq25}

Tableau puts **Longitude (generated)** on Columns and **Latitude (generated)** on Rows, puts State on **Detail**, and draws a map with one mark per state. The default is usually a **point (symbol) map**.

## How do you build a symbol (proportional) map? {#c-m6sghv}

Build a map, then drag a measure to **Size** (and optionally Color). Mark type: **Circle** or Automatic.

## How do you build a filled map? {#c-zr8ntd}

Put a geographic field on Detail and set the mark type to **Map**. Drag a measure to **Color** to shade each area.

## Which geographic roles can’t be shown as a filled map? {#c-croi1f}

Points such as **City** and **Airport**. Filled maps need areas such as countries, states, counties or postcodes.

## Symbol map vs filled map: when do you use each? {#c-ymcqa9}

**Symbol map** (circles sized by a measure): comparing amounts at points.

**Filled map** (areas coloured by a measure): showing a rate or value per region, such as profit ratio by state.

## What is a **density map** and when do you use it? {#c-yz3uaa}

Mark type **Density**: overlapping points become a heat surface coloured by how many are close together. Use it for many points in a small area, e.g. thousands of customer locations. Adjust **Color > Intensity**.

## How do you map your own latitude and longitude columns? {#c-i2ghrq}

Make sure the fields have the **Latitude** and **Longitude** geographic roles (Tableau usually detects them by name). Put Longitude on Columns and Latitude on Rows as **dimensions**, or put an ID on Detail so you get one mark per point.

## Some cities don’t appear on the map. How do you fix it? {#c-0akie0}

Click the **“N unknown”** indicator at the bottom right, or **Map** > **Edit Locations…**, to match names Tableau didn’t recognise. Adding State or Country to the view also helps with ambiguous names.

## Where do you change the background map style and map layers? {#c-2idvw4}

**Map** > **Background Maps** (e.g. Light, Dark, Streets, Satellite) and **Map** > **Map Layers…** (borders, labels, coastlines, data layers).

## How do you stop viewers from panning and zooming a map? {#c-2kzyst}

**Map** > **Map Options…**: untick **Allow pan and zoom** (you can also hide the map search and toolbar there).

## Exam-style: you need a map coloured by profit ratio per country. Symbol or filled map? {#c-fzk9li}

A **filled map** with Profit Ratio on Color. A ratio is a rate, so area colour reads better than circle size.
