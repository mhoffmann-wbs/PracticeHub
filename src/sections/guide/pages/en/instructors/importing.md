# Importing content

You do not have to type everything yourself. The app imports quizzes, flashcards, warmups and datasets from files you already have, checks them in your browser and publishes them as a pull request. How publishing works is explained in [Creating and publishing content](#/guide/instructors/content).

## Mentimeter quizzes

Export your results from Mentimeter as an Excel file (.xlsx). In the app, open **New library quiz** on [Publishing](#/publishing) and switch to the **Import** tab, next to **Form** and **Markdown**. Choose the file and the quiz opens in the form. Questions, choices and correct answers are taken over (choice and quiz competition slides); votes are not. A slide nobody voted on in one session gets its choices from another session in the same file. Add courses and topics, check the answers, and use **Publish to library**.

From a terminal you can do the same with a script:

```bash
npm run import:mentimeter -- export.xlsx content/quizzes/my-quiz.md --title "My quiz" --strip-hints
```

Then set courses and topics in the file's header and run `npm run content:check`. The **Import** tab also accepts a quiz file (.md), for example one someone shared with you. **Import** on the quizzes page does the same for your own quizzes; from there, **Publish to library** takes a quiz into the library.

## A student's shared quiz

Students can share their own quizzes as a link. When you open such a link, an **Add to the library…** button is available to you. It opens the editor with the quiz, set to hidden and without the student as author, with a notice to check questions, answers, courses and topics. Publishing opens a pull request with one new quiz file; share it with a batch or make it public once you are happy with it.

## Flashcards

Under [Flashcards](#/flashcards), **Import** accepts:

- prep-app JSON files or a GitHub folder of them (you choose one subtopic per objective or per task)
- a single-page flashcard web page (.html)
- CSV or TSV from Anki or Quizlet, with front, back and optionally a subtopic
- a pack file (.zip) downloaded from PracticeHub, with its images

You can load files or paste a link. After import, **Save to my packs** keeps the pack in your browser; **Edit and publish to the library** opens it in the pack editor, where you can fix titles, regroup cards and publish. A pack imported from a link remembers it, and the **Source** panel can later check the link for changes and pull selected ones in.

## Warmups

Choose **Import warmups** on the warmups page. You can bring:

- a SQL script with one block per course day (`-- SQL-2 Warmup: …`) and numbered task comments
- a Jupyter or Colab notebook (.ipynb) or a `.py` file with `# %%` cells and headings like "Exercise 1: …"

Add the same file with solutions under **With solutions (optional)** to import those too. The imported warmups are listed with their task counts; open one with **Open in the editor** or use **Publish all as one pull request**. Check the tasks first: say which columns a result should have (SQL) or which variable holds it (Python), so **Check** can compare.

If a notebook's setup reads data from a web address, the page offers **Snapshot into a dataset**, which stores a copy in the repository. Confirm that the data has no personal data, because the repository is public.

## Datasets

Open **Datasets** from the warmups page and choose **New dataset**. Under **Data** you can upload:

- a MySQL dump (.sql) for SQL warmups
- data files (.csv, .tsv, .json, .txt) for Python, which read them under `/data/`
- CSV files or an Excel workbook (one CSV per sheet) to turn into SQL tables

Everything is converted and checked in your browser; you see the tables, row counts and database size, and problems such as failing statements before you publish. Confirm that you checked the data for personal data and publish. The folder name becomes the dataset's id and does not change later, because warmups refer to it.
