const root = document.documentElement
document.getElementById('year').textContent = new Date().getFullYear()

const markScroll = () => root.classList.toggle('scrolled', scrollY > innerHeight * .8)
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

// The floating caffeine figure opens large.
{
  const caffeine = document.querySelector('#caffeine')
  document.querySelector('.mug').addEventListener('click', event => {
    if (!caffeine.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    caffeine.showModal()
  })
  caffeine.addEventListener('click', () => caffeine.close())
}

// The world map: Europe and the two halves of the globe, with the places from travels/places.js. The map loads on the first visit.
{
  const travels = document.querySelector('#travels')
  const link = document.querySelector('a[href="#travels"]')
  const svg = (name, attributes, ...children) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name)
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
    element.append(...children)
    return element
  }
  const list = travels.querySelector('.places')
  const visited = [...new Set(places.map(place => place.country).filter(Boolean))]
  travels.querySelector('.tally').textContent = visited.length + (visited.length === 1 ? ' country' : ' countries')
  const label = place => place.name ?? place.country
  list.replaceChildren(...places.map((place, i) => {
    const item = document.createElement('li')
    const number = document.createElement('b')
    number.textContent = i + 1
    item.append(number, label(place))
    return item
  }))
  const follow = (element, number) => {
    const highlight = on => [list.children[number], ...travels.querySelectorAll(`[data-place="${number}"]`)].forEach(e => e.classList.toggle('chosen', on))
    element.addEventListener('pointerenter', () => highlight(true))
    element.addEventListener('pointerleave', () => highlight(false))
    return element
  }
  ;[...list.children].forEach(follow)

  // Equal-area projection, the same as for the maps in travels/world.js.
  const project = (place, map) => {
    const rad = Math.PI / 180, turn = (place.lon - map.lon) * rad, north = place.lat * rad, centre = map.lat * rad
    const facing = Math.sin(centre) * Math.sin(north) + Math.cos(centre) * Math.cos(north) * Math.cos(turn)
    if (facing < Math.cos(map.angle * rad)) return null
    const k = 125 / Math.sin(map.angle * rad / 2) * Math.sqrt(2 / (1 + facing))
    return [270 + k * Math.cos(north) * Math.sin(turn), 270 - k * (Math.cos(centre) * Math.sin(north) - Math.sin(centre) * Math.cos(north) * Math.cos(turn))]
  }

  function draw() {
    const marked = new Set()
    const maps = [['europe', 'Map of Europe'], ['east', 'Map of the eastern half of the world'], ['west', 'Map of the western half of the world']].map(([side, title]) => {
      const map = world[side], letter = side === 'europe' ? 14 : 27, taken = [], marks = []
      const clash = a => taken.filter(b => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]).length
      places.forEach((place, i) => {
        const at = place.name ? project(place, map) : map.middle[place.country]
        // Each number appears once: on the map of Europe, or else on the globe.
        if (!at || marked.has(i) || Math.hypot(at[0] - 270, at[1] - 270) > 244) return
        marked.add(i)
        const number = svg('text', { 'font-size': letter })
        number.textContent = i + 1
        const name = svg('title', {})
        name.textContent = label(place)
        const [x, y] = at, w = letter * .6 * String(i + 1).length, h = letter * .95
        const spots = place.name
          ? [[7, -h / 2], [-7 - w, -h / 2], [-w / 2, -8 - h], [-w / 2, 7], [6, -h - 3], [6, 3], [-6 - w, -h - 3], [-6 - w, 3], [14, -h / 2], [-14 - w, -h / 2]]
          : [[-w / 2, -h / 2], [-w / 2, h * .4], [-w / 2, -h * 1.4], [w * .5, -h / 2], [-w * 1.5, -h / 2]]
        const boxes = spots.map(([dx, dy]) => [x + dx, y + dy, x + dx + w, y + dy + h])
        const box = boxes.reduce((best, a) => clash(a) < clash(best) ? a : best)
        taken.push(box, ...place.name ? [[x - 6, y - 6, x + 6, y + 6]] : [])
        number.setAttribute('x', box[0] + w / 2)
        number.setAttribute('y', box[1] + h * .87)
        const dot = place.name ? [svg('circle', { cx: x, cy: y, r: 4.2 })] : []
        marks.push(follow(svg('g', { class: 'mark', 'data-place': i }, name, svg('circle', { class: 'reach', cx: x, cy: y, r: letter * .8 }), ...dot, number), i))
      })
      const ticks = Array.from({ length: 72 }, (_, i) => {
        const a = i * Math.PI / 36, r = i % 3 ? 259 : 262
        return `M${270 + 256 * Math.cos(a)} ${270 + 256 * Math.sin(a)}L${270 + r * Math.cos(a)} ${270 + r * Math.sin(a)}`
      }).join('')
      return svg('svg', { class: side, viewBox: '4 4 532 532', role: 'img', 'aria-label': title },
        svg('circle', { class: 'rim', cx: 270, cy: 270, r: 264 }),
        svg('path', { class: 'ticks', d: ticks }),
        svg('circle', { class: 'sea', cx: 270, cy: 270, r: 250 }),
        ...[13, 8.5, 4.5].map(width => svg('path', { class: 'water', d: map.land, 'stroke-width': width })),
        svg('path', { class: 'grid', d: map.grid }),
        svg('path', { class: 'land', d: map.land }),
        ...visited.filter(name => map.countries[name]).map(name => {
          const i = places.findIndex(place => place.country === name && !place.name)
          const area = svg('path', { class: 'visited', d: map.countries[name] })
          if (i < 0) return area
          area.dataset.place = i
          return follow(area, i)
        }),
        svg('path', { class: 'borders', d: map.borders }),
        svg('path', { class: 'coast', d: map.land }),
        ...map.inset ? [svg('path', { class: 'inset', d: map.inset })] : [],
        svg('circle', { class: 'edge', cx: 270, cy: 270, r: 256 }), svg('circle', { class: 'edge', cx: 270, cy: 270, r: 250 }),
        ...marks)
    })
    travels.querySelector('.globes').replaceChildren(...maps)
  }

  link.addEventListener('click', event => {
    event.preventDefault()
    travels.showModal()
    if (travels.querySelector('.globes svg') || document.querySelector('script[src^="travels/world.js"]')) return
    const script = document.createElement('script')
    script.src = 'travels/world.js?v=2'
    script.onload = draw
    script.onerror = () => script.remove()
    document.head.append(script)
  })
  travels.querySelector('.dismiss').addEventListener('click', () => travels.close())
  travels.addEventListener('click', event => {
    if (event.target === travels) travels.close()
  })
}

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
  // The tile shows the newest forecast. From 18:00 that is the one for tomorrow.
  const cloud = document.querySelector('.tiles .cloud'), current = forecast.day >= today
  cloud.classList.toggle('unknown', !current)
  cloud.style.setProperty('--score', current ? forecast.score : 0)
  cloud.querySelector('.today').textContent = current ? date(forecast.day, 'short') + ': ' + words(forecast.day) : 'no forecast today'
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

