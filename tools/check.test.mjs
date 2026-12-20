import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir, homedir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { escape, highlight, prose } from './highlight.mjs'
import { caseStudy, examples, lessons, neighbor, projectFiles, revision, upstream } from './catalog.mjs'
import { cases } from '../content/checks/cases.mjs'
import { edits, exercises, manifest } from './edits.mjs'
import { readResult } from './diagnostics.mjs'
import { fingerprint, model, project } from './models.mjs'

const read = (file) => readFileSync(file, 'utf8')
const page = (slug) => read('site/' + slug + '.html')
const repo = process.env.RATTLE_REPO || join(homedir(), 'github', 'rattle')
const withRepo = { skip: !existsSync(join(repo, 'rattle/docs/GUIDE.md')) }

// Independent predictions for the browser demos. A null result means the
// precondition must reject the input before the browser calls run.
const bytes = Array.from({ length: 256 }, (_, n) => n)
const u32Edges = [0, 1, 2, 3, 59, 60, 61, 125, 3599, 3600, 3665,
  2 ** 31 - 5, 2 ** 31 - 1, 2 ** 31, 2 ** 31 + 1, 2 ** 31 + 5,
  3_000_000_000, 4_000_000_000, 2 ** 32 - 2, 2 ** 32 - 1]
const live = {
  'named-clauses': [bytes, n => [Math.floor(n / 2), Math.ceil(n / 2)]],
  'requires-and-ensures': [bytes, n => n < 255 ? n + 1 : null],
  'total-functions': [u32Edges, n => Math.max(0, n - 1)],
  testing: [bytes, n => n % 2 === 0 ? n / 2 : null],
  specifications: [bytes, n => n < 128 ? n * 2 : null],
  functions: [bytes, Math.min],
  tuples: [u32Edges, n => [Math.floor(n / 60), n % 60]],
  'branch-proof': [bytes, Math.max],
  'bit-shifts': [bytes, bit => bit < 8 ? 2 ** bit : null],
  'first-contract': [u32Edges, (low, high) => low <= high ? Math.floor((low + high) / 2) : null],
}

