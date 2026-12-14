# Getting started as an instructor

Instructors use the same app as students, with a few extra tools: batches, sharing, the dashboard, live quizzes, reports and publishing. This page explains how you become an instructor and what changes once you are one.

## How the instructor role works

PracticeHub recognises instructors by their GitHub account. There is an allowlist of GitHub accounts in the repository (`content/instructors.yml`). Nobody can make themselves an instructor from inside the app.

To be added, ask a maintainer to run `npm run instructors:add -- <your GitHub login>` and merge the change. The security rules are then deployed with the next release, and your account is recognised from then on.

Alternatively, a maintainer can set the repository variable `INSTRUCTOR_ORG` to a GitHub organisation (`org`) or one of its teams (`org/team`). Every member of it is then an instructor, besides the allowlist. The rules are updated with every release and once a day, so people who join or leave the organisation or team are picked up with the next run. Private memberships are only seen when the secret `INSTRUCTOR_ORG_TOKEN` (a token with `read:org`) is set; otherwise only public members count. If students are members of the organisation too, use a team, not the whole organisation. Members still sign in with GitHub or link it in their profile, as described below.

Being an instructor doesn't make you a collaborator on the GitHub repository. Nobody is invited in advance: the first time you publish, choose **Get access** in the publish dialog, and an instructor gets an invitation within a minute or two. That needs the secret `COLLABORATOR_TOKEN` (a fine-grained token of the repository owner with "Administration" and "Issues" write access to the repository); without it, the request waits for the owner. Until then you can publish from your fork or download your changes as a zip ([Publishing as a pull request](#/guide/instructors/content)).

## Sign up and link GitHub

The quickest way: choose **Continue with GitHub** on the sign-in page and sign in with the GitHub account from the allowlist. That creates your account and links GitHub in one step.

If you already have an account with email and password, link GitHub to it instead:

1. Open your [profile](#/account/profile) and find the **GitHub** section.
2. Choose **Connect GitHub** and sign in with the GitHub account from the allowlist.

**Continue with GitHub** is refused when an account with your GitHub email address already exists; link GitHub to that account as above.

When the account is on the list, the profile shows that it is connected. If it says that the account is not on the instructor list, the allowlist change has not been deployed yet, or you used a different GitHub account.

## If GitHub stops working

The connection is shared by all editors in the same browser tab. If GitHub rejects it, PracticeHub forgets it everywhere and the editors ask you to connect again. When an editor can't load something, it says why (for example GitHub's rate limit with the time it resets, or that the file is not on main yet) and offers **Try again** and **Reconnect GitHub**.

If the connection is lost after a while, the likely cause is that GitHub keeps at most 10 tokens per user, app and scope. Connecting in many tabs revokes the older ones. Work in one tab and choose **Reconnect GitHub** when asked.

## What you see in addition

Once you are recognised as an instructor, the navigation gains five entries. They appear in their own group at the bottom of the navigation, under the heading **Instructor**:

- **Batches**: your classes, their passwords, members and the dashboard.
- **Live**: run live quizzes and game modes.
- **Reviews**: submissions to the assignments you review, waiting for your rating.
- **Reports**: the inbox for problems students report on questions, cards and tasks.
- **Publishing**: create and edit library content.

On the pages of library items you also find an **Edit** link that opens the item in its editor, and a panel to share the item with batches. Every change you publish becomes a pull request on GitHub, so publishing needs the GitHub connection from your profile as well.

## What is in this tutorial

- [Batches](#/guide/instructors/batches): create a batch, give students a password, allow guests.
- [Sharing and timed quizzes](#/guide/instructors/sharing): hidden content, deadlines and timed quizzes with results.
- [The dashboard](#/guide/instructors/dashboard): see how your students are doing.
- [Creating content](#/guide/instructors/content): write and publish quizzes, cards, warmups and material.
- [Importing](#/guide/instructors/importing): bring in material you already have.
- [Live quizzes](#/guide/instructors/live): run a quiz in the classroom.
- [Game modes](#/guide/instructors/games): teams, board, race, boss fight and bingo.
- [Reports](#/guide/instructors/reports): handle problem reports from students.

A good first step is to create your first [batch](#/guide/instructors/batches).