// While the mouse rests on the CloudSea tile, the summit stands as high as it can. The words say that this is not the forecast.
{
  const cloud = document.querySelector('.tiles .cloud'), line = cloud.querySelector('.today')
  cloud.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') line.textContent = 'on a perfect day'
  })
  cloud.addEventListener('pointerleave', showOutlook)
}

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

// Each time the mouse enters a tile, the tile switches between the open sky and a deep blue ground and then stays that way.
// Scrolling a sheet under a resting mouse does not count, and neither does just passing over one.
const pointer = { x: -1, y: -1 }
let sheetUnderMouse = null
let entering
const findSheet = () => pointer.x < 0 ? null : document.elementFromPoint(pointer.x, pointer.y)?.closest('.tile') ?? null
function enterSheet(sheet) {
  if (sheet === sheetUnderMouse) return
  sheetUnderMouse = sheet
  clearTimeout(entering)
  if (sheet && !sheet.matches('.tiles .cloud')) entering = setTimeout(() => sheet.classList.toggle('lit'), 70)
}
addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || (event.clientX === pointer.x && event.clientY === pointer.y)) return
  pointer.x = event.clientX
  pointer.y = event.clientY
  enterSheet(findSheet())
}, { passive: true })
addEventListener('scroll', () => {
  const sheet = findSheet()
  if (sheet !== sheetUnderMouse) clearTimeout(entering)
  sheetUnderMouse = sheet
}, { passive: true })
root.addEventListener('pointerleave', () => {
  pointer.x = -1
  enterSheet(null)
})

