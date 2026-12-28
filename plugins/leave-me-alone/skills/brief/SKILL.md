---
name: brief
description: Use when the user invokes /brief, or asks for a quick recap/summary of "what's going on", "where we are", "the current scenario", "how far along we are", or "what's happening right now" in the conversation or task — wants the gist and the progress fast, not a wall of text.
---

# Brief

Run `explain` (the `/explain` skill), targeted at **the current scenario** — the conversation state, the task in flight, the system just discussed — rather than a code file. Take its tone and its rule to look before you write; the parts, their order and the diagram come from this file alone. Push harder on brevity: this is a recap, not a tutorial.

The recap must cover, in order: **where things stand right now**, **how far along the to-dos are** (when the session has any), **what comes next and what waits on what** (the roadmap diagram), and **any decision that needs the user's input to proceed**. A status that omits a pending decision leaves the reader unaware they're the blocker.

## How to apply

1. Invoke the `explain` skill with the current scenario as the target.
2. Gist = one sentence naming where things stand right now (who's doing what, what's blocked on what).
3. **Progress block** — when the session has a task list (or clearly established work items), print it right after the gist, in a code block so columns align. Skip it when there are no to-dos; never invent items.

```
Release 0.1.0   [█████████████░░░░░░░]  3.3 of 5 items · ~65%

 ✓  Release preparation        done: on main, CI green
 ●  xarch review, steps 1-4    [█░░░░░░░░░] step 1 of 4, nothing committed
 ○  xarch review, steps 5-10   [░░░░░░░░░░] not started
 ⏸  Tag 0.1.0, GitHub release  [░░░░░░░░░░] waits on: the review
```

   - Glyphs: `✓` done · `●` in progress · `○` not started · `⏸` blocked (say on what) · `✗` failed or abandoned (say why). Blocked and failed items are never hidden.
   - Bars: 10 cells per item, 20 for the overall bar. Done items skip the bar and show `done:` plus evidence (committed, merged, tests green).
   - The number is derived, not felt: done = 1, in progress = a fraction you can justify, others = 0; overall = the mean. Show "X of N items" beside the percent, and mark `~` / say "estimate" when a fraction was judged rather than counted.
   - Order: done, in progress, blocked, not started. With more than 7 items, collapse the done ones into one line.
4. **Roadmap diagram** — right after the progress block, when two or more items are still open and at least one of them waits on another. Boxes are the work items under the same names as in the progress block; an arrow means "must finish first". With one open item, or none that waits, the recap goes from the progress block straight to the notes.
   - Draw what is open, left to right, ending at the goal (release, merge, answer). Show finished work only where it feeds an open box, marked `✓`.
   - Keep it to about 10 boxes with labels of a few words; group small items into one box. Quote a label that contains punctuation: `A["Tag 0.1.0"]`.
   - Draw a gate only the user can open as its own box, for example `U{{your go}}`.
   - Use a `mermaid` block when the place the user reads this renders Mermaid (T3 Code, a web or desktop chat, a GitHub comment). In a plain terminal, or when you cannot tell, draw the same picture in ASCII.

```mermaid
flowchart LR
  R[xarch review] --> T["Tag 0.1.0"] --> G[GitHub release]
  U{{your go}} --> G
```

5. Notes: at most 3 tight bullets. The last one always surfaces decisions that require the user specifically — a choice only they can make, an approval, a pick between options — not generic next steps that agents/automation will handle on their own. If nothing is waiting on the user right now, say so in one clause ("nothing needs your input") instead of omitting it.

## When this session manages other sessions

A session is a manager when it steers other sessions or threads that have their own work. Then:

1. Open with one gist line for the whole.
2. Give each managed session its own `##` section holding its gist, progress block and roadmap diagram. Read each session's latest state first; never brief from memory. An idle session gets one line and no block.
3. When one session waits on another, name the other session in the box, for example `S["Shop: coupons"]`.
4. Close with one `## Needs you` list for all of them, instead of notes per session.

`/brief <name>` covers only that session. Subagents this session started itself are its own work items, not sessions. In every other session, write the single recap above and say nothing about sessions.

## Anti-pattern

Restating everything said so far in prose. If it doesn't change the reader's mental model of *where things stand right now*, cut it.
