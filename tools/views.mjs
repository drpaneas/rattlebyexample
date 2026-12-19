import { chapters, examples, lessons, revision, upstream } from './catalog.mjs'
import { icon, emblem } from './icons.mjs'
import { highlight, escape, prose } from './highlight.mjs'
import { illustrated, walkthrough } from './walkthroughs.mjs'

const project = 'https://github.com/drpaneas/rattlebyexample'
const source = (path) => `${upstream}/blob/${revision}/${path}`
const ext = (url, text) =>
  `<a class="external-link" target="_blank" rel="noopener" href="${url}">${text} ${icon('external', 15)}</a>`
const local = (path, label = path) =>
  `<a target="_blank" rel="noopener" data-source="${escape(path)}" href="${source(path)}">${escape(label)} ${icon('external', 14)}</a>`
const copyButton = `<button type="button" class="copy" aria-label="Copy code">${icon('copy', 16)}${icon('check', 16)}<span>Copy</span></button>`
function frame(title, desc, body, page, slug = page) {
  const home = page === 'home',
    setup = page === 'setup'
  const site = 'https://rattlebyexample.com/'
  const url = home ? site : site + slug + '.html'
  const heading = home ? 'Rattle by Example' : escape(title) + ' · Rattle by Example'
  const description = escape(desc.replaceAll('`', ''))
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${heading}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${heading}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${site}assets/social-preview.png">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta property="og:image:alt" content="Rattle by Example. A purple pixel-art rattlesnake sits beside a computer in the desert.">
  <meta name="twitter:card" content="summary_large_image">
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
    illustrated(l.slug) ? 'illustrated walkthrough' : '',
  ]
    .join(' ')
    .replace(/\s+/g, ' ')
  return `<li data-index="${escape(searchable)}"><a href="${l.slug}.html"><span class="num">${l.number}</span><span>${escape(l.title)}</span>${icon('next', 16)}</a></li>`
}
export function home() {
  const desc =
    `Learn Anthropic’s Rattle, a Rust-like language for verified systems programming, through ${lessons.length} illustrated examples.`
  return frame(
    '',
    desc,
    `
  <section class="hero">
    <div class="scenery" aria-hidden="true"></div>
    <div class="wrap"><div class="intro">
      <h1>Rattle by Example</h1>
      <p>${desc}</p>
      <a class="primary" href="hello-world.html">Start with Hello World ${icon('arrow', 19)}</a>
    </div></div>
  </section>
  <section class="wrap catalog" id="examples" aria-labelledby="all">
    <div class="controls">
      <h2 id="all"><span>All examples</span> <span class="badge" aria-live="polite">${lessons.length}</span></h2>
      <div class="search">${icon('search', 19)}<input type="search" id="search" placeholder="Search examples…" autocomplete="off" spellcheck="false" aria-label="Search examples" aria-keyshortcuts="/"><kbd>/</kbd><button type="button" hidden aria-label="Clear search">${icon('clear', 18)}</button></div>
    </div>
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

function listing({ path, code, notes }, excerpt) {
  const lines = code.split('\n')
  const rows = lines
    .map((line, i) => `<span class="line" data-num="${i + 1}">${highlight(line)}</span>`)
    .join('\n')
  return `<section class="listing">
    <div class="file snippet">
      <div class="file-head"><h2>${icon('file', 17)} ${escape(path)}${excerpt ? ' <small>Excerpt</small>' : ''}</h2>${copyButton}</div>
      <pre tabindex="0" aria-label="${escape(path)}"><code>${rows}</code></pre>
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

export function lesson(l, i) {
  const action = l.excerpt
    ? 'Check the upstream example'
    : l.test
      ? 'Run the tests'
      : l.library
        ? 'Check the proof'
        : 'Run the example'
  const context = l.excerpt
    ? 'This excerpt relies on other files in the original crate. From the <code>rattle/</code> directory inside the Rattle checkout, use the full target.'
    : 'From the <code>examples/</code> directory on x86-64 Linux, ' +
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
    <p class="lead">${prose(l.intro)}</p>
    ${walkthrough(l.slug)}
    ${l.files.map((f) => listing(f, l.excerpt)).join('')}
    <div class="after">
      <section class="result"><h2>${icon('terminal', 18)} ${escape(l.outcome.label)}</h2><pre><code>${escape(l.outcome.text)}</code></pre></section>
      <section class="exercise">
        <h2>Try it</h2>
        <p>${prose(l.try)}</p>
        <details><summary>Check your answer</summary><p>${prose(l.answer)}</p></details>
      </section>
    </div>
    <section class="run"><h2>${action}</h2>
      <p>${context} <a href="setup.html">Setup guide</a></p>
      ${command(l.command)}
      ${l.excerpt ? '' : `<a class="download" href="rattle-examples.zip" download>${icon('download', 16)} Download all example crates</a>`}
    </section>
    <details class="refs"><summary>Related source files</summary>
      <ul>${l.refs.map((p) => `<li>${local(p)}</li>`).join('')}</ul>
    </details>
    <nav class="pager" aria-label="Example navigation">${pager(lessons[i - 1], 'prev')}${pager(lessons[i + 1], 'next')}</nav>
  </article>`,
    'lesson',
    l.slug,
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
    <p class="lead">You can read every example offline. To compile Rattle or check a proof, you’ll need an x86-64 Linux machine with AVX2.</p>
    <h2>Reading the examples</h2>
    <p>Start with <a href="hello-world.html">Hello World</a> or press <kbd>/</kbd> to search. Select a line number in the notes to highlight its code. Use the left and right arrow keys to move between examples.</p>
    <p>Each lesson opens with an illustrated walkthrough. Try <a href="binary-search.html">Binary search</a>. Predict which crate comes next, then select <strong>Next step</strong> to find out. While a walkthrough button has focus, the arrow keys move between steps.</p>
    <p>Use the link button beside <strong>Next step</strong> to copy the public URL of that step. Even when reading offline, the link points to the website and leaves out your local file path.</p>
    <p>The lessons use plain Rattle unless they explicitly select a dialect. Arithmetic, casts and indexing can generate proof obligations. The <code>#![dialect(Rust)]</code> mode has different rules. For example, an out-of-bounds index in that dialect can panic at runtime.</p>
    <p>Expected output describes what a program should print for the supplied input. Walkthroughs trace values by hand. See the ${ext(project + '/actions/workflows/examples.yml', 'Linux checks')} for build results, proofs, tests and output comparisons.</p>
    <h2>1. Prepare the compiler</h2>
    <p>These examples use ${ext(upstream + '/tree/' + revision, 'Anthropic’s Rattle')} at revision <code>${revision.slice(0, 9)}</code>. The compiler is a research preview. Use an isolated environment with trusted code and caches. The current toolchain cannot run natively on macOS.</p>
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
    <p>Change <code>next(254)</code> to <code>next(255)</code> in <code>requires-and-ensures/src/lib.rt</code>. The new argument violates the precondition. To inspect open goals as you edit, use the development target.</p>
    ${command('bazel run //requires-and-ensures:requires_and_ensures.dev')}
    <p>Restore the original call and repeat the normal build. The development command alone gives no verdict. A successful proved build checks the stated claims under the <a href="${source('rattle/docs/THREAT_MODEL.md')}" data-source="rattle/docs/THREAT_MODEL.md">Rattle threat model</a>. Unproved builds carry no guarantees.</p>
    <h2>4. See when a test fails</h2>
    <p>Open <a href="testing.html">Tests and contracts</a>. Run both tests once, then make one change at a time in <code>testing/src/lib.rt</code>. Repeat this command after each edit.</p>
    ${command('bazel test --test_output=errors //testing:testing_test')}
    <p>First change the expected answer in <code>assert_eq!</code> from 4 to 5. The call <code>half(8)</code> still meets its precondition. Look for the test name <code>halves_eight</code> and the word <code>panicked</code> in the test log. In this crate a failed assertion prints neither value.</p>
    <p>Restore 4 and change the input from 8 to 7. Now the build stops before either test runs. The caller cannot prove that 7 is even. Restore 8 and rerun the tests to check your fix.</p>
    <h2 id="sources">Sources &amp; credits</h2>
    <p>This independent guide draws on the ${local('rattle/docs/GUIDE.md', 'Rattle guide')}, ${local('rattle/docs/REFERENCE.md', 'language reference')} and ${local('antt/docs/primer.md', 'AnTT primer')}, plus the tests and library files listed in each lesson. The source-to-MIR translation is trusted. The backend theorem for programs without foreign code starts at MIR and relies on a model of Linux and x86-64.</p>
    <p>Rattle © 2026 Anthropic PBC. Adapted under the <a href="licenses/Rattle-Apache-2.0.txt">Apache License 2.0</a>. See the <a href="licenses/Rattle-NOTICE.txt">notice</a> and <a href="licenses/README.txt">adaptation notes</a>. The format takes inspiration from <a href="https://gobyexample.com/">Go by Example</a> by Mark McGranaghan and Eli Bendersky.</p>
    <p>Local fonts include <a href="assets/fonts/jersey-10-LICENSE.txt">Jersey 10</a>, <a href="assets/fonts/dm-sans-LICENSE.txt">DM Sans</a> and <a href="assets/fonts/jetbrains-mono-LICENSE.txt">JetBrains Mono</a>.</p>
  </article>`,
    'setup',
  )
}
