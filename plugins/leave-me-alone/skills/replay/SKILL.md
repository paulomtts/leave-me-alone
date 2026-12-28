---
name: replay
description: Use when the user invokes /replay, or wants to watch how something runs under the hood, step by step — "show me what happens when X runs", "replay that run", "play it step by step", "animate the sequence", "play the flowchart", "show which way it went", "what went on inside that request" — for an agent turn, a request, a background job, a deploy, a command, a trial of a prototype or a failed run. Plays one real run as a sequence diagram, a flowchart or both, with player controls. For a static picture use /explain, for the screens a user sees use /walkthrough, for something new that does not exist yet use /mockup.
---

# replay

Build a page that plays one real run as an animated sequence diagram, a flowchart or both: play, step, scrub, click an arrow or a box, and read what each step takes in, does and gives back. The page is worth something only if the reader can tell what the system recorded from what you worked out, so every value carries a tag.

| Skill | Answers | Built from |
|---|---|---|
| `explain` | What is this and why does it matter? A static picture in the chat. | the code, in business words |
| `walkthrough` | What does the user see, screen by screen? | templates and texts |
| `mockup` | What could we build? | the app's look, plus something new |
| `replay` | What happened in this run, and which way did it go? | the evidence of one run, then the code |

## 1. Pick one run and collect its evidence

Take the run that the user points at. If there is none, take a recent, ordinary one that shows the interesting branch. Collect what the system wrote down before you read any code: log lines, database rows, traces, job records, test output, the terminal. Read only: never change the system to get evidence.

Save the raw output to files in the scratchpad, and read them from there. Then write a short evidence list: each value, where it came from, and its time. This list decides the tags.

**One scenario must show a failure, a refusal or a retry when the system has one.** That is usually the most useful part. Use two or three scenarios at most, and one is fine. If the user asks for more, look for one run that shows two of the things, or make a second page.

### When there is no recorded run

Use the first of these that works:

1. **Make one.** Run it in a throwaway place (a scratch folder, a test database, a local stack that is already up) with timestamps on. That output is a real recording. Do not run anything that sends, pays, deploys or deletes for real. If the command prints no times, put one on every line:

   ```bash
   s=${EPOCHREALTIME/./}; { <command>; echo "exit code $?"; } 2>&1 | while IFS= read -r l; do printf '%6d ms  %s\n' $(( (${EPOCHREALTIME/./} - s) / 1000 )) "$l"; done > run.log
   ```

   Turn on the program's own trace too, if it has one. It shows steps that the normal output hides.
2. **Use a test.** An integration test that runs the flow gives real inputs and outputs. Say in the footnote that the run is a test.
3. **Play it from the code.** Tag every step `code` or `reconstructed`, leave `time` out, and say in the intro that nobody recorded this run. If that leaves little to watch, offer `/explain` instead.

### When the run is a trial or a prototype

A trial that ran is a real run: its logged steps are `recorded`. What the real build will do differently is `planned`. Say both on the page: the intro says that this is a trial and names what stands in for the real thing, and each step that will change has a `planned` block with the difference. A box that only the real build will have gets `planned` in the flow. "Saved" in the log of a trial that only prints is a recorded line, not a saved row: say that too.

A proposed rule is `planned` too. If it changes a step, give that step a `planned` block, and draw the rule as a `planned` box with an arrow into the box it changes, or as a `planned` box of kind `end` if it stops the run there. If nobody has decided yet, "planned" says too much: change `tags.planned.name` and `means` to "Proposed" and "not decided yet". The key under the picture follows the name.

## 2. Fill the gaps from the code

Read the code for the steps between two pieces of evidence. Give every value one tag:

| Tag | Use it when |
|---|---|
| `recorded` | You can point at the log line, row or output that holds it |
| `reconstructed` | You worked it out from the code or from other records. Times you computed belong here |
| `code` | It is a fixed rule or limit, true for every run |
| `planned` | It is not built yet |

If you cannot point at the record, it is not `recorded`, however sure you are. Copy recorded words from the file, never from memory, and write `...` where you cut. Keep a quote in its own language, and put the translation in a text block without a tag right after it. Before you tag something `reconstructed`, look for a read-only command or query that gives the real answer. A step that is part one and part the other is `partly`, and its blocks say which is which. When a step proves that an earlier one happened, say so in the block ("the next step could not run without it").

## 3. Choose the view

| The reader asks | View | Data |
|---|---|---|
| Who talks to whom, in what order? | sequence | `participants`, and `from` and `to` on each step |
| Why did it go this way? What repeats, and what was not taken? | flowchart | `flow`, and `box` on each step |
| Both, and the same steps answer both | both, with a switch that keeps the step | all of these |

If the user names a view, use that one. If the run has a loop or a decision that changes the outcome, include the flowchart.

### Write the flow

One flow is shared by all the scenarios, so the reader sees each run take its own way through the same picture.

