## How do you make a **dual-axis** chart? {#c-dfzoyf}

Put two measures on Rows (or Columns), then right-click the **second** pill > **Dual Axis**. Each measure keeps its **own axis and own Marks card**, so you can show one as bars and the other as a line.

## What does **Synchronize Axis** do on a dual-axis chart? {#c-dcmvdb}

Gives both axes the same range, so the two measures are on the same scale. Right-click the secondary axis > **Synchronize Axis**. Use it when both measures have the same units.

## How do you make a **combined (shared) axis** chart? {#c-n8d2gt}

Drag a second measure onto the **existing axis** and drop it when the two-ruler icon appears. Tableau replaces it with **Measure Values** and adds **Measure Names** to Color; both measures share one axis.

## Dual axis vs combined axis? {#c-lcc9nw}

**Dual**: two independent axes (left and right), a Marks card per measure, different mark types possible.

**Combined**: one shared axis, Measure Names / Measure Values, one mark type. Best when the measures use the same units.

## How many measures can you combine in a dual-axis chart, and in a combined axis? {#c-fxn0wx}

Dual axis: **two** axes. A combined axis can hold **many** measures on one axis.

## On a dual-axis chart, how do you change the mark type of just one measure? {#c-q5gd0h}

Open that measure’s own tab on the **Marks** card and change its mark type. The **All** tab changes both.

## How do you undo a dual axis? {#c-6v6406}

Right-click the second measure pill and untick **Dual Axis**.

## How do you hide the second axis on a dual-axis chart? {#c-ilw6l6}

Right-click the axis > untick **Show Header**.

## Exam-style: you want monthly Sales as bars and Profit Ratio (a %) as a line on the same chart. Dual or combined axis? {#c-xfjprc}

**Dual axis.** The measures have different units (money and %), so each needs its own axis and its own mark type.

## Exam-style: you want Sales and Profit as lines on one shared axis with a colour legend. What do you do? {#c-0yj8hw}

Drag Profit onto the Sales axis to make a **combined axis**. Measure Names goes to Color, which gives the legend.
