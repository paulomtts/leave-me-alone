---
name: r
description: Alias for /review-pr. Use when the user types "/r" with a PR URL — same arguments, same behavior: explain what the PR is trying to achieve, then dispatch Opus to review it, skipping topics other reviewers already raised.
---

# r

Shorthand for `/review-pr`. Invoke the `review-pr` skill (`leave-me-alone:review-pr`) with the exact arguments you were given and follow it as written: `<pr> [--technical] [<focus>]`, explanation in this session, review on Opus.

Do not add behavior of your own here; `review-pr` is the single source of truth.