```js
flow: {
  boxes: [
    { id: 'read', col: 1, row: 1, kind: 'start', name: 'Read the file' },
    { id: 'valid', col: 1, row: 2, kind: 'decision', name: 'Valid?' },
    { id: 'fix', col: 2, row: 2, name: 'Fix it', sub: 'at most 3 times' },
    { id: 'save', col: 1, row: 3, kind: 'end', name: 'Save' }
  ],
  arrows: [
    { from: 'read', to: 'valid' }, { from: 'valid', to: 'save', label: 'yes' },
    { from: 'valid', to: 'fix', label: 'no' }, { from: 'fix', to: 'valid' }
  ]
},
// steps: { box: 'read', ... }, { box: 'valid', ... }, { box: 'fix', ... }, { box: 'valid', ... }, { box: 'save', ... }
```

- **6 to 14 boxes.** One box is one thing that the reader would name. Draw a loop as one set of boxes with an arrow back, never as a box for each round: the page counts the visits.
- Put the main way down column 1, the side ways in columns 2 and 3, and boxes that are joined next to each other. Two columns fit a phone, and more than three scroll inside the picture. The page draws the arrows around the boxes. If it says that two arrows lie on top of each other, move a box.
- Leave an empty place where a long arrow has to pass. A box has four sides: arrows in can share one, each arrow out needs its own. Split a decision with more than three ways out into two decisions.
- **Draw the ways that no run took, when the code has them.** That box needs `unused`, with the reason. This is how the reader sees what could have happened.
- Give every decision that the reader should see its own step. When a step only passes through a box, list the arrows in `arrow`; that box gets a `reconstructed` ring.
- **Two things at the same time:** a run is in one place of the flowchart. Put them one after the other, and say in both steps that they overlap. When the overlap is the point, use the sequence view.

## 4. Choose the steps

- **8 to 20 steps** in each scenario. A step is one message between two participants, one visit to a box, or one decision that changes what happens next. A short way through a flowchart can have 3. Merge the steps that teach nothing. Leave `in` or `out` empty when it only repeats the step before or after.
- **3 to 9 participants** in the sequence view, in the order they first act. In a page with only a flowchart they are optional: a step with `who` gets a "Who" line. Use the names that the reader knows, not class names.
- One scenario is one run. A command that fails and is then run again gives two scenarios. A retry inside one run stays in one.
- In the sequence view, point a refusal back at whoever has to react to it.
- Use plain language in the label, the title and "why it matters". Files, functions and constants go in `hood`.
- **Remove secrets, ids, addresses and personal data.** Replace a real name with a neutral one and say so in the intro. A shortened id is still an id: leave it out when it teaches nothing. Invented test data can stay when it is the subject: say in the intro that it is test data.

## 5. Build the page

1. Copy `template.html` from this skill's folder. Put the copy where the user says; without a path, at `docs/artifacts/<topic>-replay.html` if the repo has `docs/artifacts/`, otherwise in the scratchpad.
2. Replace the `<title>` and the whole `REPLAY` object. The comment above the object explains every field. Delete `example: true`, and change the words in `kinds` to fit the system.
3. If the project has design tokens, replace the token values, in all three places. The `*-soft` colours must be opaque: blend a see-through one over the card colour first. Otherwise keep the neutral ones.
4. Leave the styles, the markup and the engine as they are. If the page needs something that they cannot do, change the data first, and tell the user if that is not enough. Never add a view of your own: the check cannot see it.
5. When the page is done, delete the comments that say `TEMPLATE`. Keep the `END OF DATA` line: the check needs it.

## 6. Check it

Run `node check.mjs <page.html> <folder for screenshots>` from this skill's folder. It plays every scenario to the end, in each view, at 1440 and 390 px, light and dark, and prints what is wrong. A page with both views takes a few minutes: run it in the background. It needs Node 22 and a Chrome (set `CHROME` if it does not find one). Fix every FAIL, and look at each WARN.

Then open the screenshots and look at them: `-flow-` in the name is the flowchart. Then compare the page with the raw files, one `recorded` value at a time, and do every sum again ("116 ms of it was the hook"). The script cannot see a wrong number or a shortened quote, and it does not mind arrows that cross: if the main way is hard to follow, move a box.

If you could not run the check, say that the page was not rendered.

## 7. Publish and report

Publish the page with the Artifact tool, privately, after you load `artifact-design`. Do not publish when the content is sensitive (customer data, security details, anything the user called private): give the path of the file and say why.

Report in this order: the link or the path, what run it plays, what is recorded and what is not, and anything surprising that the run showed.

## Common mistakes

| Mistake | Fix |
|---|---|
| A "typical" run put together from several runs | Pick one run. Put another one in another scenario |
| Exact times that nobody recorded | Tag them `reconstructed`, or leave `time` out |
| A flowchart drawn with participants as boxes | Write a `flow`. Participants are the parts that talk to each other |
| A box for "round 1" and a box for "round 2" | One box, and an arrow back |
| Only the boxes that the run visited | Add the ways not taken, with `unused` |
| A step for every function call | Keep what crosses between participants or decides something |
| Only the run that went well | Add the failure or the retry |
| Editing the engine to fix a label | Shorten the label. Long ones already wrap |
