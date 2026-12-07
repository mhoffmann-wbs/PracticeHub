# Warmups

Warmups are short exercises in SQL or Python that run right in your browser, on real data. You write code, run it, and check it against the reference solution. Open [Warmups](#/warmups) to see the list. Where warmups belong to a **Set**, such as one course's warmups, you can filter the list by it.

## What a warmup looks like

A warmup has an introduction and several tasks. Each task has a prompt, a code editor and a row of buttons:

::example warmup-task

Warmups can belong to a series, so you can move from one part to the next. The header shows how many tasks you have solved.

## SQL warmups

SQL warmups use a dataset about museums. The database runs in your browser (SQLite via sql.js), so nothing is sent anywhere. The first visit downloads the database, which can take a moment; after that your browser keeps it. Above the first task you find the tables with their columns; **Preview** shows a table's first rows and **Hide preview** closes them again. **Show diagram** draws how the tables belong together:

::example schema-diagram

Each box is a table with its columns: **PK** marks the primary key, **FK** a foreign key that refers to another table's key (**PF** is both). A line joins a foreign key to the key it refers to. At the table with the foreign key, the fork means "many rows here can belong to one row there"; at the other end a bar means "exactly one" and a circle "possibly none" (the key may be empty). Join tables along these lines, for example `works.artist_id = artists.artist_id`. If a database declares no foreign keys, the lines are dashed: they are guessed from column names like `artist_id`.

Note that the browser runs SQLite, not MySQL. Most date and string functions work, but things like stored procedures, `CALL` or user variables do not; the page warns you when you use one.

## Python warmups

Python warmups run in Pyodide, a Python that lives in your browser. The first start takes a while (the page names each package it loads), later visits are faster. Things to know:

- A setup block runs automatically and is shown collapsed.
- All tasks share one notebook namespace: a variable from task 1 is available in task 2.
- Plots made with matplotlib or seaborn appear below the code.
- Datasets are files under `/data/`, for example `pd.read_csv("/data/example.csv")`. The task or setup tells you the file name.
- If you press **Stop**, a run times out or you press **Restart Python**, the namespace is empty again. Tasks that build on earlier ones then offer **Run all above**.
- Python warmups need a connection, because Pyodide loads from a CDN.

## Running, checking, solving

Write your code and press **Run** or use **Ctrl+Enter** (**Cmd+Enter** on a Mac). You see the result as a table, printed output or a figure. Error messages come with a hint about what to look at, such as the table or column name.

**Check** compares your work with the reference solution. For SQL that means the result; it tells you if columns, rows or the order differ. For Python it compares a variable, the printed output, or runs the task's own checks, and says what is different. When it passes, the task is marked **Solved**. Some tasks have no automatic check; press **Mark as done** yourself.

## Hints and solutions

**Hint** opens a small tip. **Show solution** reveals the reference solution (and alternatives) after asking whether you want to see it before trying. **Copy into the editor** puts it in your editor, and **Hide solution** closes it again. Your instructors can see how many checks and viewed solutions a task has, so use them freely when you are stuck.

## Bonus tasks

Tasks tagged **Bonus** are optional extras. They do not count towards the 100 percent of a warmup.

## Where your code is kept

Your code per task is saved in this browser while you type, so you can close the tab and continue later. Which tasks you solved is part of your progress (see [Progress](#/guide/students/progress)). Other devices do not have your code.

To do a warmup again from the beginning, press **Start over** next to the number of solved tasks. Your code goes back to the starters and no task counts as solved, so the warmup no longer shows under **Continue** on [Today](#/guide/students/today). Your instructors still see the checks and solutions you viewed before. A finished warmup keeps its result and has no **Start over**.
