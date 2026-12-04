---
name: address
description: Turn a set of issues (PR review comments, a bug, a ticket) into an approved plan before touching code. Dispatches one read-only subagent (Sonnet by default, or a model passed as an argument) that gathers the issues, explains each one in plain words, and proposes a concrete fix or a reply; the result is presented as a plan for the user to approve. Use when the user says "/address" or "/a" (e.g. "/address opus Felipe left some comments on <PR url>"), or asks to "address these comments/issues" with a plan first.
---

# address

Dispatch + explain + plan mode: one subagent studies the issues and, for each, explains it and proposes a solution. The output is a **plan, nothing implemented**. `/a` is a shorthand alias.

## Parsing the arguments

Input is `[<model>] <description>`, same as the `dispatch` skill (`leave-me-alone:dispatch`). Apply its "Parsing the arguments" rules exactly (quoted names, normalization, default `sonnet`). If the description is empty, ask what should be addressed.

## Dispatching

Follow `dispatch`'s "Dispatching" section, with these differences:
- **No fix step.** This overrides dispatch's investigate-and-fix default: the subagent is **read-only**. It may read code, run `gh`, and query trackers, but never edits files, commits, pushes, or posts replies. Say so in the prompt (and set the tool's read-only option when it has one).
- `run_in_background: false`: you need the result to build the plan.
- Expand the prompt with everything from this conversation it would lack: repo path, worktree, branch, PR/ticket URLs, prior findings, constraints already agreed.

The prompt asks the subagent to:

1. **Gather the issues.** For a PR: `gh pr view <url> --comments` plus inline review comments (`gh api repos/{owner}/{repo}/pulls/{n}/comments`). Keep unresolved threads only, and only from the named reviewer when one is given. Follow linked tickets when a tool is available. For a bug or ticket, the issue list is what it describes.
2. **Read the code** each issue touches before judging it. Never guess.
3. **For each issue**, write:
   - **Explanation**: follow the `explain` skill (`leave-me-alone:explain`; its `--technical` view for code issues). Keep it very easy to understand and short: a lead of two or three lines, a diagram only when it genuinely helps, at most two notes. No per-issue glossary.
   - **Proposal**: a concrete fix (files and functions to change, tests to add or update), or a pushback reply drafted in the reviewer's language with the reasons, or both.
4. **End with** one shared glossary (explain's format) and the summary table below.

## Presenting the plan

Turn the subagent's report into a plan the user can approve: in Claude Code, use plan mode and submit it for approval; in Cursor, switch to Plan mode and write it as a plan. Check the subagent's claims against the code where something looks off; don't relay it blindly. Then **stop and wait**: implement nothing, and post no replies, until the user approves. Say which model was used.

The plan ends with:

```
| # | Issue                       | Verdict | Effort |
|---|-----------------------------|---------|--------|
| 1 | Retry swallows timeout      | fix     | S      |
| 2 | "Rename to save-attempt"    | reply   | -      |
| 3 | Missing CAS on retract      | both    | M      |
```

Verdict is `fix`, `reply`, or `both`. Effort is `S` / `M` / `L`, or `-` for a reply only.

## Example

User: `/address Opus Felipe left some comments on https://github.com/acme/vault/pull/42`

→ `Agent({ model: "opus", run_in_background: false, description: "Plan PR 42 comments", prompt: "Read-only: do not edit, commit, push or post anything. Repo /Users/me/dev/vault, branch feat/retry. Gather Felipe's unresolved review comments on https://github.com/acme/vault/pull/42 ... for each, explain it (explain skill, technical view, short) and propose a fix or a reply ... end with a glossary and the summary table." })`, then present the result as a plan, say it ran on opus, and wait for approval.

## Common mistakes

- Implementing, or posting a reply on the PR, before the user approves the plan.
- Letting dispatch's investigate-and-fix default leak into the prompt.
- Duplicating dispatch's model rules here instead of following them, so the two drift apart.
- Proposing a fix without reading the code the comment points at.
- Long explanations or a diagram for every issue. One clear paragraph beats three; draw only when the picture says more than the words.
- Agreeing with every comment by reflex. When a comment is wrong or out of scope, the verdict is `reply`, with the reasons.
- Including resolved threads, or comments from other reviewers when one was named.
