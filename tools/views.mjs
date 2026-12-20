import { chapters, examples, lessons, neighbor, revision, upstream } from './catalog.mjs'
import { icon, emblem } from './icons.mjs'
import { highlight, escape, prose } from './highlight.mjs'
import { illustrated, walkthrough } from './walkthroughs.mjs'
import { diagnosticKeywords, exerciseResults } from './diagnostics.mjs'
import { comparison, hasComparison } from './comparison.mjs'
import { recordedRun, rustComparison, rustCommands } from './rust-comparison.mjs'
import { demos, demoFor } from './wasm.mjs'

const project = 'https://github.com/drpaneas/rattlebyexample'
const source = (path) => `${upstream}/blob/${revision}/${path}`
const ext = (url, text) =>
  `<a class="external-link" target="_blank" rel="noopener" href="${url}">${text} ${icon('external', 15)}</a>`
const local = (path, label = path) =>
  `<a target="_blank" rel="noopener" data-source="${escape(path)}" href="${source(path)}">${escape(label)} ${icon('external', 14)}</a>`
const copyButton = `<button type="button" class="copy" aria-label="Copy code">${icon('copy', 16)}${icon('check', 16)}<span>Copy</span></button>`
function frame(title, desc, body, page) {
  const home = page === 'home',
    setup = page === 'setup'
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${home ? 'Rattle by Example' : escape(title) + ' · Rattle by Example'}</title>
  <meta name="description" content="${escape(desc.replaceAll('`', ''))}">
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg">
  <script>try { if (localStorage.getItem('theme')==='dark') document.documentElement.dataset.theme='dark' } catch {}</script>
  <link rel="stylesheet" href="assets/styles.css">
  <script defer src="assets/site.js"></script>
</head>
<body class="${page}" id="top">
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap bar">
  <a class="brand" href="index.html"><img src="assets/logo.svg" alt="" width="34" height="32">Rattle by Example</a>
  <nav id="navigation" aria-label="Main">
    <a href="index.html#examples" ${setup ? '' : 'aria-current="true"'}>Examples</a>
    <a href="setup.html" ${setup ? 'aria-current="page"' : ''}>Setup guide</a>
    ${ext(project, 'GitHub')}
  </nav>
  <div class="actions">
    ${home ? '' : `<a aria-label="Search examples" href="index.html#search" title="Search examples (/)">${icon('search')}</a>`}
    <button id="theme" type="button" aria-label="Toggle dark mode">${icon('moon', 21)}${icon('sun', 21)}</button>
    <button class="toggle" type="button" aria-label="Menu" aria-controls="navigation" aria-expanded="false">${icon('menu', 23)}${icon('clear', 23)}</button>
  </div>
</div></header>
<main id="main">${body}</main>
<footer><div class="wrap">
  <span>Inspired by <a href="https://gobyexample.com/" target="_blank" rel="noopener">Go by Example</a></span>
  <div><a href="setup.html#sources">Sources &amp; credits</a><a href="#top">Back to top ${icon('up', 15)}</a></div>
</div></footer>
</body></html>`
}

function row(l) {
  const searchable = [
    l.chapter,
    l.slug,
    l.slug.replaceAll('-', ' '),
    l.files.map((f) => f.code).join(' '),
    l.intro,
    l.preview || '',
    l.excerpt ? 'upstream excerpt' : 'standalone',
    demos.has(l.slug) ? 'live wasm webassembly' : '',
    l.slug === 'named-clauses' ? 'named clauses balanced split fair' : '',
    illustrated(l.slug) ? 'illustrated walkthrough' : '',
    diagnosticKeywords(l.slug),
    hasComparison(l.slug) ? 'proof failure broken code AnTT counterexample' : '',
  ]
    .join(' ')
    .replace(/\s+/g, ' ')
  const badge = demos.has(l.slug) ? '<small>Live</small>' : l.excerpt ? '<small>Excerpt</small>' : ''
  return `<li data-index="${escape(searchable)}"><a href="${l.slug}.html"><span class="num">${l.number}</span><span>${escape(l.title)}</span>${badge}${icon('next', 16)}</a></li>`
}
export function home() {
  const desc =
    `Rattle is an experimental language from Anthropic. Write down what a function promises and the compiler checks the proof for every input you allow.`
  return frame(
    '',
    desc,
    `
  <section class="hero">
    <div class="scenery" aria-hidden="true"></div>
    <div class="wrap"><div class="intro">
      <h1>Rattle by Example</h1>
      <p>${desc}</p>
      <div class="starts">
        <a class="primary" href="named-clauses.html">Split seven coins ${icon('arrow', 19)}</a>
        <a href="hello-world.html">Hello World ${icon('arrow', 17)}</a>
      </div>
    </div></div>
  </section>
  <section class="wrap purpose" aria-label="About Rattle">
    <details>
      <summary>Why learn Rattle?</summary>
      <p>Imagine reviewing a change that an AI wrote overnight. You asked it to divide seven coins fairly. It kept all seven coins, but gave five to one child. What promise would have caught the mistake?</p>
      <p>${local('README.md', 'Anthropic built Rattle')} to explore how to prove properties of fast programs while keeping the amount of code we have to trust small. A person or an AI can write the implementation and proof. You still need to decide whether the promise describes the job.</p>
      <p>Rattle looks like Rust. In a verified build the compiler turns promises into facts to prove. A proof checker called AnTT checks the evidence. Read <a href="setup.html#trust">what the proof covers</a>.</p>
    </details>
    <details>
      <summary>Coming from Rust, Python or Go?</summary>
      <p><strong>Rust</strong> · Follow a <a href="linear-types.html">boarding pass</a> that must be used exactly once. If you just need a midpoint, Rust already has one. The <a href="rust-dialect.html">optional case study</a> asks what else a caller can prove about it.</p>
      <p><strong>Python</strong> · A short script can check whether today’s file is sorted. For a sorting routine, how would you show it <a href="verified-sort.html">keeps every duplicate</a> on every input?</p>
      <p><strong>Go</strong> · Take one operation from a service you know. What should happen to its shared counter if the caller <a href="cancellation.html">cancels halfway through</a>? Try writing that promise in Rattle.</p>
      <p>This release is an unmaintained research preview. Use it to experiment. The authors advise against production use.</p>
    </details>
  </section>
  <section class="wrap catalog" id="examples" aria-labelledby="all">
    <div class="controls">
      <h2 id="all"><span>All examples</span> <span class="badge" aria-live="polite">${lessons.length}</span></h2>
      <div class="search">${icon('search', 19)}<input type="search" id="search" placeholder="Search examples…" autocomplete="off" spellcheck="false" aria-label="Search examples" aria-keyshortcuts="/"><kbd>/</kbd><button type="button" hidden aria-label="Clear search">${icon('clear', 18)}</button></div>
    </div>
    <p class="catalog-key">Change inputs in <button type="button" class="find-live" hidden>${demos.size} Live examples</button><noscript>the Live examples with JavaScript enabled</noscript> using WebAssembly. ${examples.length} lessons have their own project. The ${lessons.length - examples.length} marked <strong>Excerpt</strong> come from larger programs.</p>
    <div class="chapters">
    ${chapters
      .map(
        ([name, items], i) => `<section class="chapter"><h3>${emblem(i)}${escape(name)}</h3>
      <ol start="${Number(items[0].number)}">${items.map(row).join('\n')}</ol></section>`,
      )
      .join('\n')}
    </div>
    <div id="empty" hidden><h3>No matching examples</h3><p>Try a topic like “vectors” or a keyword like “ensures”.</p><button type="button">Clear search</button></div>
  </section>`,
    'home',
  )
}

function command(text) {
  return `<div class="shell snippet"><pre><code>${escape(text)}</code></pre>${copyButton}</div>`
}

function midpointDemo() {
  return `<section class="listing midpoint" aria-labelledby="move-title" hidden>
    <div>
      <h2 id="move-title">Move the ten-record window</h2>
      <p>Jump to the first overflow, then lower the starting index by one. The browser simulates the arithmetic for each input.</p>
      <div class="bounds">
        <label>Start <input id="low" type="number" inputmode="numeric" min="0" max="4294967285" value="10" required></label>
        <button type="button" data-start="2147483643">First overflow</button>
        <button type="button" data-start="10">Reset</button>
      </div>
    </div>
    <output for="low" aria-live="polite" aria-atomic="true"></output>
  </section>`
}

function runner(demo) {
  if (!demo) return ''
  const { name, inputs, hint, requires, wasm } = demo
  const fields = inputs.map(({ id, max, value }) =>
    `<label>${id} <input id="arg-${id}" type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${value}" required></label>`,
  )
  return `<div class="live" id="live" data-wasm="${wasm}" data-fn="${name}" data-requires="${escape(requires ?? '')}">
    <form hidden novalidate aria-label="Run ${name} in WebAssembly">
      <p>${escape(hint)}</p>
      <div class="arguments">${fields.join('')}
        <button class="primary" type="submit">${icon('play', 16)} Run</button>
        <button type="reset">Reset</button>
      </div>
      <output for="${inputs.map(p => 'arg-' + p.id).join(' ')}" aria-live="polite" aria-atomic="true"></output>
    </form>
    <p class="unavailable">This demo needs JavaScript and WebAssembly. You can still follow the walkthrough.</p>
    <p class="scope"><a href="setup.html#live">WebAssembly</a> runs one call. Only the native Rattle build checks proofs.</p>
  </div>`
}