test('the chapters include every lesson once, in reading order', () => {
  const all = ['why', 'trust', 'intro', 'data', 'proofs', 'systems', 'verified-data', 'processor', 'verified-code'].flatMap((f) =>
    JSON.parse(read('content/' + f + '.json')),
  )
  const rows = [...page('index').matchAll(/<li data-index="[^"]*"><a href="([a-z0-9-]+)\.html">(.*?)<\/a><\/li>/gs)]
  const listed = rows.map(m => m[1])
  assert.deepEqual(listed.toSorted(), all.map(l => l.slug).sort())
  assert.equal(new Set(listed).size, all.length)
  assert.deepEqual(listed, lessons.map(l => l.slug))
  assert.equal(examples.length, 64)
  for (const [i, l] of lessons.entries()) {
    assert.equal(rows[i][2].includes('<small>Excerpt</small>'), !!l.excerpt, l.slug)
    assert.equal(rows[i][2].includes('<small>Live</small>'), Object.hasOwn(live, l.slug), l.slug)
    assert(rows[i][2].includes(`<span class="num">${l.number}</span>`), l.slug)
  }
  const position = (slug) => {
    assert(listed.includes(slug), slug)
    return listed.indexOf(slug)
  }
  assert(position('functions') < position('arithmetic'))
  assert(position('linear-types') < position('methods'))
  assert(position('enums-and-match') < position('result'))
  assert(position('result') < position('number-parsing'))
})

test('the ten embedded Wasm demos check their input conditions and compute unsigned results', () => {
  const found = []
  for (const { slug } of lessons) {
    const html = page(slug)
    const count = html.match(/\sdata-wasm\s*=/g)?.length ?? 0
    assert.equal(count, Object.hasOwn(live, slug) ? 1 : 0, slug)
    if (!count) continue
    found.push(slug)
    const encoded = html.match(/\sdata-wasm="([A-Za-z0-9+/]+={0,2})"/)?.[1]
    assert(encoded, slug)
    const module = new WebAssembly.Module(Buffer.from(encoded, 'base64'))
    assert.deepEqual(WebAssembly.Module.imports(module), [], slug)
    const exports = new WebAssembly.Instance(module).exports
    assert.deepEqual(Object.keys(exports).sort(), ['allowed', 'run'], slug)
    const [values, predict] = live[slug]
    assert.equal(exports.allowed.length, predict.length, slug)
    assert.equal(exports.run.length, predict.length, slug)
    function check(...args) {
      const call = slug + '(' + args.join(', ') + ')'
      const expected = predict(...args)
      assert.equal(exports.allowed(...args), expected === null ? 0 : 1, call)
      if (expected === null) return
      const result = exports.run(...args)
      const unsigned = n => n >>> 0
      assert.deepEqual(Array.isArray(result) ? result.map(unsigned) : unsigned(result), expected, call)
    }
    for (const a of values) {
      if (predict.length === 1) check(a)
      else for (const b of values) check(a, b)
    }
  }
  assert.equal(found.length, 10)
  assert.deepEqual(found.sort(), Object.keys(live).sort())
})

test('the main course and the optional case study have independent pagers', () => {
  const main = lessons.filter(l => !l.optional)
  assert.equal(main.length, 71)
  assert.deepEqual(lessons, [...main, ...caseStudy])
  for (const route of [main, caseStudy]) {
    for (const [i, l] of route.entries()) {
      const html = page(l.slug)
      for (const [rel, delta] of [['prev', -1], ['next', 1]]) {
        const other = route[i + delta]
        assert.equal(neighbor(lessons.indexOf(l), delta), other, l.slug + ' ' + rel)
        const url = other ? other.slug + '.html' : 'index.html#examples'
        assert(html.includes('rel="' + rel + '" href="' + url + '"'), l.slug + ' ' + rel)
      }
    }
  }
})

test('both starting points and the verified systems finale are accessible offline', () => {
  const intro = lessons.filter((l) => l.chapter === 'Start with a promise')
  const systems = lessons.filter((l) => l.chapter === 'Verified systems')
  assert.deepEqual(lessons.slice(0, 5), intro)
  assert.deepEqual(intro.map(l => l.slug),
    ['named-clauses', 'requires-and-ensures', 'total-functions', 'testing', 'specifications'])
  assert.equal(systems.length, 7)
  assert.equal(systems[0].slug, 'verified-inx')
  assert.deepEqual(lessons.filter(l => !l.optional).slice(-7), systems)
  const starts = page('index').match(/<div class="starts">(.*?)<\/div>/s)[1]
  for (const slug of ['named-clauses', 'hello-world']) assert(starts.includes(`href="${slug}.html"`))
  assert.equal(systems.at(-1).slug, 'verified-compiler')
  assert.match(page('source-to-silicon'), /\bMIR\b/)
  assert.match(page('verified-inx'), /cpu\.new\.c/)
  assert.match(page('verified-compiler'), /specs\/Process\.antt/)
  for (const l of systems) assert(cases[l.slug], l.slug)
})

test('proof comparisons show the lesson edit and the recorded failure for exactly that model', () => {
  const results = JSON.parse(read('content/checks/recordings.json'))
  assert.deepEqual(Object.keys(results).sort(), Object.keys(cases).sort())
  const compact = (s) => s.replace(/\s+/g, ' ')
  for (const [slug, demo] of Object.entries(cases)) {
    const lesson = lessons.find((l) => l.slug === slug)
    const html = page(slug)
    const samples = [...lesson.files.map((file) => file.code), lesson.outcome.text]
    assert(samples.some((s) => compact(s).includes(compact(demo.working))), slug)
    assert.notEqual(demo.working, demo.broken)
    assert.notEqual(model(slug, 'working'), model(slug, 'broken'))
    assert.equal(demo.goal.split('@').length, 2)
    assert.equal(results[slug].fingerprint, fingerprint(slug), slug)
    const log = results[slug].diagnostic
    assert.match(log, /^src\/Lib\.antt:\d+:\d+: NoProofFound:/)
    const shown = html.match(/<pre class="model-log"><code>(.*?)<\/code>/s)[1]
    assert.match(shown, /<mark>.+?<\/mark>/, slug)
    assert.equal(shown.replace(/<\/?mark>/g, ''), escape(log), slug)
    for (const [i, text] of [demo.working, demo.broken].entries()) {
      assert(html.includes(text.split('\n').map(highlight).join('\n')), slug)
      assert(html.includes(`aria-controls="panel-${i}"`), slug)
    }
    assert(html.includes('aria-controls="panel-2"'), slug)
    assert(html.includes('href="setup.html#diagnostics"'), slug)
  }
  const failure = results['first-failure'].diagnostic
  const low = Number(failure.match(/`low` = `(\d+)`/)[1])
  const high = Number(failure.match(/`high` = `(\d+)`/)[1])
  assert(low <= high && high < 2 ** 32 && low + high >= 2 ** 32)
  assert(results['verified-inx'].diagnostic.includes('`x` = `127`'))
})

test('every edit has a successful control and quotes its own Rattle run', () => {
  const keys = Object.keys(manifest)
  assert.equal(keys.length, Object.keys(edits).length + Object.keys(exercises).length)
  assert.deepEqual(readdirSync('content/diagnostics').filter(f => f.endsWith('.txt')).sort(),
    keys.map(key => key + '.txt').sort())
  const compiler = read('content/rattle/suite.txt').match(/^Compiler SHA256 (\w+)$/m)[1]
  for (const [key, edit] of Object.entries(manifest)) {
    const file = 'diagnostics/' + key + '.txt'
    const log = read('content/' + file)
    assert.equal(read('site/' + file), log)
    assert(log.includes('Compiler SHA-256 ' + compiler), key)
    assert(log.includes('Example and edit SHA-256 ' + edit.fingerprint), key)
    assert(log.includes('--- ' + edit.file + '\n+++ ' + edit.file), key)
    assert.doesNotMatch(log, /\/(?:home|Users|private|var|tmp)\/|_bazel_|\x1b/, key)
    const statuses = [...log.matchAll(/^Status (-?\d+)$/gm)].map(m => Number(m[1]))
    assert(statuses.length >= 2 && statuses.slice(0, -1).every(n => n === 0), key)
    const html = page(edit.slug)
    assert(html.includes('href="' + file + '"'), key)
    const panel = html.split('id="' + (exercises[key] ? 'edit-' + key : 'panel-2') + '"')[1]
    const { output, kind, patch } = readResult(key)
    if (exercises[key]) assert(panel.includes('<code>' + escape(patch) + '</code>'), key)
    const shown = panel.match(/<pre class="diagnostic" aria-label="([^"]+)"><code>(.*?)<\/code>/s)
    assert.equal(shown[1], kind)
    const raw = escape(output.replace(/\n\s+-- /g, ' ').replaceAll(/probe-[\w-]+\//g, ''))
    for (const line of shown[2].replace(/<\/?mark>/g, '').split('\n')) {
      const fragment = line.replace(/^--&gt; /, '').replace(/ …$/, '')
      assert(fragment && raw.includes(fragment), key + ' quotes ' + fragment)
    }
    if (key === 'binary-search') {
      assert.deepEqual(statuses, [0, 0, 0, 0, 0, -4])
      assert.match(output, /uncaught target signal 4/)
      assert.match(panel, /Runtime panic/)
    } else if (key === 'wrong-expectation') {
      assert.deepEqual(statuses, [0, 3])
      assert.match(output, /halves_eight/)
      assert.match(output, /panicked/)
      assert.match(panel, /Test failure/)
    } else {
      assert.equal(statuses.at(-1), 1, key)
      assert.match(output, /^error: [\s\S]+found \d+ errors?$/, key)
      assert(shown[2].startsWith('error: '), key)
    }
  }
  assert.match(page('verified-inx'), /known\.args\.cpu\.old\.x` = `127`/)
  assert.match(page('first-failure'), /known\.args\.low` = `2147483648`/)
  assert.match(page('verified-sort'), /has no field `sort_by_key`/)
})

test('the optional case study follows the midpoint from overflow to a shrinking search window', () => {
  const [dialect, bug, tests, weak, contract, failure, program] = caseStudy
  assert.deepEqual(caseStudy.map(l => l.slug),
    ['rust-dialect', 'rust-bug', 'missed-by-tests', 'weak-contract', 'first-contract', 'first-failure', 'source-to-silicon'])
  const source = l => l.files[0].code
  for (const l of [dialect, bug, tests]) assert(source(l).startsWith('#![dialect(Rust)]'), l.slug)
  const number = s => Number(s.replaceAll('_', ''))
  const [, a, b] = source(bug).match(/let low = ([\d_]+)u32;\s+let high = ([\d_]+)u32;/)
  const low = number(a), high = number(b)
  const wrapped = Math.floor(((low + high) % 2 ** 32) / 2)
  assert(wrapped < low)
  assert.equal(bug.outcome.text, '15\n' + wrapped)
  const start = Number(page(tests.slug).match(/data-start="(\d+)"/)[1])
  assert.equal(start + (start + 10), 2 ** 32)
  assert(failure.outcome.text.includes(start.toLocaleString('en-US')))
  const values = 2n ** 32n
  assert(page(weak.slug).includes((values * (values + 1n) / 2n).toLocaleString('en-US')))
  assert(source(contract).includes('ensures { result ≡ (low + high) / 2 }'))
  const [, lo, hi, next] = source(program).match(/let next = advance\(([\d_]+), ([\d_]+)\);\s+if next == ([\d_]+)/)
  assert.deepEqual([number(lo), number(hi)], [low, high])
  assert.equal(number(next), Math.floor((low + high) / 2) + 1)
  assert.equal(program.stdout, '')
})

test('one Rust comparison replays the Rattle counterexample in both recorded builds', () => {
  const { rustc, host, commands, cases: runs } = JSON.parse(read('site/rust/results.json'))
  const log = read('site/rust/midpoint-results.txt')
  const source = read('site/rust/midpoint.rs')
  assert(log.startsWith(rustc + '\n'))
  assert(log.includes('host: ' + host))
  assert.equal(Object.keys(runs).length, 13)
  const outputs = log.split('Both small assertions passed.\n')
  assert.equal(outputs.length, 3)
  for (const [i, mode] of ['checked', 'unchecked'].entries()) {
    const command = commands[mode]
    assert(source.includes(command))
    assert(outputs[i].includes(command))
    assert(page('setup').includes(escape(command)))
    for (const [name, result] of Object.entries(runs)) {
      const block = outputs[i + 1].split('\n\n').find(s => s.trimStart().startsWith(name + ' '))
      assert(block?.includes(`low=${result.low} high=${result.high}\n`), name)
      assert(block.includes(`ordinary=${result[mode]}\n`), name)
      assert(block.includes(`expected=${result.expected} gap=${result.gap} library=${result.library}\n`), name)
    }
  }
  assert.equal(runs.four_billion_records.checked, 'panic')
  assert.equal(runs.four_billion_records.unchecked, 1352516352)
  assert.equal(runs.four_billion_records.library, 3500000000)
  const replay = runs.rattle_counterexample
  assert.deepEqual([replay.low, replay.high, replay.checked, replay.unchecked, replay.gap, replay.library],
    [2 ** 31, 2 ** 31, 'panic', 0, 2 ** 31, 2 ** 31])
  const failure = read('site/rattle-results/first-failure.txt').replace(/\s+--\s+/g, ' ')
  for (const key of ['low', 'high'])
    assert(failure.includes('`known.args.' + key + '` = `' + replay[key] + '`'))
  for (const lesson of lessons) {
    const html = page(lesson.slug)
    const show = lesson.slug === 'source-to-silicon'
    assert.equal(html.match(/id="rust-comparison"/g)?.length ?? 0, show ? 1 : 0, lesson.slug)
    if (!show) continue
    for (const href of ['#rust-comparison', 'rust/midpoint.rs', 'rust/midpoint-results.txt', 'setup.html#rust-runs',
      'first-failure.html#rattle-run', 'rattle-results/first-failure.txt'])
      assert(html.includes('href="' + href + '"'), lesson.slug + ' ' + href)
    const table = html.match(/id="rust-comparison".*?<table>(.*?)<\/table>/s)[1]
    assert.match(table, /Checks on<\/th><th scope="col">Checks off/)
    for (const key of ['low', 'high']) assert(table.includes(key + ' = ' + replay[key].toLocaleString('en-US')))
    const rows = [...table.matchAll(/<tr><th scope="row"><code>(.*?)<\/code><\/th>(.*?)<\/tr>/gs)]
    assert.deepEqual(rows.map(m => m[1]), ['(low + high) / 2', 'low + (high - low) / 2', 'low.midpoint(high)'])
    const format = n => n === 'panic' ? 'Panic' : n.toLocaleString('en-US')
    assert.deepEqual(rows.map(row => [...row[2].matchAll(/<\/span>([^<]+)<\/td>/g)].map(m => m[1].trim())),
      [[replay.checked, replay.unchecked], [replay.gap, replay.gap], [replay.library, replay.library]].map(pair => pair.map(format)))
  }
})

test('each midpoint lesson quotes its own Rattle log in a collapsed recording', () => {
  const outcomes = {
    'rust-bug': [0, 0, 0, -4],
    'missed-by-tests': [0, 3],
    'weak-contract': [0, 0, 0, 1],
    'first-contract': [0, 1],
    'first-failure': [0, 1],
    'source-to-silicon': [0, 0, 1, 0, 0, 1],
  }
  const suite = read('site/rattle-results/suite.txt')
  assert(suite.includes(revision))
  assert(suite.includes('Executed 11 out of 11 tests: 11 tests pass.'))
  assert.equal(suite.match(/^PASS /gm).length, 46)
  assert(suite.includes('Passed 64 crates and 14 upstream examples.'))
  assert.deepEqual(lessons.filter(l => page(l.slug).includes('id="rattle-run"')).map(l => l.slug), Object.keys(outcomes))
  for (const [slug, codes] of Object.entries(outcomes)) {
    const path = 'rattle-results/' + slug + '.txt'
    const log = read('site/' + path)
    assert(log.includes(revision) && !log.includes('Original failed'), slug)
    assert.deepEqual([...log.matchAll(/^exit (-?\d+)$/gm)].map(m => Number(m[1])), codes, slug)
    const recording = page(slug).match(/<details class="recorded" id="rattle-run">(.*?)<\/details>/s)?.[1]
    assert(recording?.includes('href="' + path + '"'), slug)
    assert(recording.includes('href="setup.html#rattle-runs"'), slug)
    const excerpt = recording.match(/<pre class="rust-evidence"><code>(.+?)<\/code>/s)[1]
    assert(escape(log).includes(excerpt), slug)
  }
})

test('links and fragments resolve, static assets need no network', () => {
  for (const name of readdirSync('site').filter((f) => f.endsWith('.html'))) {
    const html = read('site/' + name)
    assert(!/<(?:script|img|link)\b[^>]+(?:src|href)="https?:/i.test(html))
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (url.startsWith('https://')) continue
      const [path, id] = url.split('#')
      const target = join('site', path || name)
      assert(existsSync(target), name + ' links to missing ' + target)
      if (id) assert(read(target).includes('id="' + id + '"'), name + ' links to missing ' + url)
    }
  }
  for (const [, path] of read('assets/styles.css').matchAll(/url\(([^)]+)\)/g))
    assert(existsSync('site/assets/' + path), path)
})

test('syntax highlighting preserves every line of Rattle and AnTT', () => {
  for (const l of lessons) {
    const html = page(l.slug)
    const blocks = [...html.matchAll(/<pre tabindex="0"[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)]
    assert.equal(blocks.length, l.files.length)
    for (const [i, block] of blocks.entries()) {
      // Only line and token spans belong in a listing. Compare escaped text so
      // any unexpected markup, including HTML in a program literal, fails the test.
      const encoded = block[1]
        .split(/<span class="line" data-num="\d+">|<span class="tok-[a-z]+">|<\/span>/)
        .join('')
      assert.doesNotMatch(encoded, /[<>]/)
      assert.equal(encoded, escape(l.files[i].code), l.slug + ' ' + l.files[i].path)
      assert(l.files[i].notes.length)
    }
    assert(html.includes('class="exercise"'))
    assert.equal(html.includes('<small>Excerpt</small>'), !!l.excerpt)
  }
})

test('short previews precede the full program and include the corresponding explanation', () => {
  for (const slug of ['functions', 'slices', 'methods', 'closures'])
    assert(lessons.find(l => l.slug === slug)?.preview, slug)
  for (const l of lessons) {
    const html = page(l.slug)
    const previews = [...html.matchAll(/<section class="listing preview">(.*?)<\/section>/gs)]
    assert.equal(!!l.previewNote, !!l.preview, l.slug)
    assert.equal(previews.length, l.preview ? 1 : 0, l.slug)
    if (!l.preview) continue
    const [preview] = previews
    assert(preview.index < html.indexOf('<pre tabindex="0"'), l.slug)
    assert.equal(preview[1].match(/<pre><code>(.*?)<\/code><\/pre>/s)[1], l.preview.split('\n').map(highlight).join('\n'), l.slug)
    assert.equal(preview[1].match(/<p>(.*?)<\/p>/s)[1], prose(l.previewNote), l.slug)
    assert(!prose(l.previewNote).includes('`'), l.slug + ' unmatched backtick')
  }
})

test('AnTT listings start collapsed and the Rattle program remains visible', () => {
  for (const l of lessons) {
    const html = page(l.slug)
    const antt = l.files.filter(f => f.path.endsWith('.antt'))
    const sections = [...html.matchAll(/<details class="proof-files">(.*?)<\/details>/gs)]
    assert.equal(sections.length, antt.length ? 1 : 0, l.slug)
    if (!antt.length) continue
    const [proofs] = sections
    assert(html.indexOf('<pre tabindex="0"') < proofs.index, l.slug)
    assert.match(proofs[1], /<summary>[^<]+<\/summary>/)
    const paths = [...proofs[1].matchAll(/<pre tabindex="0" aria-label="([^"]+)">/g)].map(m => m[1])
    assert.deepEqual(paths, antt.map(f => f.path), l.slug)
  }
})

test('lesson markup stays escaped inside highlighted code and inline examples', () => {
  const literal = '<b title="A&B">text</b>'
  const encoded = '&lt;b title=&quot;A&amp;B&quot;&gt;text&lt;/b&gt;'
  assert.equal(escape(literal), encoded)
  assert.equal(prose('`' + literal + '`'), '<code>' + encoded + '</code>')
  assert.equal(highlight('// ' + literal), '<span class="tok-comment">// ' + encoded + '</span>')
})

test('the setup guide, lesson sources and workflows use the official Rattle pin', () => {
  assert.equal(upstream, 'https://github.com/anthropics/rattle')
  assert.match(revision, /^[a-f0-9]{40}$/)
  const tree = `${upstream}/tree/${revision}`
  assert(read('README.md').includes(tree))
  assert(page('setup').includes(`href="${tree}"`))
  for (const slug of ['setup', ...lessons.map((l) => l.slug)]) {
    const html = page(slug)
    for (const [, path] of html.matchAll(/data-source="([^"]+)"/g))
      assert(html.includes(`href="${upstream}/blob/${revision}/${path}"`), path)
  }
  for (const name of ['pages', 'examples']) {
    const workflow = read(`.github/workflows/${name}.yml`)
    assert(workflow.includes('repository: anthropics/rattle'), name)
    assert(workflow.includes('ref: ${{ steps.rattle.outputs.revision }}'), name)
  }
})

test('archive contains complete crates, proof files and expected output', () => {
  const temp = mkdtempSync(join(tmpdir(), 'example-check-'))
  try {
    execFileSync('unzip', ['-q', 'site/rattle-examples.zip', '-d', temp])
    const dir = join(temp, 'examples')
    assert.equal(read(join(dir, 'compare-rattle.py')), read('tools/compare-rattle.py'))
    assert.equal(read(join(dir, 'check-edits.py')), read('tools/check-edits.py'))
    assert.deepEqual(JSON.parse(read(join(dir, 'edits.json'))), manifest)
    for (const key of Object.keys(manifest))
      assert.equal(read(join(dir, 'diagnostics', key + '.txt')), read('site/diagnostics/' + key + '.txt'))
    for (const file of readdirSync('content/rattle')) {
      assert.equal(read(join(dir, 'rattle-results', file)), read('content/rattle/' + file))
      assert.equal(read('site/rattle-results/' + file), read('content/rattle/' + file))
    }
    for (const file of ['midpoint.rs', 'midpoint-results.txt', 'results.json']) {
      assert.equal(read(join(dir, 'rust', file)), read('content/rust/' + file))
      assert.equal(read('site/rust/' + file), read('content/rust/' + file))
    }
    assert(read(join(dir, 'README.txt')).includes(`${upstream}/tree/${revision}`))
    assert.equal(read(join(dir, 'note.txt')), 'hello\n')
    assert(read(join(dir, 'MODULE.bazel')).includes('path = "../rattle/rattle"'))
    for (const slug of Object.keys(cases)) {
      for (const version of ['working', 'broken']) {
        const demo = join(dir, 'proof-demos', slug, version)
        assert.equal(read(join(demo, 'src/Lib.antt')), model(slug, version) + '\n')
        assert.equal(read(join(demo, 'antt-project.json')), project('../../../../rattle/antt') + '\n')
      }
    }
    for (const item of lessons.filter((l) => l.excerpt)) assert(!existsSync(join(dir, item.slug)))
    for (const l of examples) {
      const file = (path) => read(join(dir, l.slug, path))
      for (const [path, text] of Object.entries(projectFiles(l)))
        assert.equal(file(path), text === '' ? '' : text + '\n')
      assert(file('BUILD.bazel').includes('name = "' + l.crate + '"'))
      assert(!/proved\s*=\s*False/.test(file('BUILD.bazel')))
      assert(file('proofs/Lib.antt').length > 0)
      for (const { code } of l.files) {
        for (const [, name] of code.matchAll(/Rattle\.(\w+)\.crate\./g)) assert.equal(name, l.crate)
      }
      if (!l.library) assert.equal(file('expected.txt'), l.stdout ?? (l.outcome.text + '\n'))
    }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})

test('excerpt commands match upstream Bazel rules', withRepo, () => {
  for (const l of lessons.filter((l) => l.excerpt)) {
    const [pkg, name] = l.target.slice(2).split(':')
    const build = read(join(repo, 'rattle', pkg, 'BUILD.bazel'))
    assert(build.includes('name = "' + name + '"'), l.slug)
    if (build.includes('program_test(')) assert.equal(l.command, 'bazel test ' + l.target + '_test')
    else assert.equal(l.command, 'bazel build ' + l.target)
  }
})

test('the Linux checks include every upstream excerpt target', () => {
  const workflow = read('.github/workflows/examples.yml')
  const catalogs = workflow.match(/--include-upstream (.*)/)[1].trim().split(/\s+/)
  const targets = catalogs.flatMap((file) => JSON.parse(read(file)).filter((l) => l.excerpt))
  assert.deepEqual(targets.map((l) => l.slug), lessons.filter((l) => l.excerpt).map((l) => l.slug))
})

test('local source links and compiler version match this checkout', withRepo, () => {
  for (const slug of ['setup', ...lessons.map((l) => l.slug)]) {
    for (const [, path] of page(slug).matchAll(/data-source="([^"]+)"/g))
      assert(existsSync(join(repo, path)), path)
  }
  const version = execFileSync('unzip', ['-p', 'site/rattle-examples.zip', 'examples/.bazelversion'], {
    encoding: 'utf8',
  })
  assert.equal(version, read(join(repo, 'rattle/tests/outside/.bazelversion')))
})

test('each exercise precedes its recorded edit and has a collapsed answer', () => {
  for (const l of lessons) {
    const html = page(l.slug)
    const question = html.indexOf('<p>' + prose(l.try) + '</p>')
    assert(question > html.indexOf('<section class="exercise">'), l.slug)
    assert(!prose(l.try).includes('`'), l.slug + ' unmatched backtick')
    const answer = html.match(/<details>\s*<summary>Check your answer<\/summary>\s*<p>(.*?)<\/p>/s)
    assert(answer, l.slug)
    assert(question < answer.index, l.slug)
    if (cases[l.slug]) assert(answer.index < html.indexOf('id="compare"'), l.slug)
    if (l.slug === 'missed-by-tests') assert(answer.index < html.indexOf('id="move-title"'), l.slug)
    assert(!answer[1].includes('`'), l.slug + ' unmatched backtick')
    assert.equal(answer[1], prose(l.answer), l.slug)
  }
})

test('the seven-coin exercise asks for a missing promise before revealing the recorded clause', () => {
  const coins = lessons[0]
  const html = page(coins.slug)
  const clause = 'ensures balanced { result.1 ≤ result.0 + 1 }'
  assert(!coins.files[0].code.includes(clause))
  assert(edits[coins.slug].prepare[1].includes(clause))
  assert(coins.answer.includes(clause))
  const answer = html.indexOf('<summary>Check your answer</summary>')
  assert(answer > 0 && answer < html.indexOf('id="compare"'))
  assert(!html.slice(0, answer).includes('balanced'))
  const rows = coins.outcome.text.split('\n').slice(1).map(row => row.trim().split(/\s+/))
  assert.deepEqual(rows, [['3', 'and', '4', 'yes', 'yes'], ['4', 'and', '3', 'yes', 'no'], ['2', 'and', '5', 'yes', 'yes']])
  assert(html.includes(escape(coins.outcome.text)))
})

test('every lesson pairs captions with accessible images and shows only the first step', () => {
  for (const { slug } of lessons) {
    const walk = page(slug).match(/<section class="walk".*?<\/section>/s)?.[0]
    assert(walk, slug)
    assert(!/\b(?:NaN|undefined)\b/.test(walk), slug)
    const images = [...walk.matchAll(/<svg role="img" aria-label="([^"]+)" viewBox="0 0 320 112"( hidden)?>(.+?)<\/svg>/gs)]
    const captions = [...walk.matchAll(/<div( aria-hidden="true")?><h2>[^<]+<\/h2><p>(.*?)<\/p>/g)]
    assert(images.length > 1, slug)
    assert.equal(captions.length, images.length, slug)
    assert.equal(new Set(images.map((m) => m[1])).size, images.length, slug + ' repeated image description')
    assert.equal(new Set(images.map((m) => m[3])).size, images.length, slug + ' repeated picture')
    assert(walk.includes('Step <b>1</b> of ' + images.length), slug)
    for (const [i, image] of images.entries()) {
      assert.equal(!!image[2], i > 0, slug)
      assert.equal(!!captions[i][1], i > 0, slug)
      assert(!captions[i][2].includes('`'), slug + ' unmatched backtick')
    }
  }
})

test('the binary search diagrams and results agree with the program’s sorted weights', () => {
  const lesson = lessons.find((l) => l.slug === 'binary-search')
  const code = lesson.files[0].code
  const weights = JSON.parse(code.match(/= &(\[[\d, ]+\])/)[1])
  assert.deepEqual(weights, weights.toSorted((a, b) => a - b))
  const targets = [...code.matchAll(/binary_search\(&(\d+)\)/g)].map((m) => Number(m[1]))
  const results = targets.map((target) => {
    const last = weights.lastIndexOf(target)
    return last >= 0 ? `Ok(${last})` : `Err(${weights.filter((w) => w < target).length})`
  })
  assert.equal(lesson.outcome.text, results.join('\n'))
  const walk = page(lesson.slug).match(/<section class="walk".*?<\/section>/s)[0]
  for (const [, svg] of walk.matchAll(/<svg role="img".*?>(.*?)<\/svg>/gs)) {
    const crates = [...svg.matchAll(/class="value">(\d+)<\/text>/g)]
    assert.deepEqual(crates.map((m) => Number(m[1])), weights)
  }
  for (const result of results) assert(walk.includes('<code>' + result + '</code>'))
})
