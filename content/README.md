# Content

Everything students practise lives here as files. The app builds them into its catalog; `npm run content:check` validates them (CI runs it on every pull request), and `npm run content:ids` fills in missing ids.

- `site.yml`: site title and default content language.
- `courses.yml`: course tags. A new course also needs a colour token `--course-<id>` in `src/ui/tokens.css`.
- `topics.yml`: topic tags, each belonging to one or more courses. Content may only use listed tags; add new ones together with the content that needs them.
- `instructors.yml`: the instructor allowlist as GitHub accounts (login, numeric id, name). Add one with `npm run instructors:add -- <github login>`, which also regenerates `firestore.rules`; commit both. Instructors link that GitHub account in their profile to be recognised.
- `materials/<id>.md`: learning material pages.

Formats of the other content types are added here as they are built (see `docs/plan/`).

## Front matter (all content)

```yaml
---
id: exam-prep-apps          # kebab-case, unique per type, never changed (progress is keyed by it)
title: Exam preparation apps
description: Optional one-liner for lists and search.
courses: [data-science]     # from courses.yml, at least one
topics: [python, sql]       # from topics.yml
lang: en                    # en | de; defaults to site.yml
visibility: public          # public | hidden (hidden items appear only when shared with a batch)
authors: [mhoffmann-wbs]    # GitHub logins, optional
---
```

## Material pages

Extra front matter: `pinned: true` lists the page first, `order: 10` sorts pages (ascending, then by title).

The body is Markdown (raw HTML is not rendered). `##` and `###` headings make the table of contents. A link that stands alone in a paragraph becomes a link card; a line directly below it is the card's description:

```markdown
[StatLab101](https://mhoffmann-wbs.github.io/StatLab101/)
An interactive statistics lab for building intuition.
```
