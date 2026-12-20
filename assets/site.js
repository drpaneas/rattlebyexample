;(() => {
  const $ = (selector) => document.querySelector(selector)
  const all = (selector) => [...document.querySelectorAll(selector)]

  const theme = $('#theme')
  function syncTheme() {
    const dark = document.documentElement.dataset.theme === 'dark'
    theme.setAttribute('aria-pressed', String(dark))
    theme.title = dark ? 'Use light theme' : 'Use dark theme'
  }
  theme.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {}
    syncTheme()
  }
  window.addEventListener('pageshow', () => {
    try {
      document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light'
    } catch {}
    syncTheme()
  })
  const menu = $('.toggle')
  function setMenu(visible) {
    menu.setAttribute('aria-expanded', String(visible))
    $('#navigation').classList.toggle('open', visible)
  }
  menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') === 'false')
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) setMenu(false)
  })

  if (location.protocol === 'file:' && document.body.dataset.checkout) {
    for (const a of all('a[data-source]')) a.href = document.body.dataset.checkout + a.dataset.source
  }

  const search = $('#search')
  if (search) {
    const chapters = all('.chapter'),
      items = all('.chapter li')
    const normalize = (s) => s.toLowerCase().replaceAll(/\s+/g, ' ').trim()
    const titles = items.map((li) => normalize(li.querySelector('.num + span').textContent))
    const index = items.map((li, i) =>
      normalize(li.querySelector('.num').textContent + ' ' + titles[i] + ' ' + li.dataset.index),
    )
    const clear = $('.search button')
    function filter() {
      const phrase = normalize(search.value)
      const words = phrase.split(' ')
      let count = 0
      items.forEach((item, i) => {
        item.hidden = !words.every((word) => index[i].includes(word))
        if (!item.hidden) count++
      })
      for (const chapter of chapters) chapter.hidden = !chapter.querySelector('li:not([hidden])')
      $('.badge').textContent = count
      $('#all span').textContent = phrase ? 'Search results' : 'All examples'
      $('#empty').hidden = count > 0
      $('.search kbd').hidden = !!search.value
      clear.hidden = !search.value
    }
    function reset() {
      search.value = ''
      search.focus()
      filter()
    }
    clear.onclick = reset
    $('#empty button').onclick = reset
    search.oninput = filter
    search.onkeydown = (event) => {
      if (event.key === 'Escape') {
        if (search.value) reset()
        else search.blur()
      } else if (event.key === 'Enter') {
        const exact = titles.indexOf(normalize(search.value))
        const match = items[exact] || items.find((item) => !item.hidden)
        match?.querySelector('a').click()
      }
    }
    function focusFromHash() {
      if (location.hash === '#search') search.focus({ preventScroll: true })
    }
    addEventListener('hashchange', focusFromHash)
    addEventListener('pageshow', () => {
      filter()
      focusFromHash()
    })
  }

  for (const walk of all('.walk')) {
    const pictures = walk.querySelectorAll('.walk-pictures > svg')
    const notes = walk.querySelectorAll('.walk-notes > div')
    const controls = walk.querySelector('.walk-controls')
    const back = controls.querySelector('.walk-back')
    const next = controls.querySelector('.walk-next')
    const link = controls.querySelector('.walk-link')
    const status = controls.querySelector('output')
    const last = notes.length - 1
    let active = 0
    let timer
    function show(i) {
      if (status) status.textContent = ''
      pictures[active].toggleAttribute('hidden', true)
      notes[active].setAttribute('aria-hidden', 'true')
      active = i
      pictures[active].removeAttribute('hidden')
      notes[active].removeAttribute('aria-hidden')
      controls.querySelector('b').textContent = i + 1
      next.querySelector('span').textContent = i === last ? 'Start over' : 'Next step'
      if (!i && document.activeElement === back) next.focus({ preventScroll: true })
      back.disabled = !i
    }
    function readStep() {
      const step = /^#step-([1-9]\d*)$/.exec(location.hash)
      if (!step || Number(step[1]) > notes.length) {
        if (active && !location.hash) show(0)
        return
      }
      show(Number(step[1]) - 1)
      walk.scrollIntoView({ block: 'nearest' })
    }
    function navigate(i) {
      show(i)
      // Keep Back available for the previous page, even after a long walkthrough.
      if (location.protocol !== 'file:') {
        try {
          history.replaceState(history.state, '', '#step-' + (i + 1))
        } catch {
          // A sandboxed preview or rapid key repeat can restrict history updates.
        }
      }
    }
    async function copyStep() {
      const step = active + 1
      const url = $('link[rel="canonical"]').href + '#step-' + step
      if (!(await copyText(url))) {
        window.prompt('Copy the link to step ' + step, url)
        return
      }
      status.textContent = 'Step ' + step + ' link copied'
      clearTimeout(timer)
      timer = setTimeout(() => {
        status.textContent = ''
      }, 2000)
    }
    // Older cached lessons can still use the original walkthrough controls.
    if (link && status) {
      link.onclick = copyStep
      link.hidden = false
    }
    back.onclick = () => navigate(active - 1)
    next.onclick = () => navigate(active === last ? 0 : active + 1)
    controls.onkeydown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const i = active + (event.key === 'ArrowRight' ? 1 : -1)
      if (i >= 0 && i <= last) navigate(i)
    }
    controls.hidden = false
    readStep()
    addEventListener('hashchange', readStep)
  }

  const splits = $('.splits')
  if (splits) {
    function showSplits() {
      const allowed = []
      for (let first = 0; first <= 7; first++) {
        const second = 7 - first
        if ($('#ordered').checked && first > second) continue
        if ($('#balanced').checked && second > first + 1) continue
        allowed.push(`(${first},\u00a0${second})`)
      }
      splits.querySelector('output').textContent = allowed.join('  ')
    }
    splits.onchange = showSplits
    addEventListener('pageshow', showSplits)
    showSplits()
    splits.hidden = false
  }

  function showLinkedEdit() {
    const edit = document.getElementById(location.hash.slice(1))
    if (edit?.matches('details.exercise-run, details.recorded')) edit.open = true
    // Older exercise links opened a diagnostic before it moved into the tabs.
    if (edit?.matches('.experiment')) edit.querySelector('#version-2').click()
  }

  for (const comparison of all('.comparison')) {
    const tabs = comparison.querySelector('.versions')
    const buttons = [...tabs.querySelectorAll('button')]
    function select(active) {
      for (const [i, button] of buttons.entries()) {
        const selected = i === active
        button.tabIndex = selected ? 0 : -1
        button.setAttribute('aria-selected', String(selected))
        const panel = document.getElementById(button.getAttribute('aria-controls'))
        panel.hidden = !selected
      }
    }
    buttons.forEach((button, i) => {
      const panel = document.getElementById(button.getAttribute('aria-controls'))
      panel.setAttribute('role', 'tabpanel')
      panel.setAttribute('aria-labelledby', button.id)
      panel.tabIndex = 0
      panel.querySelector('h2').hidden = true
      button.onclick = () => select(i)
      button.onkeydown = (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
        const last = buttons.length - 1
        const next = {
          ArrowLeft: i ? i - 1 : last,
          ArrowRight: i === last ? 0 : i + 1,
          Home: 0,
          End: last,
        }[event.key]
        if (next === undefined) return
        event.preventDefault()
        select(next)
        buttons[next].focus()
      }
    })
    select(0)
    tabs.hidden = false
  }
  showLinkedEdit()
  addEventListener('hashchange', showLinkedEdit)

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.defaultPrevented)
      return
    if (event.key === 'Escape') setMenu(false)
    if (
      event.target.closest('input, textarea, select, [contenteditable], pre') ||
      window.getSelection()?.toString()
    )
      return
    if (event.key === '/') {
      event.preventDefault()
      if (search) {
        search.focus({ preventScroll: true })
        $('#examples').scrollIntoView()
      } else location.href = 'index.html#search'
    }
    if (event.key === 'ArrowRight') $('.pager .next')?.click()
    if (event.key === 'ArrowLeft') $('.pager .prev')?.click()
  })

  for (const listing of all('.listing')) {
    let chosen
    const buttons = [...listing.querySelectorAll('.notes button')]
    function highlight(button) {
      listing.querySelector('.lit')?.classList.remove('lit')
      if (button) listing.querySelector('[data-num="' + button.dataset.line + '"]').classList.add('lit')
    }
    for (const b of buttons) {
      const note = b.parentElement
      note.onmouseenter = () => highlight(b)
      note.onmouseleave = () => highlight(chosen)
      b.onfocus = () => highlight(b)
      b.onblur = () => highlight(chosen)
      b.onclick = () => {
        chosen = chosen === b ? undefined : b
        buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === chosen)))
        highlight(chosen)
        const line = listing.querySelector('.lit')
        if (line) line.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
  }

  function legacyCopy(value) {
    const oldFocus = document.activeElement
    const area = document.createElement('textarea')
    area.value = value
    area.style = 'position:fixed;left:0;top:0;opacity:0'
    document.body.append(area)
    area.select()
    try {
      return document.execCommand('copy')
    } finally {
      area.remove()
      oldFocus.focus({ preventScroll: true })
    }
  }
  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      try {
        return legacyCopy(value)
      } catch {
        return false
      }
    }
  }
  for (const button of all('.copy')) {
    let timer
    button.onclick = async () => {
      const code = button.closest('.snippet').querySelector('pre code')
      const copied = await copyText(code.textContent)
      if (!copied) window.getSelection().selectAllChildren(code)
      button.classList.toggle('done', copied)
      button.querySelector('span').textContent = copied ? 'Copied' : 'Selected'
      button.setAttribute('aria-label', copied ? 'Copied' : 'Code selected. Use your keyboard to copy.')
      clearTimeout(timer)
      timer = setTimeout(() => {
        button.classList.remove('done')
        button.querySelector('span').textContent = 'Copy'
        button.setAttribute('aria-label', 'Copy code')
      }, 2000)
    }
  }
})()