function listing({ path, code, notes }, excerpt, demo) {
  const lines = code.split('\n')
  const rows = lines
    .map((line, i) => `<span class="line" data-num="${i + 1}">${highlight(line)}</span>`)
    .join('\n')
  return `<section class="listing">
    <div class="file snippet">
      <div class="file-head"><h2>${icon('file', 17)} ${escape(path)}${excerpt ? ' <small>Excerpt</small>' : ''}</h2>${copyButton}</div>
      <pre tabindex="0" aria-label="${escape(path)}"><code>${rows}</code></pre>
      ${runner(demo)}
    </div>
    <ol class="notes" aria-label="Line notes for ${escape(path)}">${notes.map((n) => `<li><button type="button" title="Highlight line ${n.line}" data-line="${n.line}" aria-label="Highlight line ${n.line}" aria-pressed="false">${n.line}</button><p>${prose(n.text)}</p></li>`).join('')}</ol>
    </section>`
}

function pager(l, dir) {
  const prev = dir === 'prev'
  return `<a class="${dir}" rel="${dir}" href="${l ? l.slug + '.html' : 'index.html#examples'}">${prev ? icon('back') : ''}
    <span><small>${l ? (prev ? 'Previous' : 'Next example') : prev ? 'Index' : 'Back to'}</small>${l ? escape(l.title) : 'All examples'}</span>
    ${prev ? '' : icon('arrow')}</a>`
}