/* Each tile is framed like a figure in a paper: a box with major and minor ticks on all four sides. Where the drawing
   shows a real quantity, the ticks follow its scale and carry numbers. The other tiles have plain ticks. */
{
  // The part of a tile that its drawing covers, without the empty margins of a picture that keeps its proportions.
  const drawn = (tile, image) => {
    const box = tile.getBoundingClientRect(), r = image.getBoundingClientRect()
    const wide = image.getAttribute('width') / image.getAttribute('height'), w = Math.min(r.width, r.height * wide), h = w / wide
    const right = getComputedStyle(image).objectPosition.startsWith('100%') ? 1 : .5
    return { x: r.left - box.left + (r.width - w) * right, y: r.top - box.top + (r.height - h) / 2, w, h }
  }
  const minus = value => String(value).replace('-', '−')
  const range = (from, to, step) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => +(from + i * step).toFixed(3))
  // Each scale returns its ticks as [position, major, label].
  const linear = (at, [from, to], minor, major, [first, last]) => range(from, to, minor).map(v => {
    const main = Math.abs(v / major - Math.round(v / major)) < 1e-6
    return [at(v), main, main && v >= first && v <= last ? minus(v) : '']
  })
  const latitudes = (middle, radius, bend, shown) => range(-90, 90, 10).map(v => [middle - radius * bend(v * Math.PI / 180), v % 30 === 0, shown.includes(v) ? minus(v) + '°' : ''])
  const scales = {
    // The disc shows half the sky in Galactic coordinates, seen from outside like a globe.
    '.tiles .sky': tile => { const d = drawn(tile, tile.querySelector('.disc img')); return { left: latitudes(d.y + d.h * .4995, d.h * .484, Math.sin, [-60, -30, 0, 30, 60]), leftUnit: ['b', d.y + d.h + 12] } },
    // The distance of the Earth from the Sun is one astronomical unit.
    '.tiles [href="#seasons"]': tile => { const d = drawn(tile, tile.querySelector('img')); return { bottom: linear(v => d.x + d.w * (.507 + v * .441), [-3, 3], .2, 1, [-1, 1]), bottomUnit: ['AU', Math.min(d.x + d.w * 1.2, tile.offsetWidth - 9)] } },
    '.tiles [href="#research"]': tile => { const d = drawn(tile, tile.querySelector('img')); return { bottom: linear(v => d.x + d.w * (.0571 + v * .0982), [-24, 24], 1, 3, [0, 9]).map(([x, major, label]) => [x, major, label && 2017 + +label]) } },
    // Both globes are equal-area maps.
    '.tiles .travels': tile => { const d = drawn(tile, tile.querySelector('img')); return { left: latitudes(d.y + d.h * .5, d.h * .476, a => Math.SQRT2 * Math.sin(a / 2), [-60, 0, 60]) } },
    // The summit stands above the fog by the score of the forecast, on the scale of the drawing.
    '.tiles .cloud': tile => {
      const scale = tile.querySelector('.fog + .scale'), zero = scale.offsetTop + scale.offsetHeight + 1
      return { left: linear(v => zero - scale.offsetHeight * v, [0, 1], .1, .5, [0, 1]), leftUnit: ['score', zero - scale.offsetHeight * .25] }
    },
    '.tiles [href^="mailto"]': tile => ({ bottomUnit: ['time', tile.offsetWidth / 2] }),
    '.tiles [href="#stars"]': tile => ({ bottomUnit: ['stellar mass density', tile.offsetWidth / 2], leftUnit: ['X-ray brightness', tile.offsetHeight / 2] })
  }
  const plain = length => {
    const count = Math.max(2, Math.round(length / 56)) * 5
    return Array.from({ length: count - 1 }, (_, i) => [length * (i + 1) / count, (i + 1) % 5 === 0, ''])
  }
  const n = v => v.toFixed(1)
  const all = [...document.querySelectorAll('.tile, .atlas')].map(tile => {
    const axes = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    axes.setAttribute('class', 'axes')
    axes.setAttribute('aria-hidden', 'true')
    tile.append(axes)
    return [tile, axes, Object.entries(scales).find(([name]) => tile.matches(name))?.[1]]
  })
  const frame = ([tile, axes, scale]) => {
    const W = tile.offsetWidth, H = tile.offsetHeight
    if (W < 40 || H < 40) return
    const own = scale?.(tile) ?? {}, within = length => ([at]) => at > 5 && at < length - 5
    const bottom = (own.bottom ?? plain(W)).filter(within(W)), left = (own.left ?? plain(H)).filter(within(H))
    let lines = `M.5 .5H${W - .5}V${H - .5}H.5Z`, words = ''
    for (const [x, major] of bottom) { const t = major ? 8 : 4; lines += `M${n(x)} 0v${t}M${n(x)} ${H}v-${t}` }
    for (const [y, major] of left) { const t = major ? 8 : 4; lines += `M0 ${n(y)}h${t}M${W} ${n(y)}h-${t}` }
    const under = (text, x, unit) => { words += `<text class="${unit}" x="${n(x)}" y="${H + 14}">${text}</text>` }
    const beside = (text, y, unit) => { words += `<text class="left ${unit}" transform="translate(-6 ${n(y)}) rotate(-90)">${text}</text>` }
    for (const [x, , text] of bottom) if (text !== '') under(text, x, '')
    for (const [y, , text] of left) if (text !== '') beside(text, y, '')
    if (own.bottomUnit) under(...own.bottomUnit, 'unit')
    if (own.leftUnit) beside(...own.leftUnit, 'unit')
    axes.innerHTML = `<path d="${lines}"/>${words}`
  }
  const sized = new ResizeObserver(list => list.forEach(({ target }) => frame(all.find(([tile]) => tile === target))))
  all.forEach(([tile]) => sized.observe(tile))
}

