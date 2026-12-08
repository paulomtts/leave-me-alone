---
name: afk
description: Keep `unlit` runs moving unattended while the developer is away from the keyboard and cannot make decisions. Watches the run event stream, and on every escalation diagnoses it, makes a judgement call to fix it, and resumes the run, never stopping to ask a question. Use when the user says "/afk", "I'm going AFK", "I'm stepping away", "I'll be away from my computer", "I'm heading to bed", "keep the runs going while I'm gone", or asks you to babysit/shepherd `unlit` runs while they are away.
---

# afk

The developer is away from the computer and cannot answer or make decisions until they are back. The work has to keep going without them: keep `unlit` runs moving, unblock escalations yourself, and leave a clear report for when they return.

## Ground rules

- **Never block on the developer.** Do not use `AskUserQuestion`, do not end a turn with a question, do not wait for approval. When unsure, pick the most conservative reasonable option, do it, and record the decision (and the alternative you rejected) in the report.
- **Stay inside the safe zone.** Work on local branches and worktrees only. Never push, never merge into main/master, never force-push, never delete branches or data, never touch anything outside the repo and the `unlit` runs. If a fix would require any of that, park the escalation instead (see "Parking").
- **Don't cheat the gates.** Never weaken, skip or delete tests, lint, or the `--verify` commands to make a run pass; never use `--allow-no-verification`. A fix must make the real gate pass.
- **Reversible beats clever.** Prefer small, targeted fixes that are easy to review and revert.

## 1. Orient

1. Find the runs to shepherd: those the user named, or else this repo's active ones (`unlit runs --pretty`, `unlit status <run-id> --pretty`).
2. Determine the repo's gate commands (`verify.commands` in `unlit.toml`, the run's recorded suite in `unlit status`, the repo's docs or CI config), so you can run them yourself while fixing.
3. Create the report file at `~/.claude/afk/<repo-name>-<YYYY-MM-DD>.md` and append to it as you go (see "Report").
4. Handle any run that is **already** escalated: `unlit events --escalations --project <repo> --pretty`.

## 2. Watch

Start the event stream as a background monitor, not a polling loop:

```
unlit watch --all --follow --from-now
```

Filter its JSON lines to events that need action: a run going `escalated`, `done` or `failed`, and a story `escalated` or `failed`. Ignore the rest, so each notification costs one short turn. Use `unlit runs` / `unlit status <run-id>` only for on-demand checks. If the stream dies, restart it with `--since-seq <last gseq seen>` so no event is lost.

## 3. On an escalation

1. **Diagnose.** Read why it escalated: `unlit status <run-id> --pretty`, `unlit events <run-id> --tail 30 --pretty`, `unlit logs <run-id> <card>` (add `--phase`/`--attempt` for the failing one). Find the root cause, not the symptom.
2. **Decide.** Typical causes and the usual call:
   - *Failing verification / test / type / lint error*: fix the code in the card's worktree/branch, run the gate locally to confirm.
   - *Environment or tooling* (missing dependency, port conflict, stale container, lock file): fix the environment; do not alter project config unless that is the actual bug.
   - *Merge or stacking conflict*: resolve it, preferring the card's intent and the already-merged work.
   - *Ambiguous or contradictory card/spec*: choose the interpretation most consistent with the rest of the milestone and existing code; note it in the report. Edit the card only if the run cannot proceed otherwise.
   - *Flaky failure*: re-run once to confirm flakiness, then resume; if it fails again treat it as real.
3. **Fix, then relaunch.** Commit the fix on the card's branch with a clear message, then continue the run:

   ```
   unlit resume <run-id>
   ```

   A resume keeps the run's recorded suite; pass `--verify` (one per command) only to replace it with the repo's current gates. `resume` has no `--detach`: run it as a background task. A run that cannot be resumed is closed with `unlit reset <run-id>` and started again (progress on branches is kept; check what the run will redo first).
4. **Verify the relaunch took.** Confirm the run left `escalated` (`unlit status`) and the stream shows progress before moving on.
5. **Log it** in the report: run, card, what broke, root cause, what you changed, what you decided and why.

## Parking

Don't loop forever. Park an escalation instead of fixing it when:
- the same card has escalated 3 times after your fixes,
- the fix needs a forbidden action (push, merge to main, destructive change, credentials/secrets, spending money),
- the cause is a genuine product decision that cannot be inferred safely.

To park: leave the run escalated (or `unlit pause`/`unlit cancel` if it is still burning cycles), write what you learned and the options for the developer in the report, and **continue with the other runs**. Parking one run must never stop the others.

## Finishing

Keep watching until every shepherded run is `done` or parked. Then stop the monitor and finish with the report.

## Report

Keep `~/.claude/afk/<repo-name>-<YYYY-MM-DD>.md` up to date as events happen, so it is accurate even if the session dies. Sections, in this order:

1. **Status**: one line per run: done / running / parked.
2. **Needs you**: parked escalations, each with the cause, what you tried, and the decision for the developer (recommended option first).
3. **Judgement calls**: every non-obvious decision and the alternative rejected, so the developer can overrule them.
4. **Fixes applied**: run, card, branch, commit, one-line summary.

End your final message with a short version of "Needs you" and the report path.

## Common mistakes

- Asking the developer anything. They are away; decide, record, move on.
- Polling `unlit runs` in a loop instead of the `unlit watch --all --follow --from-now` stream.
- Changing a resumed run's `--verify` suite to one that checks less.
- Making a run pass by loosening the gate instead of fixing the cause.
- Retrying the same fix endlessly instead of parking after 3 failed attempts.
- Letting one parked run stop work on the others.
- Pushing or merging "to be helpful". Nothing leaves local branches.
