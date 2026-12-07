# Assignments

Give a batch a task, collect text and file submissions, rate them and send them back with feedback. Find it under **Assignments** in the navigation, with the tabs **My assignments** and **All**. Submissions waiting for your rating are listed under **Reviews** in the instructor part of the navigation, whose badge counts them.

## Creating an assignment

Choose **New assignment**, or **New assignment** on the **Assignments** card of a batch overview. The form asks for:

- **Batch** and **Title**.
- **Task (Markdown)**: the task text.
- **Due date** (optional): late submissions are accepted and marked **Late**.
- **Optional (students may hand it in but don't have to)**: an optional assignment is never late or missing.
- **Students answer with**: **Text**, **Files** or **Text and files**. For files, tick the **Allowed file types**; none ticked means all of them.
- **Show the rating to students**: feedback is always shown, the rating only if you tick this. Untick it later and students no longer see ratings already given.
- **Resources**: link library items with **Link a library item…** and **Add**.
- A starter file students can download, up to 1 MB compressed.
- **Reviewers**: see below.
- **Group submission** and **Peer review**: see below.

Choose **Publish** to hand it out, or **Save as draft** to finish it later. A draft can be removed with **Delete draft**. Published assignments are not deleted but archived with **Archive**; **Show archived** lists them and **Restore** brings one back. **Copy to batch…** copies an assignment to another batch as a draft, without groups or peer reviews: check it and publish it.

## Reviewers

Add co-instructors under **Reviewers**. Only reviewers see the assignment's submissions under **Reviews** and on its badge, and only they can edit and rate it. Every other instructor can still read the assignment and the submissions, but sees a notice that they aren't one of its reviewers.

## Groups

Tick **Group submission (one submission per group)** to let students hand in as groups. Set the **Number of groups** and choose **Make random groups**, or add groups and assign each student by hand. Every member can hand in and change the group's one submission, and the rating counts for all of them. Students who are in no group are listed so you can add them. Once students have handed in, an assignment can't switch between group and individual submissions any more, and groups that have handed in are locked: nobody moves into or out of them (their submission belongs to its members).

## Peer review

Under **Peer review** choose how many reviews each student writes, from 0 to 3. Nothing happens until you press **Hand out peer reviews** on the assignment page, which needs at least two submissions. Only students who handed in take part, they review each other anonymously, and the handing out can't be redone.

## Following the submissions

The assignment page shows every student, or every group, with a status: **To do**, **Submitted**, **Rated**, **Sent back**, and the **Late** tag. Use **Filter by status** to narrow the list and export it as CSV. **Review** opens a submission.

::example task-list

The example shows how students see their list, with the same tags. In the batch, the overview has an **Assignments** card, and each student's page lists their assignments with status and rating. See [the dashboard](#/guide/instructors/dashboard).

## Storage

Submitted files are stored in the app's database, whose free plan holds 1 GiB for everything. The **Storage** card on an assignment estimates what it takes (zipped files of every round, plus texts) and how much of the 1 GiB that is. On the list of assignments, **Estimate storage** adds up all assignments and shows each one's share.

**Download all files** saves every submission's current files as one zip, with a folder per student or group. Once an assignment is archived, **Delete files…** removes its files in every round to free storage; texts, ratings and feedback stay, and a file that was deleted says so when someone opens it. Download the files first if you want to keep them.

## Automatic checks

For Python and SQL assignments you can let the app check every submission. Under **Automatic checks** in the form, choose **Python** or **SQL**, a **Dataset** and, for Python, the **Packages**, then add checks:

- **Python:** the student's code runs first (their `.py` files, else the code cells of their notebook, else Python code blocks in their text, with the dataset's files under `/data/`). Each check's asserts then run on its variables, for example `assert len(df) == 120, "expected 120 rows"`.
- **SQL:** the student's SQL (their `.sql` files, else SQL code blocks in their text) is split into statements. Each check names a **Statement** and compares its result with your solution query; tick **Row order matters** or **Match columns by name** where needed.

The checks run in your browser, one submission after another, when a reviewer opens the assignment or a submission; they run again when a student hands in a new round or you change the checks. The assignment page shows a **Checks** column (for example 3/4), and the review page lists each check with the failing assert or the difference, and a **Run again** button. Students never see the checks or their results: they suggest a rating, and you decide.

## Rating

The review page shows the answer: text is rendered, and files can be shown in the app (code highlighted, notebooks with their outputs, CSV as a table, Markdown, images) or downloaded. Choose a **Rating**, write **Feedback** and press **Save rating**.

::example task-rating

- **Correct/Complete**, **Partial** and **Wrong/Missing** are the three ratings. A student who handed in nothing can still be rated, for example as **Wrong/Missing**.
- **Rate and send back** returns the work with a **New due date**: the student hands in another round, and earlier rounds stay visible.
- With peer reviews, the reviews of that submission appear with the reviewers' names. Students only see them anonymously.
- Links with the names of the previous and next student move through the submissions. After saving, the page jumps to the next submission waiting for you.

Students see their side in [Assignments](#/guide/students/assignments).