function furtherReading(slug) {
  const sections = {
    'named-clauses': `<h2>Review the promise</h2>
      <p>The original function already gave three and four. Adding a third promise changes what a caller can count on. If a person or an AI rewrites the function tomorrow, check whether they changed the promises too.</p>
      <p>These named clauses form a <strong>contract</strong>. The compiler turns each promise into a goal. Rattle’s standard automation finds proofs for this example and AnTT checks them. You decide whether the contract says enough.</p>
      <p>Keep all seven coins. If you remove <code>ordered</code>, would four and three pass again? Predict the answer, then try it.</p>
      <div class="splits" hidden>
        <div>
          <label><input type="checkbox" id="ordered" checked> <code>ordered</code></label>
          <label><input type="checkbox" id="balanced" checked> <code>balanced</code></label>
        </div>
        <p>Splits these promises allow</p>
        <output for="ordered balanced" aria-live="polite" aria-atomic="true"></output>
      </div>
      <details><summary>Check the swap</summary><p>Yes. The total is seven and 3 ≤ 4 + 1. In fact, even seven and zero pass. We still need the rule that puts the smaller share first.</p></details>
      <p>New to this syntax? Start with <a href="hello-world.html">Hello World</a> and revisit the coins after <a href="tuples.html">tuples</a>. Or follow <a href="setup.html#trust">how far a proof goes</a>.</p>`,
    'rust-dialect': `<h2>Two different compilers</h2>
      <p>All the <code>.rt</code> files in this case study go through Rattle. The dialect attribute changes its rules. Only the separate <a href="rust/midpoint.rs">midpoint.rs</a> experiment uses <code>rustc</code>. <a href="source-to-silicon.html#rust-comparison">Jump to the comparison</a>.</p>`,
    'rust-bug': `<h2>Where the bug came from</h2>
      <p>${ext('https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/', 'Joshua Bloch described a Java search')} with signed integers. Here a wrapped unsigned index can point to an existing record in the wrong part of the file.</p>`,
    'missed-by-tests': `<h2>What would you test next?</h2>
      <p>Try two odd endpoints, two equal endpoints and a range ending at <code>u32::MAX</code>. A property test could compare many pairs against a reference calculation using 64-bit arithmetic. These tests are useful even with a proof. They can expose mistakes in the rule we ask the checker to enforce.</p>`,
    'weak-contract': `<details><summary>How many pairs could we test?</summary>
      <p>There are <code>n = 2³²</code> possible values for each endpoint. With <code>low = 0</code> all <code>n</code> values of <code>high</code> are legal. With <code>low = 1</code> there are <code>n − 1</code>. Add the rows down to one and you get <code>n × (n + 1) / 2</code>, or 9,223,372,039,002,259,456 pairs. At a hypothetical billion checks per second, that would take about 292 years.</p></details>`,
    'first-contract': `<h2>Find the same idea in the library</h2>
      <p>Look inside ${local('rattle/library/std/src/collections/vec_deque/search.rt', 'VecDeque::binary_search_by')}. Its search loop uses this gap calculation with <code>usize</code> indices. The ${local('rattle/library/core/src/num/unsigned/arithmetic.rt', 'unsigned midpoint method')} also handles reversed arguments. Its contract states the same average, even though its body uses a bit shift.</p>`,
    'first-failure': `<h2>See the Rattle compiler’s goal</h2>
      <p>In the downloaded <code>first-failure/src/lib.rt</code>, replace the body with <code>(low + high) / 2</code>. From <code>examples/</code> on a supported host, inspect the open goals and then try the proved build.</p>
      ${command('bazel run //first-failure:first_failure.dev\nbazel build //first-failure:first_failure')}
      <p>The <a href="rattle-results/first-failure.txt">compiler log</a> shows <code>overflow_add-result</code> failing with two equal endpoints. A search usually skips empty windows. Would requiring <code>low &lt; high</code> fix this? The <a href="missed-by-tests.html#move-title">ten-record window</a> still overflows. So do the unequal endpoints in the standalone AnTT model. All three sums reach 2³².</p>`,
    'source-to-silicon': `<h2>Where the proof stops</h2>
      <p>This program proves progress on one branch. It never reads a record. The <a href="binary-search.html">binary search lesson</a> shows what a complete library search promises about the returned index and duplicate keys.</p>
      <p>The proof relies on the front end, the proof checker and the machine model. A signal can kill the process, and even a verified program can run out of stack. See the <a href="setup.html#trust">assumptions</a> and the <a href="verified-compiler.html">expression compiler</a> for a theorem about the output of an actual executable.</p>`,
    'binary-search': `<h2>What can a caller rely on?</h2>
      <p>Picking the last match is a choice made by the library. The ${local('rattle/library/core/src/slice/search.rt', 'search contract')} uses ${local('rattle/library/core/specs/Sequences/Search.antt', 'Finds')} to express it. A different library could promise the first one, or either one.</p>
      <p>Shuffle the crates and the guarantee changes. Rattle still promises that an <code>Ok</code> index is in bounds. Its claim about finding the right item depends on the slice being sorted. The <a href="verified-sort.html">verified sort</a> shows how a caller could establish that fact.</p>`,
    'verified-inx': `<p>Compare the four clauses with the ${ext('https://www.masswerk.at/6502/6502_instruction_set.html#INX', '6502 instruction reference')}. The emulator models a 6502 register update. The Rattle compiler still targets x86-64 Linux.</p>`,
    'verified-compiler': `<h2>Run the expression compiler</h2>
      <p>From the upstream <code>rattle/</code> directory, use the example’s command-line driver to make a fresh executable. On the supported Linux host, the final command should print <code>-21</code>.</p>
      ${command("bazel build //examples/exprc/cli\nwork=$(mktemp -d)\necho '1 2 add 7 mul neg' | bazel-bin/examples/exprc/cli/cli > \"$work/program\"\nchmod +x \"$work/program\" && \"$work/program\"")}
      <p>Compare this with <a href="hello-world.html">Hello World</a>. That program displays a greeting without a contract on its text. Here, the exact output bytes are part of the theorem. Revisit <a href="source-to-silicon.html">From source to silicon</a> for the distinction between the machine model and the real host.</p>`,
  }
  return sections[slug] ? `<section class="related">${sections[slug]}</section>` : ''
}

