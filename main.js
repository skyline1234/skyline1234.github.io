const root = document.documentElement
const theme = document.querySelector('.theme')
const menu = document.querySelector('.menu')
const nav = document.querySelector('#navigation')
const links = [...nav.querySelectorAll('a')]
const sections = links.map(link => document.querySelector(link.hash))

document.getElementById('year').textContent = new Date().getFullYear()
theme.setAttribute('aria-pressed', root.dataset.theme === 'dark')
theme.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark'
  root.dataset.theme = dark ? 'dark' : 'light'
  theme.setAttribute('aria-pressed', dark)
  try {
    localStorage.setItem('theme', root.dataset.theme)
  } catch {}
})

function showMenu(open) {
  menu.setAttribute('aria-expanded', open)
  nav.classList.toggle('open', open)
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false)
    menu.focus()
  }
})

function updateSection() {
  const current = sections.findLastIndex(section => section.getBoundingClientRect().top <= 130)
  if (links[current]?.hasAttribute('aria-current')) return
  nav.querySelector('[aria-current]')?.removeAttribute('aria-current')
  links[current]?.setAttribute('aria-current', 'location')
}
window.addEventListener('scroll', updateSection, { passive: true })
window.addEventListener('resize', updateSection)
updateSection()

// The links also open the originals directly when the dialog API is unavailable.
const dialog = document.querySelector('dialog')
const researchFigures = [...document.querySelectorAll('[data-caption]')]
const photos = [...document.querySelectorAll('#wank-gallery [data-season]')]
let figures = researchFigures
const image = dialog.querySelector('img')
const caption = document.querySelector('#caption')
const [closeButton, previous, next] = dialog.querySelectorAll('button')
let index = 0

function showFigure(position) {
  index = (position + figures.length) % figures.length
  const figure = figures[index]
  image.src = figure.href
  image.alt = figure.querySelector('img')?.alt || 'O VIII emission map'
  if (figure.dataset.season) {
    const details = figure.closest('figure')
    const source = details.querySelector('figcaption a').cloneNode()
    source.removeAttribute('aria-label')
    source.textContent = 'Foto-Webcam.eu ↗'
    caption.replaceChildren(figure.dataset.season + ' · ' + details.querySelector('time').textContent + ' · ' + (index + 1) + ' / ' + figures.length + ' · ', source)
  } else {
    caption.textContent = figure.dataset.caption
  }
}

document.querySelectorAll('.projects a[href^="assets/"]').forEach(link => {
  link.addEventListener('click', event => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    figures = link.dataset.season ? photos : researchFigures
    showFigure(figures.findIndex(figure => figure.href === link.href))
    dialog.showModal()
  })
})
previous.addEventListener('click', () => showFigure(index - 1))
next.addEventListener('click', () => showFigure(index + 1))
closeButton.addEventListener('click', () => dialog.close())
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close()
})
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showFigure(index - 1)
  if (event.key === 'ArrowRight') showFigure(index + 1)
})

