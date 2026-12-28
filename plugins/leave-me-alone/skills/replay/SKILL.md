---
name: replay
description: Use when the user invokes /replay, or wants to watch how something runs under the hood, step by step — "show me what happens when X runs", "replay that run", "play it step by step", "animate the sequence", "what went on inside that request" — for an agent turn, a request, a background job, a deploy, a command or a failed run. Plays one real run between the parts of a system, with player controls. For a static picture use /explain, for the screens a user sees use /walkthrough, for something new that does not exist yet use /mockup.
---

# replay

Build a page that plays one real run as an animated sequence diagram: play, step, scrub, click an arrow, and read what each step takes in, does and gives back. The page is worth something only if the reader can tell what the system recorded from what you worked out, so every value carries a tag.

| Skill | Answers | Built from |
|---|---|---|
| `explain` | What is this and why does it matter? A static picture in the chat. | the code, in business words |
| `walkthrough` | What does the user see, screen by screen? | templates and texts |
| `mockup` | What could we build? | the app's look, plus something new |
| `replay` | What happened between the parts, in this run? | the evidence of one run, then the code |

## 1. Pick one run and collect its evidence

Take the run that the user points at. If there is none, take a recent, ordinary one that shows the interesting branch. Collect what the system wrote down before you read any code: log lines, database rows, traces, job records, test output, the terminal. Read only: never change the system to get evidence.

Save the raw output to files in the scratchpad, and read them from there. Then write a short evidence list: each value, where it came from, and its time. This list decides the tags.

**One scenario must show a failure, a refusal or a retry when the system has one.** That is usually the most useful part. Use two or three scenarios at most, and one is fine.

### When there is no recorded run

Use the first of these that works:

1. **Make one.** Run it in a throwaway place (a scratch folder, a test database, a local stack that is already up) with timestamps on. That output is a real recording. Do not run anything that sends, pays, deploys or deletes for real. If the command prints no times, put one on every line:

   ```bash
   s=${EPOCHREALTIME/./}; { <command>; echo "exit code $?"; } 2>&1 | while IFS= read -r l; do printf '%6d ms  %s\n' $(( (${EPOCHREALTIME/./} - s) / 1000 )) "$l"; done > run.log
   ```

   Turn on the program's own trace too, if it has one. It shows steps that the normal output hides.
2. **Use a test.** An integration test that runs the flow gives real inputs and outputs. Say in the footnote that the run is a test.
3. **Play it from the code.** Tag every step `code` or `reconstructed`, leave `time` out, and say in the intro that nobody recorded this run. If that leaves little to watch, offer `/explain` instead.

## 2. Fill the gaps from the code

Read the code for the steps between two pieces of evidence. Give every value one tag:

| Tag | Use it when |
|---|---|
| `recorded` | You can point at the log line, row or output that holds it |
| `reconstructed` | You worked it out from the code or from other records. Times you computed belong here |
| `code` | It is a fixed rule or limit, true for every run |
| `planned` | It is not built yet |

If you cannot point at the record, it is not `recorded`, however sure you are. Copy recorded words from the file, never from memory, and write `...` where you cut. Before you tag something `reconstructed`, look for a read-only command or query that gives the real answer. A step that is part one and part the other is `partly`, and its blocks say which is which. When a step proves that an earlier one happened, say so in the block ("the next step could not run without it").

## 3. Choose the steps

- **8 to 20 steps** in each scenario. A step is one message between two participants, or one decision that changes what happens next. Merge the steps that teach nothing. Leave `in` or `out` empty when it only repeats the step before or after.
- **3 to 9 participants**, in the order they first act. Use the names that the reader knows, not class names.
- One scenario is one run. A command that fails and is then run again gives two scenarios. A retry inside one run stays in one.
- Point a refusal back at whoever has to react to it.
- Use plain language in the label, the title and "why it matters". Files, functions and constants go in `hood`.
- **Remove secrets, ids, addresses and personal data.** Replace a real name with a neutral one and say so in the intro. A shortened id is still an id: leave it out when it teaches nothing.

## 4. Build the page

1. Copy `template.html` from this skill's folder. Put the copy at `docs/artifacts/<topic>-replay.html` if the repo has `docs/artifacts/`, otherwise in the scratchpad.
2. Replace the `<title>` and the whole `REPLAY` object. The comment above the object explains every field. Delete `example: true`, and change the words in `kinds` to fit the system.
3. If the project has design tokens, replace the token values, in all three places. Otherwise keep the neutral ones.
4. Leave the styles, the markup and the engine as they are. If the page needs something that they cannot do, change the data first, and tell the user if that is not enough.

## 5. Check it

Run `node check.mjs <page.html> <folder for screenshots>` from this skill's folder. It plays every scenario to the end at 1440 and 390 px, light and dark, and prints what is wrong. It needs Node 22 and a Chrome (set `CHROME` if it does not find one). Fix every FAIL, and look at each WARN.

Then open the screenshots and look at them. Then compare the page with the raw files, one `recorded` value at a time, and do every sum again ("116 ms of it was the hook"). The script cannot see a wrong number or a shortened quote.

If you could not run the check, say that the page was not rendered.

## 6. Publish and report

Publish the page with the Artifact tool, privately, after you load `artifact-design`. Do not publish when the content is sensitive (customer data, security details, anything the user called private): give the path of the file and say why.

Report in this order: the link or the path, what run it plays, what is recorded and what is not, and anything surprising that the run showed.

## Common mistakes

| Mistake | Fix |
|---|---|
| A "typical" run put together from several runs | Pick one run. Put another one in another scenario |
| Exact times that nobody recorded | Tag them `reconstructed`, or leave `time` out |
| A step for every function call | Keep what crosses between participants or decides something |
| Only the run that went well | Add the failure or the retry |
| Editing the engine to fix a label | Shorten the label. Long ones already wrap |
