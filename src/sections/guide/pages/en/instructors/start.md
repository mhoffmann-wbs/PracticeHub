# Getting started as an instructor

Instructors use the same app as students, with a few extra tools: batches, sharing, the dashboard, live quizzes, reports and publishing. This page explains how you become an instructor and what changes once you are one.

## How the instructor role works

PracticeHub recognises instructors by their GitHub account. There is an allowlist of GitHub accounts in the repository (`content/instructors.yml`). Nobody can make themselves an instructor from inside the app.

To be added, ask a maintainer to run `npm run instructors:add -- <your GitHub login>` and merge the change. The security rules are then deployed with the next release, and your account is recognised from then on.

## Sign up and link GitHub

1. Sign up like everyone else, with your name, email and password, and confirm your email address.
2. Open your [profile](#/account/profile) and find the **GitHub (instructors)** section.
3. Choose **Connect GitHub** and sign in with the GitHub account from the allowlist.

When the account is on the list, the profile shows that it is connected. If it says that the account is not on the instructor list, the allowlist change has not been deployed yet, or you used a different GitHub account.

## What you see in addition

Once you are recognised as an instructor, the navigation gains four entries:

- **Batches**: your classes, their passwords, members and the dashboard.
- **Live**: run live quizzes and game modes.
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