/* Tiles below the window wait unseen and glide in, once, when the visitor scrolls to them. Tiles next to each other
   follow one another. Tiles that are in or above the window at the start are simply there. */
{
  const first = new WeakSet()
  const arrivals = new IntersectionObserver(list => {
    let place = 0
    for (const { target, isIntersecting, boundingClientRect } of list) {
      if (!isIntersecting && !first.has(target) && boundingClientRect.top > 0) target.classList.add('waiting')
      else if (isIntersecting || boundingClientRect.top <= 0) {
        arrivals.unobserve(target)
        if (target.classList.contains('waiting')) {
          target.style.setProperty('--wait', place++ * .09 + 's')
          target.classList.add('arriving')
          target.classList.remove('waiting')
          setTimeout(() => target.classList.remove('arriving'), 1300 + place * 90)
        }
      }
      first.add(target)
    }
  }, { rootMargin: '0px 0px -60px' })
  document.querySelectorAll('.tile').forEach(tile => arrivals.observe(tile))
}

/* Every few seconds a thin shooting star crosses the sky behind the sheets. The blue ground of a tile hides
   the sky, so each star takes the most open of several random paths.
   The stars are thin, short and rare, so they also run when the visitor's system asks for reduced motion. */
{
  const sky = document.querySelector('.night')
  const between = (a, b) => a + Math.random() * (b - a)
  const openness = ({ x, y, turn, travel, length }) => {
    let open = 0
    for (let step = 1; step <= 12; step++) {
      const way = travel * step / 13 + length * .7, px = x + Math.cos(turn) * way, py = y + Math.sin(turn) * way
      if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) continue
      const sheet = document.elementFromPoint(px, py)?.closest('.tile')
      if (!sheet?.classList.contains('lit')) open++
    }
    return open
  }
  const shoot = () => {
    if (!document.hidden && !document.querySelector('dialog[open]')) {
      const paths = Array.from({ length: 24 }, () => ({
        x: between(.05, 1.1) * innerWidth, y: between(-.05, .8) * innerHeight,
        turn: between(147, 153) * Math.PI / 180,       // like one meteor shower: all fall to the lower left
        travel: between(.2, .42) * Math.max(innerWidth, 700), length: between(120, 240)
      }))
      const path = paths.map(p => [openness(p), p]).sort((a, b) => b[0] - a[0])[0][1]
      const star = document.createElement('i')
      star.className = 'shooting-star'
      star.style.cssText = `left:${path.x}px;top:${path.y}px;width:${path.length}px`
      const at = (x, grow) => `rotate(${path.turn}rad) translateX(${x}px) scaleX(${grow})`
      sky.append(star)
      star.animate([
        { transform: at(0, .15), opacity: 0 },
        { transform: at(path.travel * .15, .8), opacity: 1, offset: .15 },
        { transform: at(path.travel * .7, 1), opacity: 1, offset: .7 },
        { transform: at(path.travel, .6), opacity: 0 }
      ], { duration: between(1000, 1700), easing: 'cubic-bezier(.3, .2, .7, 1)' }).onfinish = () => star.remove()
    }
    setTimeout(shoot, between(4000, 12000))
  }
  setTimeout(shoot, 2000)
}

