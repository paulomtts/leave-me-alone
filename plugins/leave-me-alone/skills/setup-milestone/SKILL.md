---
name: setup-milestone
description: Use when turning an agreed spec into a milestone with story cards and granular subtask cards — "create a milestone", "set up a milestone for X", "break this spec/milestone/step into stories and subtasks", "add subtasks to the board" — on repos tracked and driven with `unlit`.
---

# Turning a spec into a milestone of stories and subtasks

Milestone = a top-level `unlit` card (no parent). Story = a card parented to the milestone
(`--parent <milestone id>`). Subtask = a card parented to a story (`--parent <story id>`) — a real
card `unlit` can dispatch, verify, and commit to its local branch, never a body checklist. `unlit`'s hierarchy
IS the board: there is no label or view to get wrong, but a card created with the wrong `--parent` is
just as invisible to the story it should belong to.

The breakdown IS the product here. `unlit` is only as good as the cards you hand them: a well-cut subtask gets a tight plan, a small diff, and a review that can actually gate it. An over-cut one gets a vague plan and a review that rubber-stamps a sprawling diff.

## Start from a spec, not from the milestone

This skill assumes a spec already exists — scope, the shape of the solution, the decisions already argued out. If it does not, stop and run `superpowers:brainstorming` first. Do not invent scope here.

Breaking down is a *reading* exercise against that spec: every subtask must trace to something the spec asked for. If you find yourself deciding what the product should do while writing issue bodies, that is brainstorming leaking into breakdown — go back.

What the spec gives you that the cards need:
- the slices and their order (becomes stories, and their `blockedBy` edges)
- the decisions already made (goes in bodies, so no stage re-litigates them)
- what is explicitly out of scope (goes in bodies, so no stage drifts into it)

## Rule zero: discover, don't invent

Existing conventions beat anything you'd make up. Before creating anything:

```bash
unlit tree                    # the whole board: existing milestones, stories, subtasks, and any naming
                             # convention already in use — reuse it rather than inventing a new one
unlit list --status todo      # spot-check titles/descriptions of open work for the same reason
```

Also check project memory / repo docs for naming schemes. pyjinhx: titles `L<layer>.<story>.<n> <module>: <thing>`, story bodies = context + reading order (no checklists — `unlit tree` already renders progress), subtask bodies = "Subtask of <parent id>." + one line.

## Sizing: one subtask = one green local branch

Each subtask becomes one worktree, one branch, and one Review pass that must gate the whole diff. Size to that.

**A subtask is right-sized when:**
- its deliverable fits in one sentence with no "and"
- it touches few files, in one layer
- **the full suite is green with it alone.** This is the hard rule: every subtask is verified on its own, so "half a feature that breaks tests until the next card lands" cannot exist. If a split leaves the tree red, do not split there — either move the boundary, or make the two halves one subtask.

For a **behavior-changing** subtask, add: you can list its tests *before* any code exists. If you cannot, it is too big or too vague.

**Every step fits well inside 30 minutes.** `unlit` stops an agent step (explore, spec, plan, implement, review) at 30 minutes, and a step that needs that long means the card is too big. Split any task bigger than that — as a guide, more than about ten files, more than about 700 lines of tests to move, or more than one sitting — into several subtasks, each green on its own. Never merge two plan tasks into one card.

**Too big** — the title needs "and"; it spans layers (schema + route + UI); its plan would run past ~10 steps; one of its steps could need 30 minutes; you cannot name its tests without designing first.

**Too small** — it is a rename or a move, or its diff would be pure noise. Fold it into the subtask whose deliverable it serves.

### Subtasks that ship no behavior

Docs, config, scaffolding and pure-refactor cards are legitimate and must NOT be judged by "has its own tests" — they often have none, and that is correct. Judge them on their own terms:

- **Docs** — earns its own card when it describes something that must already exist (so it belongs *after* that work in the stack, or in a story blocked by it). Its "test" is that the thing it documents is real: it must read the actual implementation, not the spec's promise of it. Say so in the body.
- **Config / scaffolding** — earns a card when later subtasks depend on it and it can land green on its own (a CI file, a fixture, a new module skeleton with one real export). If nothing depends on it yet, fold it into the first thing that does.
- **Pure refactor** — earns a card when the existing suite covers it, so "green alone" means the refactor is behavior-preserving. If nothing covers it, the honest first card is the missing tests.

The common failure is a docs card written from the spec instead of the code, describing an interface that got built differently. Its body should name the files to read.

### What `blocked_by` means

`blocked_by` (milestone→milestone, story→story, subtask→subtask) means ONE thing: **B cannot start until A's output exists** — code, files, or an interface B builds on or imports. Per edge, ask: *what exactly does B need from A that does not exist without A?* If there is no concrete answer, do not record the edge.

It is NOT for:
- **Conflict avoidance.** Overlapping files are a merge-time concern, resolved at Integrate — not a reason to serialize.
- **Priority or ordering preference.** That is the queue's concern: the order in which milestones are launched. `unlit` has no priority or ordering field (`unlit next` is oldest-first), so there is nowhere on the board to put it.
- **Limiting machine load.** Concurrency is a launch-time cap (e.g. `unlit run --max-concurrent`), not a graph shape.

**Milestones:** in `unlit run --board`, a milestone blocked by another starts from its blocker's integrate branch, so a milestone edge also means "starts from their code". Independent milestones run from the base branch.

An unneeded edge costs real parallelism and shifts bases; a missing one is caught by the dry run's `base` column.

### Order is stack order, and it must be reproducible

Every branch name and every base is **derived**, not discovered:

```
milestone 12, card "Add retry" (a1b2c3d4…)  ->  branch m12/task-add-retry-a1b2c3d4
                                                 base   m12/task-<slug>-<shortid>   (the branch of the subtask before it)
```

The `m12/` prefix keeps one milestone's branches and worktrees together, so several can be in flight
in one checkout without becoming an unreadable pile. It is not what makes them unique — the short id
(the first 8 hex characters of the card's UUID) already does that, and matching keys on that short id
alone, so editing a card's title after its branch is created never orphans the branch.

So the ordering you give subtasks *is* the stack geometry. `unlit` re-derives it from scratch on every run and looks for each branch at exactly that address — nothing is remembered between runs.

Two consequences, both load-bearing:

**Chain every subtask with `--blocked-by <previous subtask id>`.** Order comes from the `blocked_by`
edges between sibling cards, not from the title — chain a story's subtasks in sequence (subtask 2
`--blocked-by` subtask 1, subtask 3 `--blocked-by` subtask 2, …) so the board states the order.
`unlit check` names each unchained subtask, and `unlit run` and its dry run refuse the same milestone
(`CardShapeError`), as they refuse a card at the wrong level. Ordinal-looking title prefixes (`11.1 `, `L2.3.1 `, `1.2 `) are
optional decoration now — nothing parses them.

**Do not reorder subtasks once their branches exist.** Reordering re-points the bases, so branches created against the old geometry no longer sit on their stack parent — they build from the wrong parent. Nothing detects this and halts on your behalf; a reordered run will keep going, stacked on the wrong branch, unless you catch it yourself. If you must reorder, expect to re-stack the branches by hand.

Put the thing others rest on first.

**Same-level stories run in parallel lanes**, as separate stacks off the same base. Overlapping files are allowed. Nothing fails during the run — a conflict surfaces at Integrate, not mid-run, and is resolved there. Put a real dependency edge between two stories only when one needs the other's code, never just because they touch the same files.

### Worked example

Spec slice: *"the workflow checker should be consumable by other tooling, and its flags documented."*

A tempting single card — "add `--json` and `--quiet` and document them" — fails three ways: the title needs "and" twice, it spans code and docs, and it produces one fat diff for one Review pass to gate. Cut it:

```
story a1b2c3d4  Machine-readable output for check-workflows        root: main
  e5f6a7b8  11.1 feat: --json output          → main        one flag, tests nameable up front, green alone
  c9d0e1f2  11.2 feat: --quiet flag           → task-e5f6a7b8   second flag; stacks because both edit arg parsing

story 3a4b5c6d  Document the checker's flags                        root: task-c9d0e1f2   (blockedBy a1b2c3d4)
  7d8e9f0a  12.1 docs: document the flags     → task-c9d0e1f2   no tests of its own — correct for docs
```

Why it cuts this way:

- **e5f6a7b8 before c9d0e1f2** — c9d0e1f2 extends the argument parser that e5f6a7b8 introduces, so it needs that output; stacking makes the dependency real.
- **e5f6a7b8 and c9d0e1f2 are separate**, not one "add both flags" card, because each is independently green and independently reviewable. The split costs one extra branch and buys two tight diffs.
- **7d8e9f0a is its own story, not a third subtask of a1b2c3d4**, because it is a different kind of work with a different footprint (`README`, not `scripts/`). As a story blocked by a1b2c3d4 it roots on `task-c9d0e1f2`, so its worktree contains both finished flags — it can document what was actually built.
- **7d8e9f0a has no tests, and that is right.** Judged by the behavior-subtask rule it would look "too small" and get folded in; judged as docs, it is correctly sized.