// A specific question for the next encounter with the same idea.
function relatedLesson(slug) {
  const links = {
    'requires-and-ensures': ['option', 'If an outside caller can overbook a train, who should check the numbers?'],
    'total-functions': ['recursive-proofs', 'How do we show that a recursive call eventually returns?'],
    testing: ['open-goals', 'How can we tell a false promise from a missing proof?'],
    specifications: ['branch-proof', 'How do you prove a promise when the function takes two different paths?'],
    tuples: ['named-clauses', 'Which promise catches a swap of two numbers with the same type?'],
    arithmetic: ['overflow', 'What if the answer has to stay in a byte?'],
    overflow: ['simd', 'What does a bright pixel look like after it wraps?'],
    slices: ['option', 'How does a caller tell zero from a missing answer?'],
    vectors: ['verified-stack', 'Can you prove that Back restores the previous history?'],
    boxes: ['verified-stack', 'Who owns the old buffer when a stack grows?'],
    'utf-8': ['threads', 'Can two threads count bytes and characters in the same word?'],
    iterators: ['shared-borrows', 'What lets two readers use the same text?'],
    structs: ['linear-types', 'What happens if a type has no Drop implementation?'],
    'linear-types': ['drop-and-copy', 'What changes if the seat number can appear on two slips?'],
    option: ['requires-and-ensures', 'An internal helper could require booked ≤ capacity. What would each caller have to prove?'],
    'reference-contracts': ['mutable-borrows', 'Write down what reroute returns and what happens to the platform number.'],
    'local-proofs': ['first-contract', 'Which formula preserves the average even for two odd inputs?'],
    'loop-invariants': ['termination-measures', 'Does a step make progress even when the count stays put?'],
    'async-blocks': ['cancellation', 'What if the caller stops polling?'],
    'bit-shifts': ['requires-and-ensures', 'Who has to prove an input is small enough?'],
    assembly: ['verified-assembly', 'Can two implementations make the same promise about the final three elements?'],
    'verified-allocator': ['linear-types', 'How is permission to free a block like a single-use ticket?'],
    'verified-sort': ['named-clauses', 'Which two promises kept all the coins but still allowed an unfair split?'],
    'verified-compiler': ['rust-dialect', 'Finished the main course? Follow the optional Rust case study.'],
    'first-contract': ['first-failure', 'Keep this contract. What happens when we put the original formula back?'],
  }
  if (!links[slug]) return ''
  const [target, question] = links[slug]
  const lesson = lessons.find(l => l.slug === target)
  return `<p class="related">${escape(question)} <a href="${target}.html">${escape(lesson.title)}</a></p>`
}

