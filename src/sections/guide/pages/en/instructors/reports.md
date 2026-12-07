# The reports inbox

Students report problems in questions, cards, tasks and whole pages. You find them in **Reports** in the navigation. A badge there shows how many are open. Students see this from their side in [Reporting a problem](#/guide/students/reports).

## Reading a report

The inbox has two tabs: **Open** with a count, and **Answered**. Reports are grouped by item, newest first. Each report shows the reporter's name, the category, the details, and the item's text at the time of the report. If the item changed since, you see "Content changed since". A report on a whole page has the tag **Whole page**. Answered reports can be removed with **Delete**; the student who sent one then no longer sees it or your reply.

::example report

## Fixing the content

Press **Open in editor**. The editor opens at the reported question, card or task and highlights it. For a whole-page report, the editor just opens the item. Make the fix and publish as usual; the pull request description lists the report ids that it answers (see [Creating content](#/guide/instructors/content)).

If you publish from a report, the reports are linked to the pull request and show "Fix in review: pull request #N" to you and the student.

## Answering

Under each report, set the **Status**:

- **Open**: still to do.
- **Fixed**: the content is corrected.
- **Won't fix**: you decided to leave it.

Write a **Reply to the student** (optional) and press **Save**. The student sees status and reply under **Your reports**, with a badge on their avatar for new answers.

## Closing reports when the fix is merged

You don't have to come back after merging. When you open the inbox with GitHub connected, it asks GitHub about the pull requests that open reports wait for. A merged pull request marks its reports Fixed and adds the reply "Fixed in the library (pull request #N)" where you had not written one. A pull request closed without merging is unlinked and the reports stay open. Without GitHub connected the inbox tells you how many pull requests are waiting and offers to connect.

This check happens whenever any instructor opens the inbox, so a fix merged on GitHub shows up on the next visit, not instantly.