// CloudSea outlook, from the same file as the CloudSea page. Dates follow Berlin time.
function showOutlook() {
  if (typeof forecast === 'undefined') return
  const levels = forecast.days ?? { [forecast.day]: forecast.level }
  const now = new Date()
  const today = now.toLocaleDateString('en-CA', { timeZone: 'Europe/Berlin' })
  const hour = Number(now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit' }).slice(0, 2))
  const next = new Date(today + 'T00:00Z')
  next.setUTCDate(next.getUTCDate() + 1)
  const tomorrow = next.toISOString().slice(0, 10)
  const outlook = document.querySelector('.outlook')
  outlook.replaceChildren(...[['Today', today], ['Tomorrow', tomorrow]].map(([name, day]) => {
    const row = document.createElement('div')
    const label = document.createElement('dt')
    const result = document.createElement('dd')
    label.textContent = name + ', ' + new Date(day).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' })
    if (day in levels) {
      const strong = levels[day] === 2
      result.textContent = strong ? 'Strongly recommended' : 'Not recommended'
      result.classList.toggle('strong', strong)
    } else {
      result.textContent = name === 'Tomorrow' && hour < 18 ? 'Available after 18:00' : 'No forecast'
      result.className = 'none'
    }
    row.append(label, result)
    return row
  }))
  outlook.hidden = false
}
showOutlook()
document.addEventListener('visibilitychange', showOutlook)

// Visible light and X-rays: drag anywhere on the picture, or use the arrow keys.
const compare = document.querySelector('.compare')
const stage = compare.querySelector('.stage')
const disc = compare.querySelector('.disc')
const divider = compare.querySelector('input')
const xray = compare.querySelector('.xray')
let dividerTouched = false

function moveDivider(value) {
  divider.value = value
  compare.style.setProperty('--cut', value + '%')
}
function followPointer(event) {
  const box = disc.getBoundingClientRect()
  moveDivider(Math.min(100, Math.max(0, (event.clientX - box.left) / box.width * 100)))
}
divider.addEventListener('input', () => {
  dividerTouched = true
  moveDivider(divider.value)
})
stage.addEventListener('pointerdown', event => {
  if (event.button !== 0) return
  dividerTouched = true
  stage.setPointerCapture(event.pointerId)
  followPointer(event)
})
stage.addEventListener('pointermove', event => {
  if (stage.hasPointerCapture(event.pointerId)) followPointer(event)
})

const bands = [...compare.querySelectorAll('.bands button')]
bands.forEach(button => button.addEventListener('click', async () => {
  bands.forEach(other => other.setAttribute('aria-pressed', other === button))
  const next = new Image()
  next.src = button.dataset.map
  try { await next.decode() } catch { return }
  // A slower download must not replace a later choice.
  if (button.getAttribute('aria-pressed') === 'true') xray.src = next.src
}))

// Sweep once when the picture first appears, to show that the divider moves.
function sweepDivider() {
  const start = performance.now()
  function step(now) {
    if (dividerTouched) return
    const done = Math.min(1, Math.max(0, (now - start) / 1600))
    moveDivider(92 - 42 * (1 - (1 - done) ** 3))
    if (done < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer.disconnect()
    sweepDivider()
  }, { threshold: .5 }).observe(stage)
}

// Scroll effects: a reading line, a slowly turning sky, sections that rise into view.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const sky = document.querySelector('.sky')
const about = document.querySelector('#about')
const cloudPhoto = document.querySelector('.feature .preview')
const progress = document.querySelector('.progress')
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
let waiting = false

function followScroll() {
  waiting = false
  const range = root.scrollHeight - innerHeight
  progress.style.setProperty('--read', range > 0 ? clamp(scrollY / range, 0, 1) : 0)
  if (calm.matches) return
  sky.style.setProperty('--leave', clamp(scrollY / about.offsetHeight, 0, 1))
  const box = cloudPhoto.getBoundingClientRect()
  const middle = box.top + box.height / 2 - innerHeight / 2
  cloudPhoto.style.setProperty('--drift', clamp(middle / innerHeight, -1, 1))
}
function requestFollow() {
  if (waiting) return
  waiting = true
  requestAnimationFrame(followScroll)
}
window.addEventListener('scroll', requestFollow, { passive: true })
window.addEventListener('resize', requestFollow)
followScroll()

function countUp(element) {
  const text = element.textContent
  const target = Number(text.replace(/\D/g, ''))
  const suffix = text.endsWith('+') ? '+' : ''
  // Hold the final width so that the neighbouring figures stay still.
  element.style.minWidth = element.offsetWidth + 'px'
  const start = performance.now()
  function step(now) {
    const done = clamp((now - start) / 1400, 0, 1)
    if (done === 1) {
      element.textContent = text
      return
    }
    element.textContent = Math.round(target * (1 - (1 - done) ** 3)).toLocaleString('en') + suffix
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

const setMotion = () => root.classList.toggle('motion', !calm.matches)
setMotion()
calm.addEventListener('change', setMotion)

function reveal(target) {
  target.classList.add('shown')
  target.classList.remove('hidden')
  if (target.matches('.figures')) target.querySelectorAll('strong').forEach(countUp)
  target.addEventListener('transitionend', function finish(event) {
    if (event.target !== target || event.propertyName !== 'transform') return
    target.classList.remove('shown')
    target.removeEventListener('transitionend', finish)
  })
}

if (!calm.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      reveal(entry.target)
    }
  }, { rootMargin: '0px 0px -8% 0px' })
  const cards = 'article:not(.feature), .timeline-item, .skill-group'
  document.querySelectorAll('.content h2, .feature > *, .figures, .publication, ' + cards).forEach(item => {
    if (item.getBoundingClientRect().top < innerHeight) return
    const siblings = [...item.parentElement.children].filter(child => child.matches(cards))
    item.style.setProperty('--order', Math.max(0, siblings.indexOf(item)) % 4)
    item.classList.add('hidden')
    observer.observe(item)
  })
}