export function lesson(l, i) {
  const extras = l.files.slice(1)
  const demo = demoFor(l)
  const recorded = recordedRun(l)
  const isEnd = l.slug === 'source-to-silicon'
  const edit = l.slug === 'missed-by-tests' ? midpointDemo() : comparison(l)
  const action = l.excerpt
    ? 'Check the upstream example'
    : l.test
      ? 'Run the tests'
      : l.library
        ? 'Check the proof'
        : 'Run the example'
  const context = l.excerpt
    ? 'This excerpt relies on other files in the original crate. From the <code>rattle/</code> directory inside the Rattle checkout, use the full target.'
    : (l.slug === 'hello-world' ? 'Open <code>hello-world/src/main.rt</code> in the archive. A crate is a unit the compiler builds. This one produces an executable. ' : '') +
      'From the <code>examples/</code> directory on x86-64 Linux, ' +
      (l.test
        ? 'run the test target to check both the proofs and the test results.'
        : l.library
          ? 'build the library to check its proof obligations. A successful build normally prints no proof text.'
          : 'use Bazel to build and run this program.')
  return frame(
    l.title,
    l.intro,
    `
  <article class="wrap">
    <div class="trail"><a href="index.html#examples">${icon('back', 17)} All examples</a><span>${icon('next', 14)} ${escape(l.chapter)}</span><small>${l.number} / ${lessons.length}</small></div>
    <h1>${escape(l.title)}</h1>
    <p class="lead">${prose(l.intro)}${demo ? ' <a href="#live">Try it live</a>' : ''}${isEnd ? ' <a href="#rust-comparison">See the Rust comparison</a>' : ''}</p>
    ${walkthrough(l.slug)}
    ${l.preview ? `<section class="listing preview">
      <pre><code>${l.preview.split('\n').map(highlight).join('\n')}</code></pre>
      <div><h2>${l.slug === 'recursive-proofs' ? 'AnTT excerpt' : 'Start here'}</h2><p>${prose(l.previewNote)}</p></div>
    </section>` : ''}
    ${listing(l.files[0], l.excerpt, demo)}
    ${extras.length ? `<details class="proof-files">
      <summary>Explore the AnTT ${extras.some(f => f.path.startsWith('proofs/')) ? 'proof files' : 'specification'}</summary>
      ${extras.map(f => listing(f, l.excerpt)).join('')}
    </details>` : ''}
    <div class="after">
      <section class="result"><h2>${icon('terminal', 18)} ${escape(l.outcome.label)}</h2><pre><code>${escape(l.outcome.text)}</code></pre></section>
      <section class="exercise">
        <h2>Try it</h2>
        <p>${prose(l.try)}</p>
        <details><summary>Check your answer</summary><p>${prose(l.answer)}</p></details>
        ${exerciseResults(l.slug)}
      </section>
    </div>
    ${edit ? `<div class="experiment">${l.slug === 'missed-by-tests' ? '' : '<h2>Explore a recorded edit</h2>'}${edit}</div>` : ''}
    ${recorded}
    ${isEnd ? rustComparison() : ''}
    ${furtherReading(l.slug)}
    ${relatedLesson(l.slug)}
    <section class="run"><h2>${action}</h2>
      <p>${context} <a href="setup.html">Setup guide</a></p>
      ${command(l.command)}
      ${l.excerpt ? '' : `<a class="download" href="rattle-examples.zip" download>${icon('download', 16)} Download all example crates</a>`}
    </section>
    <details class="refs"><summary>Related source files</summary>
      <ul>${l.refs.map((p) => `<li>${local(p)}</li>`).join('')}</ul>
    </details>
    <nav class="pager" aria-label="Example navigation">${pager(neighbor(i, -1), 'prev')}${pager(neighbor(i, 1), 'next')}</nav>
  </article>`,
    'lesson',
  )
}

