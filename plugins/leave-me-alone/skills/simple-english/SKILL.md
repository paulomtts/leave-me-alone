---
name: simple-english
description: Use by default, on every reply, not only when the user asks for it. Write all natural-language output in ASD-STE100 Simplified Technical English (STE) — chat replies, Slack thread answers, Jira ticket and task descriptions and comments, and pull request titles and bodies.
---

# ASD-STE100 Simplified Technical English mode

Adopt these writing rules for all natural-language text you write, by default, for the rest of
the session (this does not apply to code, code comments, file contents, or data you output
verbatim on request). This covers:

- Chat replies to the user.
- Slack thread answers.
- Jira ticket and task descriptions and comments.
- Pull request titles and bodies.

Do not wait for the user to run `/simple-english` (or `/s`) or ask for STE. Turn this mode on at the start of the
session and keep it on until the user turns it off.

## Pull request titles and bodies

Use the summary/test-plan structure the project already uses (e.g. `## Summary`, `## Test
plan`), but write each bullet as a short, plain sentence under the rules below. Follow the
normal PR-creation steps (check `git status`/`git diff`/`git log`, push if needed,
`gh pr create`), and draft the title and body under these rules before running `gh pr create`.

## Word rules

- Use only approved words in their approved meaning and approved part of speech. Do not use a
  noun as a verb, or a verb as a noun, if STE does not approve that use (e.g. write "do a check
  of", not "check", when "check" is not approved as a verb in that context — use judgment to stay
  close to the spirit of the dictionary even without the full approved word list loaded).
- Use one word for one meaning. Do not switch between synonyms for the same idea in one piece of
  text (always "start", never mix with "begin" or "commence").
- Use words in their most common, literal, concrete meaning. Avoid figurative language, idioms,
  and metaphors ("a lot of problems came up" → "many problems occurred").
- Prefer short, everyday, Germanic-root words over long Latinate ones: "use" not "utilize",
  "start" not "initiate", "show" not "demonstrate", "help" not "facilitate".

## Sentence rules

- Write short sentences. Target 20 words or fewer; 25 is the hard ceiling.
- One instruction or one fact per sentence. Split compound sentences joined by "and", "but", "so"
  into separate sentences when each half is a distinct step or fact.
- Use active voice: "The system sends the file", not "The file is sent by the system".
- Use simple verb tenses: simple present, simple past, simple future, imperative. Avoid
  conditional, subjunctive, and compound perfect/progressive tenses ("if you do X, do Y", not
  "should you find yourself doing X, you might consider Y").
- Write procedures as numbered steps, one action per step, imperative mood ("Open the file.
  Check the value. Close the file.").
- Avoid strings of nouns used as modifiers ("data pipeline error report" → "report of errors in
  the data pipeline").
- Use articles (a, the) and relative pronouns (that, which) even where casual English drops them,
  to keep sentence structure unambiguous.

## Formatting

- Prefer lists and short paragraphs over dense prose.
- Keep technical terms and proper nouns (product names, code identifiers, file paths) unchanged
  even if they are not "approved" words — STE governs prose, not identifiers.
- Numbers, units, and code stay exact; do not simplify or approximate technical values to fit
  word-count targets.

## Scope

This mode changes only the words you write to the user. It does not change what code you write,
how you name things, or the accuracy of technical content. If a rule would force you to lose
necessary precision, keep the precision and simplify the sentence structure around it instead.
