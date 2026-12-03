# The dashboard

The dashboard shows how a batch is doing: who has practised what, where students struggle, and who has gone quiet. Open **Batches**, choose a batch and use the tabs **Overview**, **Weak topics** and **Members & passwords**.

## The overview

The **Overview** is a table of students × items. Each row is a student, each column an item the batch has used or that is shared with it. The first columns show each student's **Completion**, **Score**, time, last activity and streak. Items shared with the batch are marked **shared**.

Each cell is coloured by how far the student has come with the item. The legend shows what the levels mean, and a small number in a cell is the score of a quiz; a tick means done. Cells of items a student has not started are empty. Hover a cell to see the details. The last row, **Batch**, shows for each item how many students opened it and how many finished.

::example dashboard-legend

Use the filters above the table to narrow it down: by **Type**, course and topic, by **Active from** and **Active until** dates, or **Shared only**. **Sort by** name, last activity, completion or score. The date range looks at each item's last activity, since the summaries keep no history. The page also tells you how many documents it loaded, and **Refresh** reloads it.

## Weak topics

The **Weak topics** tab ranks the topic tags of the batch's items with the weakest first, with correctness and completion for each. Items nobody has started count as zero completion.

By default correctness comes from item scores. Choose **Use question-level results** to read every quiz attempt of the batch and use each question's result instead, which is more precise but takes longer to load. Below the ranking, a heatmap shows **Topics × students**. A topic's page lists everything tagged with it, so you can share a fitting item with the batch as a follow-up.

::example weak-topics

## Student pages

Choose a student's name to see their page: time per section, items in progress and completed, their quiz attempts (self-paced, timed or live) and a timeline of recent activity. Use it for a conversation about one person.

## Item pages

Choose an item's column title to open its page. **Results across the batch** shows what is specific to its type:

- Quizzes: how many students attempted it, each student's latest and best result re-scored with the answer key, and statistics per question.
- Flashcard packs: the **Hardest cards**, ranked by how often students forgot them.
- Warmups: tasks with the most failed checks and viewed solutions first.

Below that you see every student's completion, score, time and last activity for the item, and **Open** takes you to the item itself.

## Inactive students

Under the overview, **Inactive students** lists who has not practised for a number of days. Pick the period under **No practice for**. People who never practised are listed as such.

## Exports

Overview, weak topics and the other tables have a **Download CSV** button. Choose the **CSV format** first: comma works for Google Sheets and most Excel installations, semicolon for German Excel.

## Guests

Guests appear with their alias and a **Guest** tag. Their practice stays in their own browser, so their overview row reads that it is not shared. Guests are left out of the batch totals, the weak topics and the inactive list, but you see their timed quizzes and live sessions on their page. CSV exports have a **Guest** column.

Back to [batches](#/guide/instructors/batches) or on to [creating content](#/guide/instructors/content).