export function setup() {
  return frame(
    'Setup guide',
    'How to read, build and check the Rattle examples locally.',
    `
  <article class="wrap guide">
    <div class="trail"><a href="index.html#examples">${icon('back', 17)} All examples</a></div>
    <h1>Setup guide</h1>
    <p class="lead">You can read every example offline. To build and verify the full Rattle crates, you’ll need an x86-64 Linux machine with AVX2.</p>
    <h2>Reading the examples</h2>
    <p>Start with <a href="named-clauses.html">seven coins</a>. Which two promises allow an unfair split? Try adding one more. If you prefer to learn the syntax first, begin with <a href="hello-world.html">Hello World</a>.</p>
    <p>Try a prediction without installing anything. In <a href="requires-and-ensures.html#compare">Requires and ensures</a>, select <strong>Broken code</strong> to see <code>next(255)</code>. Predict what the compiler will say, then choose <strong>Rattle error</strong>. In <a href="testing.html">Tests and contracts</a>, compare a call that breaks a promise with a test that expects the wrong answer.</p>
    <p>Press <kbd>/</kbd> to search. Select a line number in the notes to highlight its code. Use the left and right arrow keys to move between examples.</p>
    <p>Each lesson opens with an illustrated walkthrough. Try <a href="binary-search.html">Binary search</a>. Predict which crate comes next, then select <strong>Next step</strong> to find out. While a walkthrough button has focus, the arrow keys move between steps.</p>
    <p>The lessons use plain Rattle unless they explicitly select a dialect. Arithmetic, casts and indexing can generate proof obligations. The <code>#![dialect(Rust)]</code> mode has different rules. For example, an out-of-bounds index in that dialect can panic at runtime.</p>
    <p>Expected output describes what a program should print for the supplied input. Walkthroughs trace values by hand. See the ${ext(project + '/actions/workflows/examples.yml', 'Linux checks')} for build results, proofs, tests and output comparisons.</p>
    <h2 id="live">What runs in a Live example?</h2>
    <p>In <a href="named-clauses.html#live">Seven coins</a>, enter 8 and press <strong>Run</strong>. You should get <code>(4, 4)</code>. In <a href="requires-and-ensures.html#live">Requires and ensures</a>, enter 255. The demo checks the input rule and skips the call. A native Rattle build requires the caller to prove that rule ahead of time.</p>
    <p>When we build the site, a small translator reads the arithmetic and input conditions of ten functions and turns them into WebAssembly. Your browser runs that translation offline. You can change the numbers. It cannot compile your own Rattle code or check AnTT proofs. The <a href="#trust">native proof</a> applies to the original Rattle program and does not cover this translation.</p>
    <h2 id="build">1. Prepare the compiler</h2>
    <p>These examples use ${ext(upstream + '/tree/' + revision, 'Anthropic’s Rattle')} at revision <code>${revision.slice(0, 9)}</code>. This unmaintained release is a research preview. Its authors advise against production use. Use an isolated environment with trusted code and caches. The current toolchain cannot run natively on macOS.</p>
    <p>Allow 32 GiB of RAM, about 10 GB of free disk, and network access. Install GCC, rustup, Bash 4.4 or newer, GNU coreutils 8.31 or newer, and Bazelisk as <code>bazel</code>. Follow the ${local('rattle/README.md', 'compiler build instructions')}.</p>
    <p>For a fresh checkout, run these commands from the directory where you want to keep Rattle and the examples.</p>
    ${command(`git clone ${upstream}.git rattle\ngit -C rattle checkout --detach ${revision}`)}
    <p>Check for <code>rattle/rattle/build/rattle</code> first. If it’s missing, a bootstrap takes roughly four to six hours on 12 cores.</p>
    ${command('(cd rattle/antt && rustup target add x86_64-unknown-linux-musl)\n(cd rattle/rattle && ./bootstrap.sh)')}
    <h2>2. Get the examples</h2>
    <p>The download contains ${examples.length} standalone crates and a plain-text sample for the file lesson. The other ${lessons.length - examples.length} lessons are excerpts. Their commands run inside the original checkout, with the original proofs and test inputs.</p>
    <a class="primary" href="rattle-examples.zip" download>${icon('download', 18)} Download example crates</a>
    <p>Unzip the archive beside the checkout. The module uses a relative path to Rattle. If you keep it elsewhere, update <code>examples/MODULE.bazel</code>.</p>
    ${command('unzip rattle-examples.zip\ncd examples\nbazel run //hello-world:hello_world')}
    <p>You should see <code>Hello, world!</code>. The first build also checks the logic and standard library, which can take several minutes.</p>
    <p>To try an edit, change the greeting in <code>hello-world/src/main.rt</code> and repeat just the <code>bazel run</code> command from <code>examples/</code>. Compare the output with <code>hello-world/expected.txt</code>. Restore the greeting before checking the whole archive.</p>
    <h2>3. Check a contract</h2>
    <p>Open <a href="requires-and-ensures.html">Requires and ensures</a>. A crate puts code and contracts in <code>src/</code>, mathematical definitions in <code>specs/</code>, and answers to proof obligations in <code>proofs/</code>. The <code>BUILD.bazel</code> file names the crate and its dependencies.</p>
    ${command('bazel build //requires-and-ensures:requires_and_ensures')}
    <p>Change <code>next(254)</code> to <code>next(255)</code> in <code>requires-and-ensures/src/lib.rt</code>. The new argument <a href="diagnostics/requires-and-ensures.txt">violates the precondition</a>. To inspect open goals as you edit, use the development target.</p>
    ${command('bazel run //requires-and-ensures:requires_and_ensures.dev')}
    <p>Restore the original call and repeat the normal build. The development command alone gives no verdict. A successful proved build checks the stated claims under the <a href="${source('rattle/docs/THREAT_MODEL.md')}" data-source="rattle/docs/THREAT_MODEL.md">Rattle threat model</a>. Unproved builds carry no guarantees.</p>
    <h2>4. See when a test fails</h2>
    <p>Open <a href="testing.html">Tests and contracts</a>. Run both tests once, then make one change at a time in <code>testing/src/lib.rt</code>. Repeat this command after each edit.</p>
    ${command('bazel test --test_output=errors //testing:testing_test')}
    <p>First change the expected answer in <code>assert_eq!</code> from 4 to 5. The call <code>half(8)</code> still meets its precondition. Look for the test name <code>halves_eight</code> and the word <code>panicked</code> in the <a href="diagnostics/wrong-expectation.txt">test log</a>. In this crate a failed assertion prints neither value.</p>
    <p>Restore 4 and change the input from 8 to 7. Now the build stops before either test runs. The caller <a href="diagnostics/odd-input.txt">cannot prove that 7 is even</a>. Restore 8 and rerun the tests to check your fix.</p>
    <h2 id="trust">What a verified build means</h2>
    <p>A contract divides responsibility. Each caller must establish <code>requires</code>. The function must keep its <code>ensures</code> promises whenever it returns. These clauses cost no runtime checks. Under the execution assumptions, <code>#[total]</code> also requires termination and freedom from panics.</p>
    <p>A tactic can find a proof automatically, or a programmer can supply it. AnTT checks that proof. If an AI writes a new implementation, review the promises too. Removing the clause that preserves every item can make <a href="verified-sort.html">a broken sort</a> look correct.</p>
    <p>Follow <a href="source-to-silicon.html">From source to silicon</a> before trying the <a href="verified-compiler.html">expression compiler</a>. Rattle trusts its translation into MIR, the compiler’s intermediate representation. AnTT checks proofs about MIR. For programs without foreign code, the ${local('rattle/compiler/backend/refinement/README.md', 'backend theorem')} relates execution on a model of Linux and x86-64 to that verified MIR. Agreement with hardware is tested. Resource exhaustion, signals and the environment can still affect a run.</p>
    <h2 id="diagnostics">Read a Rattle diagnostic</h2>
    <p>In <a href="first-failure.html#compare">Break the proof</a>, use the tab buttons or arrow keys to switch from the working code to the broken code and then to <strong>Rattle error</strong>. The compiler names the failing addition and gives two inputs. In other lessons it may point to a proof in <code>proofs/</code> or report an open goal without giving any inputs.</p>
    <p>We built each original first and made each edit in a temporary copy. The panels show excerpts with shorter paths and joined lines. <strong>View edit and log</strong> opens the patch, commands, statuses and compiler output. <a href="testing.html#edit-wrong-expectation">A failed test</a> and <a href="binary-search.html#compare">a runtime panic</a> happen after compilation. The log identifies the step that failed.</p>
    <p>To find another example of a diagnostic, <a href="index.html#search">search the index</a> for a goal name such as <code>overflow_add-result</code> or words from a message such as <code>assigned twice</code>.</p>
    <p>After <a href="#build">building Rattle</a>, run these commands from the extracted <code>examples/</code> directory. Keep the pinned checkout at <code>../rattle</code>. The first command lists the edits and the second checks just the overflowing midpoint.</p>
    ${command('python3 check-edits.py --list\npython3 check-edits.py first-failure')}
    <p>Run <code>python3 check-edits.py</code> without arguments to repeat every edit. Compare your <code>edit-runs/</code> files with the recordings under <code>diagnostics/</code>. Temporary package names and the inputs chosen by a tactic can vary.</p>
    <h3>Compare a standalone proof</h3>
    <p>The AnTT model in a comparison isolates one claim. It can find a different example. For the overflowing midpoint, Rattle found two copies of 2,147,483,648. The model found 1 and 4,294,967,295. Both sums reach 2³².</p>
    <p>The <a href="rattle-examples.zip" download>example archive</a> includes both versions under <code>proof-demos/</code>. With Rust installed and the pinned checkout beside <code>examples/</code>, run these commands from their parent directory. The second model deliberately fails. Look for a <code>low</code> and <code>high</code> whose sum reaches or exceeds 2³².</p>
    ${command('(cd rattle/antt && cargo build --locked -p antt)\nexport PATH="$PWD/rattle/antt/target/debug:$PATH"\n(cd examples/proof-demos/first-failure/working && antt check --no-cache src)\n(cd examples/proof-demos/first-failure/broken && antt check --no-cache src)')}
    <h2 id="rust-runs">Repeat the two Rust runs</h2>
    <p>In the <a href="source-to-silicon.html#rust-comparison">optional Rust case study</a> the Rust results come from running the same program twice on 13 pairs of endpoints. Download <a href="rust/midpoint.rs" download>midpoint.rs</a> and run both commands from its directory with Rust installed. You can also find the file in <code>examples/rust/</code> in the archive.</p>
    ${command(rustCommands)}
    <p>Both builds use optimization. The first enables overflow checks and catches panics so later cases can still run. The second disables overflow checks. The program compares both repairs against a reference that widens to 64 bits before adding. Read the <a href="rust/midpoint-results.txt">recorded output</a> for the compiler version, target and every input.</p>
    <p>These runs answer what happened on those inputs. The <a href="first-contract.html#rattle-run">midpoint proof</a> asks whether the formula works for every ordered pair of 32-bit endpoints. Its answer depends on the precise rule you write.</p>
    <h2 id="rattle-runs">Repeat the Rattle comparisons</h2>
    <p>We built Rattle from revision <code>${revision.slice(0, 9)}</code> in an ARM64 Ubuntu VM. AnTT ran on ARM64. After Rosetta stopped during the bootstrap, we used QEMU to run the x86-64 compiler and examples. The last two optimized builds matched byte for byte. The <a href="rattle-results/suite.txt">recorded suite results</a> cover 64 tutorial crates, 14 upstream examples, 11 test targets and 46 program outputs.</p>
    <p>After <a href="#build">building the compiler</a>, open the extracted <code>examples/</code> directory. Run the command below to check each original lesson and try eight edits in temporary copies. The command records failures as well as successes. Compare your results with the files in <code>rattle-results/</code>.</p>
    ${command('python3 compare-rattle.py')}
    <p>The Rust dialect can stop at runtime. In the <a href="rattle-results/rust-bug.txt">overflow run</a>, Python reports <code>-4</code> because signal 4 ended the process. Rattle’s ${local('rattle/compiler/backend/runtime/src/lib.rt', 'panic routine')} deliberately emits <code>ud2</code>, which raises <code>SIGILL</code>. A total function must rule out that panic before the build can succeed.</p>
    <h2 id="sources">Sources &amp; credits</h2>
    <p>This independent guide draws on the ${local('rattle/docs/GUIDE.md', 'Rattle guide')}, ${local('rattle/docs/REFERENCE.md', 'language reference')} and ${local('antt/docs/primer.md', 'AnTT primer')}, plus the tests and library files listed in each lesson. The source-to-MIR translation is trusted. The backend theorem for programs without foreign code starts at MIR and relies on a model of Linux and x86-64.</p>
    <p>For a spoken introduction, see Beyond Ordinary’s ${ext('https://www.youtube.com/watch?v=J89w71FjXow&amp;t=156s', 'Rattle video at 2:36')} on the promises in a contract and ${ext('https://www.youtube.com/watch?v=J89w71FjXow&amp;t=455s', 'the sorting example at 7:35')} on what a promise can leave out.</p>
    <p>Rattle © 2026 Anthropic PBC. Adapted under the <a href="licenses/Rattle-Apache-2.0.txt">Apache License 2.0</a>. See the <a href="licenses/Rattle-NOTICE.txt">notice</a> and <a href="licenses/README.txt">adaptation notes</a>. The format takes inspiration from <a href="https://gobyexample.com/">Go by Example</a> by Mark McGranaghan and Eli Bendersky.</p>
    <p>Local fonts include <a href="assets/fonts/jersey-10-LICENSE.txt">Jersey 10</a>, <a href="assets/fonts/dm-sans-LICENSE.txt">DM Sans</a> and <a href="assets/fonts/jetbrains-mono-LICENSE.txt">JetBrains Mono</a>.</p>
  </article>`,
    'setup',
  )
}
