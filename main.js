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
const figures = [...document.querySelectorAll('[data-caption]')]
const image = dialog.querySelector('img')
const caption = document.querySelector('#caption')
const [closeButton, previous, next] = dialog.querySelectorAll('button')
let index = 0

function showFigure(position) {
  index = (position + figures.length) % figures.length
  const figure = figures[index]
  image.src = figure.href
  image.alt = figure.querySelector('img')?.alt || 'O VIII emission map'
  caption.textContent = figure.dataset.caption
}

document.querySelectorAll('.projects a[href^="assets/"]').forEach(link => {
  link.addEventListener('click', event => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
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