/* Christmas lights and snow. They are on from 1 December to 6 January by the visitor's calendar. The snowflake on the name
   tile switches them on or off at any time, and the browser remembers that choice. */
{
  const decorate = () => {
    const layer = (name, parent) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      svg.setAttribute('class', name)
      svg.setAttribute('aria-hidden', 'true')
      parent.append(svg)
      return svg
    }
    const n = v => v.toFixed(1)
    // The same "random" numbers each time, so that nothing jumps when the window changes size.
    const numbers = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647

    // The lights hang in swags from the upper edge of the name tile.
    const intro = document.querySelector('.intro'), garland = layer('garland', intro)
    const colours = ['#f0c063', '#e0685a', '#8fc1ea', '#f6efd8', '#7dbb8e']
    const hang = () => {
      const W = intro.offsetWidth, rnd = numbers(2412), swags = Math.max(2, Math.round(W / 215)), span = W / swags
      let drawing = '', k = 0
      for (let i = 0; i < swags; i++) {
        const x0 = i * span, depth = (W < 640 ? 13 : 30) * (.85 + rnd() * .4), at = t => [x0 + span * t, depth * 4 * t * (1 - t)]
        const count = Math.round(span / 36)
        let bulbs = ''
        for (let j = 0; j < count; j++) {
          const [x, y] = at((j + .5) / count), late = -rnd() * 9
          bulbs += `<g class="bulb" style="--x:${n(x)}px;--y:${n(y)}px;--c:${colours[k++ % colours.length]};--late:${n(late)}s"><circle class="glow" style="fill:url(#glow-${(k - 1) % colours.length})" cx="${n(x)}" cy="${n(y + 10)}" r="22"/>`
            + `<path class="glass" d="M${n(x - 2)} ${n(y + 4)}c-4 4-3.6 9.5 2 13c5.6-3.5 6-9 2-13z"/><path class="cap" d="M${n(x - 2.2)} ${n(y)}h4.4v4.6h-4.4z"/></g>`
        }
        drawing += `<g class="swag" style="--late:${n(-rnd() * 9)}s"><path class="wire" d="M${n(x0)} 0Q${n(x0 + span / 2)} ${n(depth * 2)} ${n(x0 + span)} 0"/>${bulbs}</g>`
      }
      const glows = colours.map((colour, i) => `<radialGradient id="glow-${i}"><stop stop-color="${colour}" stop-opacity=".9"/><stop offset=".4" stop-color="${colour}" stop-opacity=".38"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></radialGradient>`)
      garland.innerHTML = `<defs>${glows.join('')}</defs>${drawing}`
    }
    new ResizeObserver(hang).observe(intro)

    // The snow lies in two soft drifts, deeper towards the corners of the window.
    const snow = layer('snow', document.body)
    const pile = () => {
      const W = root.clientWidth, H = 140, deep = W < 640 ? 38 : 60, rnd = numbers(612)
      snow.setAttribute('viewBox', `0 0 ${W} ${H}`)
      const drift = (base, size, corner) => {
        const waves = [[520, 1], [210, .45], [61, .12], [23, .06]].map(([length, share]) => [length * (.8 + rnd() * .5), share * size, rnd() * 7])
        let line = ''
        for (let x = 0; x <= W + 6; x += 6) {
          const edge = Math.min(x, W - x), y = base + corner * Math.exp(-edge / 90) + waves.reduce((sum, [length, high, from]) => sum + high * Math.sin(x / length * 6.283 + from), 0)
          line += `L${x} ${n(H - Math.max(6, y))}`
        }
        return `M0 ${H}${line}L${W + 6} ${H}Z`
      }
      // Shaded with fine dots like the other drawings: light grains on the crests, blue ones further down.
      const back = drift(deep + 14, 9, 24), front = drift(deep, 7, 17), dots = [[], []]
      for (let i = 0; i < W * deep / 28; i++) {
        const low = rnd()
        dots[low > .45 ? 1 : 0].push(`M${n(rnd() * W)} ${n(H - (deep + 30) * (1 - low))}h.01`)
      }
      snow.innerHTML = '<defs><linearGradient id="snow-back" x2="0" y2="1"><stop stop-color="#8ea6c0"/><stop offset=".8" stop-color="#4b6480"/></linearGradient><linearGradient id="snow-front" x2="0" y2="1"><stop stop-color="#eef3f8"/><stop offset="1" stop-color="#a3b7cc"/></linearGradient>'
        + `<clipPath id="snow-all"><path d="${back}"/></clipPath></defs><path fill="url(#snow-back)" d="${back}"/><path fill="url(#snow-front)" d="${front}"/>`
        + `<g clip-path="url(#snow-all)" stroke-linecap="round"><path stroke="#fff" stroke-width="1.3" stroke-opacity=".75" d="${dots[0].join('')}"/><path stroke="#4a6585" stroke-width="1.1" stroke-opacity=".6" d="${dots[1].join('')}"/></g>`
    }
    pile()
    addEventListener('resize', pile, { passive: true })

    // Some of it lies on the upper edge of the coffee figure and floats along with it.
    const float = document.querySelector('.float'), figure = float.querySelector('img'), cap = layer('snowcap', float)
    const settle = () => {
      const whole = figure.currentSrc.includes('small'), size = figure.offsetWidth
      if (!size) return
      // The whole figure has its title above the box, the small one shows the box alone.
      const left = whole ? size * .145 : 0, W = whole ? size * .823 : size, edge = whole ? figure.offsetHeight * .134 : 0
      const deep = whole ? Math.min(W * .055, figure.offsetHeight * .036) : W * .13, rnd = numbers(77), turns = [rnd() * 7, rnd() * 7, rnd() * 7]
      const wave = (t, size) => size * (.55 * Math.sin(t * 7.5 + turns[0]) + .3 * Math.sin(t * 17 + turns[1]) + .15 * Math.sin(t * 41 + turns[2]))
      const rim = Array.from({ length: 41 }, (_, i) => i / 40), round = t => Math.min(1, Math.sin(Math.PI * t) * 3.2) ** .5
      const top = grow => rim.map(t => `${n(-2 + t * (W + 4))} ${n(1.5 - round(t) * deep * (grow + wave(t, .22)))}`)
      const under = [...rim].reverse().map(t => `${n(-2 + t * (W + 4))} ${n(1.5 + round(t) * deep * (.16 + wave(t + 3, .16)))}`)
      const outline = `M${top(.8).join('L')}L${under.join('L')}Z`
      let grains = ['', '']
      for (let i = 0; i < W * deep / 9; i++) { const low = rnd(); grains[low > .5 ? 1 : 0] += `M${n(rnd() * W)} ${n(deep * (low * 1.3 - 1.05))}h.01` }
      cap.style.cssText = `left:${n(left)}px;top:${n(edge)}px;width:${n(W)}px`
      cap.innerHTML = `<defs><clipPath id="cap"><path d="${outline}"/></clipPath></defs><path fill="url(#snow-front)" d="${outline}"/>`
        + `<g clip-path="url(#cap)" stroke-linecap="round"><path stroke="#fff" d="${grains[0]}"/><path stroke="#4a6585" stroke-opacity=".6" stroke-width=".9" d="${grains[1]}"/></g>`
    }
    figure.addEventListener('load', settle)
    new ResizeObserver(settle).observe(figure)
  }

  const flake = document.querySelector('.snowflake'), today = new Date(), month = today.getMonth()
  let choice = null, decorated = false
  try { choice = localStorage.getItem('christmas') } catch {}
  const show = on => {
    if (on && !decorated) { decorated = true; decorate() }
    root.classList.toggle('christmas', on)
    flake.setAttribute('aria-pressed', on)
    flake.title = on ? 'Turn off Christmas lights and snow' : 'Turn on Christmas lights and snow'
  }
  show(choice ? choice === 'on' : month === 11 || (month === 0 && today.getDate() <= 6))
  flake.hidden = false
  flake.addEventListener('click', () => {
    const on = !root.classList.contains('christmas')
    show(on)
    try { localStorage.setItem('christmas', on ? 'on' : 'off') } catch {}
  })
}

