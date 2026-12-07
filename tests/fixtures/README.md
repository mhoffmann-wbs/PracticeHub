# Importer fixtures

The original example inputs from planning, kept as test inputs for the importers. Their formats are described in the step files that use them.

| File | Format | Used by |
|---|---|---|
| `quizzes/mentimeter-uml.xlsx` | Mentimeter results export (voters sheet + one sheet per session; voters are numbers, no names) | [step 5](../../docs/plan/05-quizzes-self-paced.md#mentimeter-importer) |
| `flashcards/clf-c02-1.1.json` | Prep-app JSON cards, from `mhoffmann-wbs/CLF-C02_prep` `src/content/flashcards/1.1.json` | [step 9](../../docs/plan/09-flashcards.md#importers-srccontentimporters) |
| `flashcards/pcep-1.1.1.json`, `pcep-2.2.1.json` | Prep-app JSON with code cards (`code`, `output`, `raises`), from `mhoffmann-wbs/PCEP_prep` `src/content/flashcards/` | step 9 |
| `flashcards/pcep-blueprint.ts.txt` | That app's `src/content/blueprint.ts` (renamed so it isn't linted or compiled), for subtopic titles | step 9 |
| `flashcards/tableau-excerpt.html` | Trimmed excerpt (7 cards) of the single-page Tableau flashcard app by Samaardi | step 9 |
| `warmups/sql-museum.sql`, `sql-museum.solution.sql` | MySQL warmup tasks, and the same with solutions | [step 10](../../docs/plan/10-warmups-sql.md) |
| `warmups/python-kmeans.ipynb` | Colab notebook with exercises and hints, no solutions | [step 11](../../docs/plan/11-warmups-python.md) |
| `warmups/foods.csv` | A few made-up rows, uploaded in place of the notebook's Google Sheet | step 40 |