What would make this breakdown wrong: putting 7d8e9f0a in level 0 (it would root at `main` and document flags its worktree cannot see), or giving 3a4b5c6d a second blocker it does not need (its root becomes a merge of both tips, for a dependency that isn't real).

## Sequence

1. **Milestone** — if it doesn't already exist (checked in Rule zero), create it:
   ```bash
   unlit add --title "<title>" --description "<one-line goal>"
   ```
   If it already exists, reuse it as-is — don't rename or redescribe it without being asked.
2. **Story card** — one per slice, parented to the milestone:
   ```bash
   unlit add --title "<title>" --parent <milestone id> --description "<context for the whole story>"
   ```
3. **Subtask cards** — one per granular unit, sized per the section above, parented to their story:
   ```bash
   unlit add --title "<title>" --parent <story id> --description "<spec's constraints + out-of-scope line>"
   ```
   `--parent` attaches the card as it's created — there is no separate "attach to board" step.

   **Short ids must stay unique within a milestone.** Each card's branch and PR both key on the first
   8 hex characters of its UUID. The board mints `uuid4`s, so a collision inside one milestone is
   astronomically unlikely — but nothing checks it at creation time, and a collision would silently
   give two subtasks the same branch. If a milestone runs unusually large, or two ids look alike at a
   glance, `unlit tree <milestone id>` lists every id in the milestone — diff the first 8 characters
   before trusting the stack.
4. **Chain each story's subtasks in sequence** — see "Order is stack order" above:
   ```bash
   unlit block <subtask 2 id> --by <subtask 1 id>
   unlit block <subtask 3 id> --by <subtask 2 id>
   ```
5. **Story dependencies** — set `blockedBy` edges between stories with `unlit block`. **Not optional**, and *not* the same thing as parenting: parenting is milestone→story→subtask, this is story→story.

   **A story with two or more blockers** is rooted on a merged base: `unlit` merges the blockers' tips into one branch and verifies it before the story starts. That is allowed, but each extra edge is another merge that can conflict, so record only the real ones.
   ```bash
   unlit block <BLOCKED_STORY_ID> --by <BLOCKER_STORY_ID>
   ```
   Derive the edges from what each story needs from another (apply the per-edge test in "What `blocked_by` means"), then **write down the DAG you intended** — the next step checks the board against it.
6. **Verify** — first the mechanical half:
   ```bash
   unlit check <milestone id>
   ```
   Exit 0 means every story's subtasks are one chain, every card is at its level and nothing cycles. A
   refusal names each card to fix: fix the board and repeat until it passes. Then the half the tool cannot
   do: read the tree back and compare it to what you intended:
   ```bash
   unlit tree <milestone id>
   ```
   Check: the milestone shows every story and subtask you meant to create, each story's subtasks are chained in the right order, and each story's `blocked_by` matches the DAG you wrote down in step 5. **If more than one story has no blockers, stop and check each against the DAG you wrote down** — a flat list of unblocked stories often means an edge was never written; it is fine only when each root truly needs nothing from the others. For any story with two or more blockers, confirm it needs code from each.
7. **Dry run** — the real pre-flight, writes nothing:
   ```bash
   unlit run --milestone "<card id or title substring>" --branch-prefix m12 --dry-run --pretty
   ```
   A refusal of type `CardShapeError` is the one step 6's `unlit check` gives: fix the board there and run the dry run again. `--branch-prefix` is required, and must stay the same for the milestone's whole life. Run it from the repo, or pass `--repo-dir`. Check each subtask's `base`: it should be the previous subtask's branch, and each story's first subtask should build on its blocker's tip, its merged base (two or more blockers), or the base branch if unblocked. If that is wrong, the breakdown is wrong — fix the board.

## Gotchas

| Trap | Reality |
|---|---|
| Writing scope while breaking down | Breakdown reads a spec; it does not author one. Run `superpowers:brainstorming` first. |
| Body checklists "for visibility" | Double-tracking; `unlit tree` already renders progress from the real card hierarchy. Omit. |
| Creating a milestone that already exists under a slightly different title | Check Rule zero's `unlit tree` first — near-duplicate milestones split tracking. Reuse the existing one. |
| Assuming `--parent` implies execution order | It doesn't. Parenting is milestone→story→subtask containment; `unlit` orders *stories*, and a story's *subtasks*, by `blocked_by` only. A tree can render perfectly while every `blocked_by` list is empty. |
| Treating empty `blockedBy` as harmless | `unlit` cannot tell "no deps recorded" from "genuinely independent" — both are `[]`. It places every story at level 0 and dispatches them all at once, against a base none of them has built on. |
| Giving a story a blocker it does not need | It costs parallelism, and a second one adds a merge into the story's base that can conflict. |
| A subtask that leaves the suite red until the next one lands | Every subtask is verified alone. That split is invalid — move the boundary or merge the two halves. |
| Folding in a docs/config/refactor card because "it has no tests" | That rule is for behavior-changing subtasks only. Judge these on their own terms — see "Subtasks that ship no behavior". |
| A docs card written from the spec | It must read the actual implementation, which means it has to sit *after* that work in the stack. Name the files to read in its body. |
| Expecting the run to merge anything | It does not. Each story becomes a stack of committed local branches. A subtask's card reaches `done` when it is verified and committed to its local branch — nothing is pushed. `unlit`'s Integrate phase merges all stories into one local branch; a human then runs `git merge <that branch>` into `main`/`master` themselves. |
| Two plan tasks merged into one card, or a card one sitting cannot finish | A step runs into the 30-minute limit and the run escalates. One plan task per card at most; split a big one into several green subtasks. |
| Subtasks not chained with `--blocked-by` | `unlit check` names each one, and the run is refused (`CardShapeError`). Chain every story's subtasks in one sequence. |
| Running one card with `unlit run --card` | It drives a subtask only: a story, or a card below a subtask, is refused (`CardShapeError`). |
| Reordering subtasks after their branches exist | The bases are derived from order, so reordering re-points them and the existing branches sit on the wrong parent. Fix by re-stacking by hand or don't reorder. |
| Changing `branchPrefix` between runs of the same milestone | Branch names are derived from it, so the run looks for branches at a new address. Nothing detects work done under the old prefix — it reads as unstarted and gets re-dispatched onto a fresh branch. Only a re-run with the original prefix avoids this; `branchPrefix` must stay constant for a milestone's whole lifetime. |