/* All text, redrawn as an old engraving prints it: slightly soft edges and uneven ink. */
;(() => {
  const N = 256, grain = [0, 1, 2].map((k) => {              // blotches about two scan pixels wide
    let seed = 7 + k * 91;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
    const a = Float32Array.from({ length: N * N }, rnd);
    return a.map((v, i) => v * .7 + a[(i + 1) % a.length] + a[(i + N) % a.length] + a[(i + N + 1) % a.length] * .7);
  });
  const rgb = (c) => (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);

  function letters(tile, box) {
    const out = [], range = document.createRange();
    const walk = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT, (n) =>
      n.data.trim() && !n.parentElement.closest('svg, .preview') ? 1 : 2);
    while (walk.nextNode()) {
      const node = walk.currentNode, el = node.parentElement, style = getComputedStyle(el);
      if (style.visibility === 'hidden') continue;
      const run = { el, size: parseFloat(style.fontSize), font: `${style.fontSize} ${style.fontFamily}`, marks: [] };
      for (let i = 0; i < node.data.length; i++) {
        if (!node.data[i].trim()) continue;
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getClientRects()[0];
        if (r && r.width) run.marks.push([node.data[i], r.left - box.left, r.top - box.top, r.height]);
      }
      out.push(run);
    }
    return out;
  }

  function print(ctx, w, h) {
    const image = ctx.getImageData(0, 0, w, h), d = image.data, a = new Float32Array(w * h), soft = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++)
      soft[i] = (a[i] * 4 + (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) * 2 + a[i - w - 1] + a[i - w + 1] + a[i + w - 1] + a[i + w + 1]) / 16;
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
      const around = Math.max(soft[i], soft[i - 1], soft[i + 1], soft[i - w], soft[i + w]);
      if (!around) continue;
      if (around < .02) { d[i * 4 + 3] = 0; continue; }
      const g = (y % N) * N + x % N, ink = Math.min(1, (a[i] * .8 + soft[i] * .26) * (1 + grain[0][g] * .16));
      const q = a[i] > .02 ? i : [i - 1, i + 1, i - w, i + w].find((j) => a[j] > .02) ?? i;
      const pale = src[q * 4] + src[q * 4 + 1] + src[q * 4 + 2] > 380;   // light ink has no rim
      const rim = pale ? 0 : Math.max(0, around - ink) * .3, all = ink + rim * (1 - ink), edge = (soft[i + 1] - soft[i - 1]) * 14;
      const c = [grain[1][g] * 10 + edge, grain[2][g] * 7 - edge * .5, grain[1][g] * -6 - edge * .3];
      for (let k = 0; k < 3; k++) {
        const base = src[q * 4 + k] + (pale ? 0 : [12, 10, 8][k]) + c[k];
        d[i * 4 + k] = all ? (base * ink + [255, 250, 232][k] * rim * (1 - ink)) / all : 0;
      }
      d[i * 4 + 3] = all * 255;
    }
    ctx.putImageData(image, 0, 0);
  }
  let src;

  function draw(tile) {
    if (tile.classList.contains('arriving')) { setTimeout(later, 1500, tile); return; }
    tile.querySelectorAll(':scope > .scan').forEach((c) => c.remove());
    tile.classList.add('probe'); tile.classList.remove('scanned');
    const box = tile.getBoundingClientRect(), shift = tile.clientLeft;     // measured once the tile stands still
    const runs = letters(tile, box), colours = runs.map((r) => getComputedStyle(r.el).color);
    const sheets = [];
    // Large type gets fewer pixels, so that all sizes look equally crisp.
    for (const [from, to, scale] of [[0, 22, 1.8], [22, 31, 1.6], [31, 999, 1.3]]) {
      const part = runs.map((r, i) => [r, i]).filter(([r]) => r.size >= from && r.size < to && r.marks.length);
      if (!part.length) continue;
      const all = part.flatMap(([r]) => r.marks), top = Math.floor(Math.min(...all.map((m) => m[2]))) - 4, bottom = Math.ceil(Math.max(...all.map((m) => m[2] + m[3]))) + 4;
      const left = Math.floor(Math.min(...all.map((m) => m[1]))) - 4, right = Math.ceil(Math.max(...all.map((m) => m[1] + m[2 + 1]))) + 4;
      const w = Math.ceil((right - left) * scale), h = Math.ceil((bottom - top) * scale);
      {
        const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
        canvas.className = 'scan'; canvas.width = w; canvas.height = h; canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = `left:${left - shift}px;top:${top}px;width:${w / scale}px;height:${h / scale}px`;
        ctx.scale(scale, scale); ctx.lineJoin = 'round';
        for (const [r, i] of part) {
          ctx.font = r.font; ctx.fillStyle = ctx.strokeStyle = colours[i]; ctx.lineWidth = r.size * .012;
          const m = ctx.measureText('H'), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent;
          for (const [s, x, y, height] of r.marks) { const b = y - top + (height - tall) / 2 + up; ctx.fillText(s, x - left, b); ctx.strokeText(s, x - left, b); }
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        src = ctx.getImageData(0, 0, w, h).data;
        print(ctx, w, h);
        sheets.push(canvas);
      }
    }
    tile.append(...sheets);
    tile.classList.add('scanned');
    requestAnimationFrame(() => tile.classList.remove('probe'));
  }

  const waiting = new Set(), sizes = new WeakMap();
  let timer;
  const later = (tile) => { waiting.add(tile); clearTimeout(timer); timer = setTimeout(work, 60); };
  function work() {                                        // one sheet at a time, so that scrolling stays smooth
    const [tile] = waiting;
    if (!tile) return;
    waiting.delete(tile); draw(tile); setTimeout(work, 0);
  }
  const resized = new ResizeObserver((list) => list.forEach(({ target }) => {
    const size = target.offsetWidth + 'x' + target.offsetHeight;
    if (sizes.get(target) !== size) { sizes.set(target, size); later(target); }
  }));
  const changed = new MutationObserver((list) => list.forEach((m) => {
    if (m.target.closest?.('.axes, .garland') || [...m.addedNodes, ...m.removedNodes].some((n) => n.className?.includes?.('scan'))) return;
    const tile = (m.target.closest ? m.target : m.target.parentElement)?.closest('.tile, .viewer, .atlas');
    if (tile) later(tile);
  }));
  document.fonts.ready.then(() => document.querySelectorAll('.tile, .viewer, .atlas, footer').forEach((tile) => {
    resized.observe(tile);
    changed.observe(tile, { childList: true, characterData: true, subtree: true, attributeFilter: ['aria-pressed'] });
  }));
})();
