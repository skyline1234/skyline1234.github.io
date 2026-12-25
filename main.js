const root = document.documentElement
document.getElementById('year').textContent = new Date().getFullYear()

const mug = document.querySelector('.mug')
const markScroll = () => {
  root.classList.toggle('scrolled', scrollY > innerHeight * .8)
  // The coffee is finished at the end of the page.
  mug.style.setProperty('--drunk', Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(3))
}
addEventListener('scroll', markScroll, { passive: true })
markScroll()

// The links also open the originals directly when the dialog API is unavailable.
const dialog = document.querySelector('dialog')
const researchFigures = [...document.querySelectorAll('[data-caption]')]
const photos = [...document.querySelectorAll('#wank-gallery [data-season]')]
const image = dialog.querySelector('img')
const caption = document.querySelector('#caption')
const [closeButton, previous, next] = dialog.querySelectorAll('button')
let figures = researchFigures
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

document.querySelectorAll('.sheets a[href^="assets/"]').forEach(link => {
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

// CloudSea outlook, from the same file as the CloudSea page. Dates and hours follow Berlin time.
function showOutlook() {
  const now = new Date()
  const today = now.toLocaleDateString('en-CA', { timeZone: 'Europe/Berlin' })
  const hour = Number(now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit' }).slice(0, 2))
  root.classList.toggle('late', hour < 7 || hour >= 18)
  if (typeof forecast === 'undefined') return
  const levels = forecast.days ?? { [forecast.day]: forecast.level }
  const following = new Date(today + 'T00:00Z')
  following.setUTCDate(following.getUTCDate() + 1)
  const tomorrow = following.toISOString().slice(0, 10)
  const date = (day, month) => new Date(day).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month })
  const words = day => levels[day] === 2 ? 'strongly recommended' : 'not recommended'
  if (today in levels) document.querySelector('.today').textContent = date(today, 'short') + ': ' + words(today)
  const outlook = document.querySelector('.outlook')
  outlook.replaceChildren(...[['Today', today], ['Tomorrow', tomorrow]].map(([name, day]) => {
    const row = document.createElement('div')
    const label = document.createElement('dt')
    const result = document.createElement('dd')
    label.textContent = name + ', ' + date(day, 'short')
    if (day in levels) {
      result.textContent = words(day)
      result.classList.toggle('strong', levels[day] === 2)
    } else {
      result.textContent = name === 'Tomorrow' && hour < 18 ? 'available after 18:00' : 'no forecast'
      result.className = 'none'
    }
    row.append(label, result)
    return row
  }))
  outlook.hidden = false
}
showOutlook()
document.addEventListener('visibilitychange', showOutlook)

// Visible light and X-rays: drag anywhere on a disc, or use the arrow keys.
document.querySelectorAll('.compare').forEach(compare => {
  const disc = compare.querySelector('.disc')
  const divider = compare.querySelector('input')
  const move = value => {
    divider.value = value
    compare.style.setProperty('--cut', value + '%')
  }
  const follow = event => {
    const box = disc.getBoundingClientRect()
    move(Math.min(100, Math.max(0, (event.clientX - box.left) / box.width * 100)))
  }
  divider.addEventListener('input', () => move(divider.value))
  disc.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    disc.setPointerCapture(event.pointerId)
    follow(event)
  })
  disc.addEventListener('pointermove', event => {
    if (disc.hasPointerCapture(event.pointerId)) follow(event)
  })
})

const xray = document.querySelector('#xray-sky .xray')
const bands = [...document.querySelectorAll('.bands button')]
bands.forEach(button => button.addEventListener('click', async () => {
  bands.forEach(other => other.setAttribute('aria-pressed', other === button))
  const map = new Image()
  map.src = button.dataset.map
  try { await map.decode() } catch { return }
  // A slower download must not replace a later choice.
  if (button.getAttribute('aria-pressed') === 'true') xray.src = map.src
}))

// The sheet under the cursor turns see-through, also when scrolling brings a new one there.
const pointer = { x: -1, y: -1 }
let clearSheet
function findSheet() {
  const sheet = pointer.x < 0 ? null : document.elementFromPoint(pointer.x, pointer.y)?.closest('.tile')
  if (sheet === clearSheet) return
  clearSheet?.classList.remove('clear-sheet')
  sheet?.classList.add('clear-sheet')
  clearSheet = sheet
}
addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return
  pointer.x = event.clientX
  pointer.y = event.clientY
  findSheet()
}, { passive: true })
addEventListener('scroll', findSheet, { passive: true })
root.addEventListener('pointerleave', () => {
  pointer.x = -1
  findSheet()
})
