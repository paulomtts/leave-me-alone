---
name: sketch
description: Use when the user invokes /sketch, or wants to brainstorm a screen, layout, flow or idea visually, quickly and loosely — "sketch this", "let me see a rough layout", "brainstorm it visually", "draw how it could look" — and a faithful mockup would be too heavy. One page of drawn scenes plus open questions, built from a template, with no source audit, build notes or badge vocabulary. For a draft the builder will implement from, use /mockup instead.
---

# sketch

A fast, visual brainstorm: one HTML page where the user can see an idea, react to it and change their mind. It is the light cousin of `/mockup`. A mockup promises fidelity (real components, real CSS, named build parts). A sketch promises speed and honesty: everything on it is invented, nothing is decided, and the questions are on the page.

Use `/sketch` to find out what you want. Use `/mockup` once you know and a builder needs to implement it. If the user asks for fidelity, build notes or component names, say so and switch to `/mockup`.

## What a sketch is not

No source audit, no "verified or inferred" tags, no build notes, no badge vocabulary, no fidelity pass, no Alternatives or Fidelity sections. Do not read code to prove anything. The only reading allowed is a quick look (a few minutes) to make the page feel familiar: the product's real names for screens and sidebar items, its colour tokens and fonts, and any brief or spec the user pointed at. Anything you did not read is invented, and the page says so.

## 1. Understand the idea

Take the idea from the arguments and the conversation. If the user gave a file or page to start from, open it first and keep its layout language. If you cannot say in one sentence what is being sketched, ask one short question; otherwise start.

Pick three to six scenes that answer "what would I see?" in an order that tells the story:

- the starting state (empty, first use);
- the main state after one action;
- what another person or role sees;
- one or two small moments where the idea has to make a choice (a settings drawer, a list, a placement, a catalogue of what can plug in, an error);
- a last section, always: **Things to chew on**.

Prefer fewer, richer scenes over many thin ones. Cut a scene that does not raise a question or show a choice.

## 2. Build from the template

The skill ships `template.html` in this folder (the layout of the Screen builder brainstorm page). Copy it, do not write a page from scratch:

1. Find the skill's folder from this file's path and read `template.html` in it.
2. Choose where the file goes: `docs/artifacts/<topic>-brainstorm.html` if the repo has a `docs/artifacts/` folder, otherwise the scratchpad directory. Copy the template there.
3. Replace everything marked `TEMPLATE: replace`. Keep the page chrome as it is: the sticky top bar with the title, the sketch number, the date and the theme toggle; the Contents rail that builds itself from `<section data-nav>`; the intro; the scenes; the closing section; the script.
4. Palette and fonts: if the project has design tokens, replace the `:root` values (and their dark-mode copies, in the same three places) with the project's. If it has none, keep the template's palette. Never invent a second layout.
5. Scenes use the building blocks already in the style block: an app frame with a sidebar (`.app`, `.side`, `.navbar`), a dotted canvas with nodes and edges (`.canvas`, `.node`, and `data-edges` for the lines), a chat dock (`.dock`, `.msg`), panels and tables (`.panel`, `table.t`), a drawer (`.drawer`), cards (`.cards`, `.card`), a segmented control (`.seg`), a small sidebar (`.miniside`) and a catalogue (`.catcol`, `.tile`). Add a few lines of CSS only when none fits.
6. Show real states in each scene, not decoration: the empty state next to the filled one, the confusing case next to the clear one. Draw failure and edge cases when they are the interesting part.

## 3. Write the words

- **Language.** The language of the user's request, or of the product's screens when the sketch is of a product screen. Sample data is invented but plausible, and it never contains real people's data.
- **Intro.** One heading and a lede of one or two sentences. The lede always says that this is a loose sketch, that names, numbers and layouts are invented, and that nothing on it is a decision.
- **Scene captions.** Each scene has a heading and one line: what it shows and what to look at.
- **Things to chew on.** Four to seven items, each a bold lead and one or two sentences: open questions, trade-offs, risks and things the sketch assumed. Make them specific enough that the user can answer them. This is the part that moves the idea forward.

## 4. Check, publish, report

- Check that the inline script parses, every `id` is unique, and every id in a `data-edges` list exists. Do not claim you rendered the page unless you did; say the spacing is unchecked if you did not.
- Publish with the Artifact tool. Load `artifact-design` first and follow its contract (the title is a name of two to four words, tokens on `:root`, dark mode, a layout that works at phone width). Publish privately and give the URL. On every later pass, update the same URL and keep the local copy identical to the published file.
- Report in this order: the URL, one line on what the sketch shows, one line on what is invented, and the two or three questions from "Things to chew on" that matter most.

## 5. Revise

The user reacts, you change the page. Edit the same file, bump the sketch number in the top bar, and keep the questions current: remove the ones the user answered, add the ones the change raised. One pass per reaction; do not grow the sketch into a mockup. When the idea settles, offer `/mockup` as the next step.

## Common mistakes

- Reading code to prove things. A sketch is allowed to be wrong; the page says so.
- Adding build notes, badges or fidelity sections. That is `/mockup`.
- Writing a page from scratch instead of copying the template, or changing its chrome.
- Many thin scenes with no questions. The value is the choices and the questions.
- Real data in the sample content.
- Forgetting the closing section.
