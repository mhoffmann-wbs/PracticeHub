# Creating and publishing content

All practice content lives as files in the `content/` folder of the project's GitHub repository: Markdown with a small YAML header for quizzes, material and warmups, and a folder per flashcard pack or dataset. You can create and edit everything in the app. Publishing then opens a pull request on GitHub with the same files, so nothing changes for students until it is merged.

## Creating in the app

Open [Publishing](#/publishing). Under **Create** you find the editors for library content:

- **New library quiz**: a form (**Form**), the quiz file itself (**Markdown**) or a file to start from (**Import**: a Mentimeter export or a quiz file), with question types such as single choice, multiple choice, word cloud, scale, ranking, text and number. Set title, courses, topics, **Visibility** and where the quiz can be used (self-paced, timed, live). **Set** and **Order in the set** put it into a group students can filter by (sets are listed in `content/sets.yml`); **New set** adds one to that file in the same pull request. For a translation, choose its **Language** and the quiz it translates under **Translation of**: lists then show both as one card with a flag per language. A translation keeps the original's questions (same question ids), with the same number of options, the right ones in the same places, and the same points; the content check reports any difference. That's what lets students play a shared or live quiz in either language. The **Images** panel adds pictures, and **Add images** uploads them; show one in a question, an option or an explanation with `![description](images/name.png)`. Tick **Hide from students** on a question to keep it for yourself: students get the quiz without it in every mode, and it doesn't count in their scores. Instructors still see it, tagged **Hidden from students**, under **All questions and answers** on the quiz page and in the editor. A translation must hide the same questions as its original.
- **New material page**: Markdown text; headings make the table of contents, and a link alone in a paragraph becomes a link card. There is a **Preview**.
- **New library pack**: subtopics with cards, an introduction and **New cards per day**. The **Images** panel adds pictures, and **Add images** uploads them; show one on a card with `![description](images/name.png)`.
- **New warmup**: details as a form, tasks as Markdown, and **Check solutions**, which runs every solution on the dataset in your browser. **Set** works as for quizzes (with **New set**); **Series** links warmups that follow each other, and **Position in the series or set** orders them. **Try as a student** shows the warmup as students will see it before you publish (**Update the preview** after changes). A new warmup is a draft in your browser while you work: it is listed under **Drafts** on the warmups page, where you can open or delete it, **Save draft** saves it right away, and **Download** gives you the file (with its new dataset, if it has one) to add to the repository yourself.
- **New dataset**: see [Importing](#/guide/instructors/importing).

New quizzes, flashcard packs and warmups (also imported and copied ones) start out with **Visibility** set to hidden: share them with batches, or set them to public (see [Sharing](#/guide/instructors/sharing)).

To change existing content, open it and use its edit button. To start a new quiz from an existing one, open the quiz and choose **Copy**: the editor opens a new library quiz with its questions, settings and images, titled "Copy of …". Give it its own title (the file name follows it) and publish it like any new quiz.

Answers students gave are stored per option. Fixing the wording of an option in the quiz form keeps it the same option, so those answers still count. To put a different answer in its place, delete the option and add a new one: answers given to the old option then no longer count in results (the question is left out for them, neither right nor wrong).

## Drafts

While you edit, your unpublished changes are kept in this browser. If you close the tab, the editor offers **Restore** or **Discard** next time. Drafts never leave your browser. If its storage is full, the editor says so: publish or download your work then, or delete old drafts.

## Publishing as a pull request

Press **Publish…**. The first time, **Connect GitHub** asks you to allow write access with the GitHub account linked to your profile. The dialog then shows the title of the pull request and an optional note for reviewers; **Create pull request** opens it.

The pull request is checked automatically by CI. Once a reviewer merges it, the change goes live after the next deployment, usually a few minutes later. Your recent pull requests and their state (open, merged, closed) are listed on the Publishing page.

If someone changed the same file on GitHub while you were editing, you see both versions. You can **Load the GitHub version into the editor** or **Publish mine anyway**, which replaces theirs.

### Without write access to the repository

Pull requests go straight to the repository only for its collaborators. If your GitHub account isn't one, the dialog says so and offers three ways instead, each time you publish:

- **Publish from my fork** creates a copy of the repository in your GitHub account the first time and opens the pull request from there. It is reviewed and merged like any other, and listed on the Publishing page too.
- **Get access** opens a request on GitHub. If your GitHub account is on the instructor list (`content/instructors.yml` or the `INSTRUCTOR_ORG` organisation), you get an invitation within a minute or two. Accept it with **Open your invitation**: the dialog checks every 15 seconds (or press **Check now**) and from then on publishes directly. Anyone else's request waits for the repository owner.
- **Download as zip** saves your changes in one file. Send it to someone with access: on the Publishing page, **Publish a colleague's changes** takes the file, lists what it changes and deletes, and **Open pull request** opens it, naming you as its author.

Here is a quiz file next to how the app shows it:

::example quiz-source

## Deleting content

Open the quiz, flashcard pack, warmup or material page and press **Delete**. Like every change, deleting goes through a pull request: the dialog says what goes with it, and **Create pull request** opens one that removes all of the item's files (a pack's whole folder, a quiz's images) and adds it to `content/deleted.yml`. Nothing changes for students until it is merged.

- Deleting an original quiz deletes its translations too; deleting a translation leaves the original.
- For a warmup whose dataset no other warmup uses, you can delete the dataset in the same pull request. Check first that no assignment's automatic checks use it.

Once the pull request is merged and deployed, the app cleans up everything it kept about the item: where it is shared (with the published results of timed quizzes), problem reports about it, live sessions with it (each host's app removes their own) and students' attempts and progress (each student's app removes theirs the next time they open it). XP, streaks and badges students earned with it stay. An old link shows that the item was deleted, and its id can never be used again, so nothing old carries over to a new item.

## Writing files directly

You can also edit the files in the repository yourself. The formats are described in `content/README.md`. Before you push, run:

```bash
npm run content:check
```

It validates every file and reports errors as file and line. Leave out ids when writing a new question and run `npm run content:ids` to add them.

## Good to know

- Ids never change. Progress, history and reports are stored by id, so a published id stays, even when you rename the item.
- Correct answers are kept out of what students download: they live in separate key files and are only used when an answer is checked.
- Hidden content is shown only to batches it is shared with; see [Sharing](#/guide/instructors/sharing). Sharing one language version of a quiz shares all of them.
- Cards, questions and tasks that students report show up in the [reports inbox](#/guide/instructors/reports) with a link to the right editor.
