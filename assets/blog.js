const root = document.documentElement
const select = selector => document.querySelector(selector)
const theme = select('#theme')
function setTheme(light) {
  root.dataset.theme = light ? 'light' : 'dark'
  theme.setAttribute('aria-label', light ? '切换深色模式' : '切换浅色模式')
  select('meta[name="theme-color"]').content = light ? '#faf9f6' : '#0e111a'
}
setTheme(root.dataset.theme === 'light')
theme.onclick = () => {
  setTheme(root.dataset.theme !== 'light')
  try { localStorage.setItem('theme', root.dataset.theme) } catch {}
}

const menu = select('#menu')
function toggleMenu(open) {
  select('#primary').classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true')
document.addEventListener('click', e => {
  if (!e.target.closest('#menu')) toggleMenu(false)
})

const dialog = select('#finder')
const input = dialog.querySelector('input')
const results = select('#results')
let index
function showResults() {
  if (!index) return
  const words = input.value.toLowerCase().trim().split(/\s+/)
  const matches = index.filter(note => words.every(word => note.text.includes(word)))
  results.replaceChildren()
  if (!matches.length) results.textContent = '没有找到相关文章'
  for (const note of matches) {
    const link = document.createElement('a')
    link.href = note.url
    link.textContent = note.title
    const topic = document.createElement('small')
    topic.textContent = note.topic
    link.append(topic)
    results.append(link)
  }
}
async function openSearch() {
  if (dialog.open) return
  dialog.showModal()
  input.value = ''
  input.focus()
  if (!index) {
    results.textContent = '正在加载…'
    try {
      const response = await fetch(dialog.dataset.index)
      if (!response.ok) throw new Error()
      const notes = await response.json()
      index = notes.map(note => ({
        ...note, text: [note.title, note.topic, ...note.tags].join(' ').toLowerCase()
      }))
    } catch {
      results.textContent = '无法加载文章索引，请关闭后重试。'
      return
    }
  }
  showResults()
}
select('#find').onclick = openSearch
input.oninput = showResults
input.onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault()
    results.querySelector('a')?.click()
  }
}
dialog.onclick = event => { if (event.target === dialog) dialog.close() }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') toggleMenu(false)
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    openSearch()
  }
})

if (select('.catalogue')) {
  const filters = [...document.querySelectorAll('.filters button')]
  const topicSelect = select('.topic-select')
  const views = [...document.querySelectorAll('.views button')]
  const articles = [...document.querySelectorAll('.entries article')]
  const more = select('#more')
  const batch = 12
  let {topic = '', limit = batch, grid = false} = history.state || {}
  function update() {
    let count = 0
    for (const article of articles) {
      const matched = !topic || article.dataset.topic === topic
      if (matched) count++
      article.hidden = !matched || count > limit
    }
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.topic === topic))
    topicSelect.value = topic
    views.forEach((button, i) => button.setAttribute('aria-pressed', i === Number(grid)))
    select('.entries').classList.toggle('grid', grid)
    more.hidden = count <= limit
    select('#count').textContent = '共 ' + count + ' 篇，已显示 ' + Math.min(count, limit) + ' 篇'
    history.replaceState({topic, limit, grid}, '')
  }
  more.onclick = () => { limit += batch; update() }
  function changeTopic(next) {
    topic = next
    limit = batch
    update()
  }
  topicSelect.onchange = () => changeTopic(topicSelect.value)
  for (const button of filters) button.onclick = () => changeTopic(button.dataset.topic)
  views.forEach((button, i) => {
    button.onclick = () => { grid = i === 1; update() }
  })
  update()
}

const tagBrowser = select('.tag-browser')
if (tagBrowser) {
  const filter = tagBrowser.querySelector('input')
  const tags = [...tagBrowser.querySelectorAll('a')]
  const expand = tagBrowser.querySelector('button')
  function filterTags() {
    const query = filter.value.trim().toLowerCase()
    let matches = 0
    for (const tag of tags) {
      const found = tag.textContent.toLowerCase().includes(query)
      if (found) matches++
      tag.hidden = !found || (!query && matches > 18)
    }
    expand.hidden = Boolean(query) || matches <= 18
    tagBrowser.querySelector('p').hidden = matches > 0
  }
  expand.onclick = () => {
    tags.forEach(tag => { tag.hidden = false })
    expand.hidden = true
  }
  filter.oninput = filterTags
  filterTags()
}

function revealGroup() {
  let fragment
  try { fragment = decodeURIComponent(location.hash.slice(1)) } catch { fragment = '' }
  const target = document.getElementById(fragment)
  if (target?.matches('details')) target.open = true
  const tabs = document.querySelectorAll('.tabs a[href^="#by-"]')
  const active = [...tabs].find(tab => tab.hash === location.hash) || tabs[0]
  for (const tab of tabs) {
    document.querySelector(tab.hash).hidden = tab !== active
    if (tab === active) tab.setAttribute('aria-current','page')
    else tab.removeAttribute('aria-current')
  }
  if (active && target?.id.startsWith('by-')) select('.tabs').scrollIntoView({block: 'nearest'})
}
addEventListener('hashchange', revealGroup)
revealGroup()

const toc = select('.toc-wrapper')
if (toc) {
  const desktop = matchMedia('(min-width: 981px)')
  toc.open = desktop.matches
  desktop.onchange = () => { toc.open = desktop.matches }
}
