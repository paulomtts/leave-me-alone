---
name: feature
description: Take a feature from a description to an `unlit`-ready milestone through a fixed chain of subagents — Fable writes the spec and plan, Opus turns them into an `unlit` milestone, and with `--run` the milestone is run and watched with `unlit`. Use when the user says "/feature", or asks to "spec, plan and milestone X" / "take X from idea to a running milestone".
---

# feature

One command from "here is what I want" to a milestone `unlit` can run:

| Step | Who | Output |
|---|---|---|
| 1. Spec and plan | subagent, `model: "fable"` | spec and plan, committed to a local docs branch |
| 2. Milestone | subagent, `model: "opus"` | `unlit` milestone, story and subtask cards, dry run |
| 3. Run and watch (only with `--run`) | this session | the `unlit` run, kept moving to the end |

The steps run one after another: each starts when the one before it has reported. The models are fixed; do not substitute or skip a step because the feature looks small. You orchestrate: do not write the spec or the cards yourself.

## Parsing the arguments

Input is `[--run] <description>`. `--run` may sit anywhere and is the only thing that turns on step 3. Everything else is the description. With no description, take the feature agreed in this conversation; if there is none, ask what to build.

Before step 1, check that `unlit tree` works in this repo (`unlit init` has been run). Stop and say so if not.

## 1. Spec and plan (Fable)

Launch `Agent({ model: "fable", subagent_type: "general-purpose", ... })`. It starts with no memory of this conversation, so put in the prompt:

- the description, verbatim, plus every decision, constraint and finding from this conversation that bears on it;
- read the repo's own instructions and the code the feature touches before designing;
- write a spec (scope, the shape of the solution, decisions and why, what is out of scope) and an implementation plan (ordered, testable tasks; follow `superpowers:writing-plans` if it is installed), where the repo keeps them, else `docs/superpowers/specs/<date>-<slug>-design.md` and `docs/superpowers/plans/<date>-<slug>.md`;
- size every task so an `unlit` agent finishes each step of its card (explore, spec, plan, implement, review) well inside the 30-minute step limit: as a guide, at most about ten files, about 700 lines of tests to move, and one sitting; split a bigger task into several, each leaving the gates green;
- commit both to a local branch `docs/<slug>-spec` through a temporary worktree (force-add if the folder is ignored), without touching the checked-out branch, and remove the worktree. `unlit` works in fresh worktrees that cannot see untracked files;
- change no application code, push nothing;
- it cannot ask anyone: for each open question, choose the recommended answer, write the spec on that basis and list the question;
- report the branch, both paths, a short summary and the open questions.

**Open questions.** Put to the user only those that are theirs to decide (product behaviour, a boundary or dependency, something hard to undo), with the recommendation first. If an answer differs from what was assumed, send it to the same agent (`SendMessage`) to revise and re-commit. Settle everything else yourself and carry on.

## 2. Milestone (Opus)

Launch `Agent({ model: "opus", subagent_type: "general-purpose", ... })` with:

- the branch and paths from step 1, and how to read them (`git show docs/<slug>-spec:<path>`);
- invoke the `leave-me-alone:setup-milestone` skill and follow it as written, dry run included;
- one plan task becomes one subtask card at most: split a task too big for the 30-minute step limit into several subtask cards, each green on its own, as the skill's sizing says; never merge two plan tasks into one card;
- every card description stands alone: its constraints, what is out of scope, and the `git show` command for the spec;
- create cards only: no application code, no `unlit run` without `--dry-run`, push nothing;
- report the milestone id, `unlit tree <id>`, the dry run, the `--branch-prefix` it chose, and the verification commands the repo documents.

Check the report against the spec before going on: every requirement has a card, and the dry run's `base` column matches the intended dependencies. Send mistakes back to the same agent.

**Without `--run`, stop here.** Report the spec branch, the milestone tree and the exact `unlit run` command that would start it.

## 3. Run and watch (`--run`)

This step is yours, not a subagent's: a watcher dies with the agent that started it.

1. Start it with the repo's gates: `unlit.toml`'s `verify.commands` are used when `--verify` is omitted; without that file, pass every verification command the repo documents, one `--verify` each. Never `--allow-no-verification`; if there are none, ask.
   ```bash
   unlit run --milestone <id> --branch-prefix <prefix> --verify "<command>" --detach
   ```
2. Watch with a background monitor on `unlit watch --all --follow --from-now`, filtered to this run going `escalated`, `done` or `failed`, and to its stories escalating or failing. Re-arm it when it expires.
3. On an escalation, diagnose and fix it as `leave-me-alone:afk` describes ("On an escalation", "Parking", and its safe zone: local branches only, nothing pushed or merged, no gate weakened), then `unlit resume <run-id>`. One difference: the user is here, so ask them about a product or architecture decision instead of choosing for them.
4. When it finishes, report what landed, the integrated branch, and every judgement call you made. Merging stays with the user.

## Common mistakes

- Running `unlit` without `--run`.
- Writing the spec or cards in this session, or letting one agent do steps 1 and 2.
- Leaving the spec untracked, so no `unlit` worktree can read it.
- Passing a subagent "the feature we discussed" instead of the content.
- Making a run pass by loosening a test, a lint rule or an architecture check.
