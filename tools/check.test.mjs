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
