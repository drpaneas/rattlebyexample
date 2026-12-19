import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir, homedir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { escape, highlight, prose } from './highlight.mjs'
import { examples, lessons, projectFiles, revision, upstream } from './catalog.mjs'

const read = (file) => readFileSync(file, 'utf8')
const page = (slug) => read('site/' + slug + '.html')
const repo = process.env.RATTLE_REPO || join(homedir(), 'github', 'rattle')
const withRepo = { skip: !existsSync(join(repo, 'rattle/docs/GUIDE.md')) }

test('the chapters include every lesson once, in reading order', () => {
  const all = ['intro', 'data', 'proofs', 'systems'].flatMap((f) =>
    JSON.parse(read('content/' + f + '.json')),
  )
  const listed = [...page('index').matchAll(/<li data-index="[^"]*"><a href="([a-z0-9-]+)\.html">/g)]
  assert.deepEqual(
    listed.map((m) => m[1]),
    all.map((l) => l.slug),
  )
  assert.equal(new Set(listed.map((m) => m[1])).size, all.length)
  for (const [i, l] of lessons.entries()) {
    const html = page(l.slug)
    for (const [rel, other] of [
      ['prev', lessons[i - 1]],
      ['next', lessons[i + 1]],
    ]) {
      const url = other ? other.slug + '.html' : 'index.html#examples'
      assert(html.includes('rel="' + rel + '" href="' + url + '"'), l.slug + ' ' + rel)
    }
  }
})

test('links and fragments resolve, static assets need no network', () => {
  for (const name of readdirSync('site').filter((f) => f.endsWith('.html'))) {
    const html = read('site/' + name)
    assert(!/<(?:script|img|link(?! rel="canonical"))\b[^>]+(?:src|href)="https?:/i.test(html))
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

test('shared URLs and previews identify the published lesson even in an offline build', () => {
  const image = readFileSync('site/assets/social-preview.png')
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1280, 640])
  assert(image.length < 1_000_000)
  const site = 'https://rattlebyexample.com/'
  for (const slug of ['index', 'setup', ...lessons.map((l) => l.slug)]) {
    const html = page(slug)
    const url = slug === 'index' ? site : site + slug + '.html'
    assert(html.includes(`<link rel="canonical" href="${url}">`))
    assert(html.includes(`<meta property="og:url" content="${url}">`))
    assert(html.includes(`<meta property="og:image" content="${site}assets/social-preview.png">`))
    const [, title] = html.match(/<title>(.*?)<\/title>/)
    assert(html.includes(`<meta property="og:title" content="${title}">`))
    assert.equal(html.includes('class="walk-link"'), slug !== 'index' && slug !== 'setup')
  }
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
    assert(read(join(dir, 'README.txt')).includes(`${upstream}/tree/${revision}`))
    assert.equal(read(join(dir, 'note.txt')), 'hello\n')
    assert(read(join(dir, 'MODULE.bazel')).includes('path = "../rattle/rattle"'))
    for (const item of lessons.filter((l) => l.excerpt)) assert(!existsSync(join(dir, item.slug)))
    for (const l of examples) {
      const file = (path) => read(join(dir, l.slug, path))
      for (const [path, text] of Object.entries(projectFiles(l))) assert.equal(file(path), text + '\n')
      assert(file('BUILD.bazel').includes('name = "' + l.crate + '"'))
      assert(!/proved\s*=\s*False/.test(file('BUILD.bazel')))
      assert(file('proofs/Lib.antt').length > 0)
      for (const { code } of l.files) {
        for (const [, name] of code.matchAll(/Rattle\.(\w+)\.crate\./g)) assert.equal(name, l.crate)
      }
      if (!l.library) assert.equal(file('expected.txt'), l.outcome.text + '\n')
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

test('every exercise has a collapsed answer with matching text and inline code', () => {
  for (const l of lessons) {
    const html = page(l.slug)
    const answer = html.match(/<details>\s*<summary>Check your answer<\/summary>\s*<p>(.*?)<\/p>/s)
    assert(answer, l.slug)
    assert(!answer[1].includes('`'), l.slug + ' unmatched backtick')
    assert.equal(answer[1], prose(l.answer), l.slug)
  }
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
