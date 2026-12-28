import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const read = name => readFileSync(fileURLToPath(new URL(`./${name}/SKILL.md`, import.meta.url)), 'utf8')

// These guard against a retired mechanic reappearing. They cannot check that
// the prose is good — nothing can — but a stale instruction telling an operator
// to configure something that no longer exists is the realistic failure, and it
// is exactly what this catches.

test('setup-milestone no longer instructs the retired conventions', () => {
  const source = read('setup-milestone')
  assert.doesNotMatch(source, /sub_issues|addSubIssue|database id/i)
  assert.doesNotMatch(source, /label.*\bsubtask\b|--label/)
  assert.doesNotMatch(source, /project: \{ number/)
})

test('setup-milestone describes the status model that actually ships', () => {
  const source = read('setup-milestone')
  assert.doesNotMatch(source, /in[ _]review/i, 'still promises in_review')
  assert.match(source, /card(?:'s)? reach(?:es|ing)? `?done`?/i,
    'must tie a card to reaching done, not just contain the bare word')
  assert.doesNotMatch(source, /reaches `?done`? when Ship opens its PR/i)
  assert.match(source, /verified and committed|local branch/i, 'does not describe local-only completion')
})

test('setup-milestone drives unlit, not the removed workflows', () => {
  const source = read('setup-milestone')
  assert.match(source, /unlit run --milestone .*--dry-run/)
  assert.doesNotMatch(source, /orchestrator|setup-project|task\.js|detect\.mjs/i)
})

const root = readFileSync(fileURLToPath(new URL('../../../README.md', import.meta.url)), 'utf8')

test('the root README tells an operator to run unlit init', () => {
  assert.match(root, /unlit init/)
})

test('the root README no longer describes a board or a migration in flight', () => {
  assert.doesNotMatch(root, /Projects v2|read:project/)
  assert.doesNotMatch(root, /Phase 2|not yet migrated/i)
})

test('setup-milestone owns the two rules nothing in code enforces at creation', () => {
  const source = read('setup-milestone')
  assert.match(source, /merged base/i, 'what a second blocker costs')
  assert.match(source, /--blocked-by/)
  assert.match(source, /short id/i, 'short-id uniqueness within a milestone')
})

test('setup-milestone keeps the judgment that is the actual product', () => {
  const source = read('setup-milestone')
  // Cheap canaries for the sections a mechanical rewrite would strip.
  assert.match(source, /one subtask = one green (?:PR|local branch)/i)
  assert.match(source, /parallel lanes/i)
  assert.match(source, /conflict surfaces at Integrate/i)
  assert.match(source, /does not exist without A/i, 'per-edge blocked_by test')
  assert.match(source, /NOT for:/)
  assert.doesNotMatch(source, /file-disjoint/i)
  assert.match(source, /Subtasks that ship no behavior/i)
})

test('feature keeps its fixed models and runs unlit only on --run', () => {
  const source = read('feature')
  assert.match(source, /model: "fable"/)
  assert.match(source, /model: "opus"/)
  assert.match(source, /leave-me-alone:setup-milestone/)
  assert.match(source, /Without `--run`, stop here/)
  assert.match(source, /Never `--allow-no-verification`/)
  assert.match(read('f'), /leave-me-alone:feature/)
})

test('setup-milestone checks the board with unlit check', () => {
  assert.match(read('setup-milestone'), /unlit check <milestone id>/)
})

test('the card-cutting skills size cards to the 30-minute step limit', () => {
  for (const name of ['setup-milestone', 'feature']) {
    const source = read(name)
    assert.match(source, /30-minute|30 minutes/, `${name} lost the step limit`)
    assert.match(source, /never merge two plan tasks into one card/i, `${name} lost the no-merge rule`)
  }
})

test('review-pr explains, reads every review, and dispatches Opus read-only', () => {
  const source = read('review-pr')
  assert.match(source, /leave-me-alone:explain/)
  assert.match(source, /leave-me-alone:dispatch/)
  assert.match(source, /model: "opus"/)
  assert.match(source, /pulls\/<n>\/reviews/)
  assert.match(source, /pulls\/<n>\/comments/)
  assert.match(source, /resolved threads included/i)
  assert.match(source, /Read-only/)
  assert.match(read('r'), /leave-me-alone:review-pr/)
})

test('no skill still calls brd or am', () => {
  for (const name of ['afk', 'feature', 'f', 'setup-milestone', 'smoke']) {
    assert.doesNotMatch(read(name), /\bbrd\b|`am`|\bam (?:run|resume|status|watch|runs)\b/, name)
  }
})

test('simple-english keeps its STE rules and s points at it', () => {
  const source = read('simple-english')
  assert.match(source, /^name: simple-english$/m)
  assert.match(source, /ASD-STE100/)
  assert.match(source, /active voice/i)
  assert.match(source, /20 words per sentence/)
  assert.match(source, /25 words per sentence/)
  assert.match(source, /prose by default/i)
  assert.doesNotMatch(source, /prefer lists/i, 'contradicts prose by default')
  assert.match(source, /Slack/)
  assert.match(source, /Jira/)
  assert.match(source, /gh pr create/)
  assert.doesNotMatch(source, /`\/ste`/)
  assert.match(read('s'), /leave-me-alone:simple-english/)
  assert.doesNotMatch(read('s'), /—/)
})

test('simple-english ships every reference it names, by relative path', () => {
  const source = read('simple-english')
  const named = [...new Set(source.match(/references\/[\w-]+\.md/g))]
  assert.equal(named.length, 4)
  for (const ref of named) {
    assert.ok(existsSync(fileURLToPath(new URL(`./simple-english/${ref}`, import.meta.url))), ref)
  }
  assert.doesNotMatch(source, /\/Users\/|~\/\.|\.cursor\/skills/)
})

test('sketch ships its template, stays light, and sk points at it', () => {
  const source = read('sketch')
  assert.match(source, /^name: sketch$/m)
  assert.match(source, /template\.html/)
  assert.match(source, /TEMPLATE: replace/)
  assert.match(source, /Things to chew on/)
  assert.match(source, /\/mockup/)
  assert.match(source, /nothing (?:on it )?is (?:a )?decided|nothing here is a decision/i)
  assert.doesNotMatch(source, /\bbuild notes\b[^.]*\bevery\b/i, 'sketch must not require build notes')
  assert.match(read('sk'), /leave-me-alone:sketch/)
  assert.doesNotMatch(source, /\/Users\/|~\/\.|\.cursor\/skills/)
})

test('the sketch template keeps the chrome the skill tells the author to keep', () => {
  const template = readFileSync(fileURLToPath(new URL('./sketch/template.html', import.meta.url)), 'utf8')
  for (const needle of ['class="topbar"', 'id="tb-theme"', 'id="rail"', 'section data-nav', 'Things to chew on',
    'prefers-color-scheme:dark', 'data-theme="dark"', 'data-edges']) {
    assert.ok(template.includes(needle), `template lost ${needle}`)
  }
  assert.ok((template.match(/TEMPLATE: replace/g) || []).length >= 3)
  assert.doesNotMatch(template, /Nomica|Contratos/, 'template carries source-project content')
})

const replayTemplate = readFileSync(fileURLToPath(new URL('./replay/template.html', import.meta.url)), 'utf8')
const replayStart = replayTemplate.indexOf('var REPLAY = {')
const replayEnd = replayTemplate.indexOf('/* ===================================== END OF DATA')

test('replay keeps its honesty rules, its neighbours and the files it names', () => {
  const source = read('replay')
  assert.match(source, /^name: replay$/m)
  for (const tag of ['recorded', 'reconstructed', 'code', 'planned']) assert.ok(source.includes(`| \`${tag}\` |`), tag)
  for (const neighbour of ['explain', 'walkthrough', 'mockup']) assert.ok(source.includes(`| \`${neighbour}\` |`), neighbour)
  assert.match(source, /When there is no recorded run/)
  assert.match(source, /When the run is a trial or a prototype/)
  for (const view of ['sequence', 'flowchart']) assert.ok(source.includes(`| ${view} |`), view)
  assert.match(source, /secrets, ids, addresses and personal data/)
  for (const file of ['template.html', 'check.mjs']) {
    assert.ok(source.includes(file), file)
    assert.ok(existsSync(fileURLToPath(new URL(`./replay/${file}`, import.meta.url))), file)
  }
  assert.doesNotMatch(source, /\/Users\/|~\/\.|\.cursor\/skills/)
  assert.match(root, /- `replay` — \/replay/)
})

test('the replay template has one data block, an invented example and no source-project content', () => {
  assert.ok(replayStart > 0 && replayEnd > replayStart, 'the data block lost its markers')
  const replay = new Function(replayTemplate.slice(replayStart, replayEnd) + ';return REPLAY')()
  assert.equal(replay.example, true, 'the shipped example must say that it is invented')
  assert.equal(replay.title, replayTemplate.match(/<title>(.*)<\/title>/)[1])
  assert.ok(replay.scenarios.some(s => s.steps.some(x => x.kind === 'refuse')), 'the example must show a refusal')
  assert.match(replayTemplate, /DESIGN TOKENS/)
  assert.match(replayTemplate, /prefers-color-scheme:dark/)
  assert.match(replayTemplate, /data-theme="dark"/)
  assert.doesNotMatch(replayTemplate, /Nomica|Meridian|Fatura|Newsreader|Hanken|flow_builder/i)
})

test('the replay example flow shows a loop, a branch and a way not taken, and every step has a place in it', () => {
  const { flow, scenarios } = new Function(replayTemplate.slice(replayStart, replayEnd) + ';return REPLAY')()
  const boxes = new Map(flow.boxes.map(b => [b.id, b])), arrows = new Set(flow.arrows.map(a => a.id ?? `${a.from}>${a.to}`))
  for (const a of flow.arrows) assert.ok(boxes.has(a.from) && boxes.has(a.to), `${a.from}>${a.to}`)
  for (const s of scenarios) for (const x of s.steps) {
    assert.ok(boxes.has(x.box), x.title)
    for (const id of [].concat(x.arrow ?? [])) assert.ok(arrows.has(id), id)
  }
  assert.ok(flow.boxes.some(b => b.kind === 'decision') && flow.boxes.some(b => b.unused))
  assert.ok(flow.arrows.some(a => boxes.get(a.to).row === boxes.get('charge').row && a.from === 'another'), 'the example lost its loop back')
  assert.equal(scenarios[0].steps.filter(x => x.box === 'charge').length, 2)
})

test('brief draws the roadmap, splits by managed session, and stays one recap everywhere else', () => {
  const source = read('brief')
  assert.match(source, /\*\*Roadmap diagram\*\*/)
  assert.match(source, /```mermaid\nflowchart LR/)
  assert.match(source, /two or more items are still open and at least one of them waits on another/)
  assert.match(source, /In a plain terminal, or when you cannot tell, draw the same picture in ASCII/)
  assert.match(source, /## When this session manages other sessions/)
  assert.match(source, /In every other session, write the single recap above/)
})
