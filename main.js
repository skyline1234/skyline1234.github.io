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

// Each time the mouse enters a sheet, the sheet switches between paper and star chart and then stays that way.
// Scrolling a sheet under a resting mouse does not count, and neither does just passing over one.
const pointer = { x: -1, y: -1 }
let sheetUnderMouse = null
let entering
const findSheet = () => pointer.x < 0 ? null : document.elementFromPoint(pointer.x, pointer.y)?.closest('.tile') ?? null
function enterSheet(sheet) {
  if (sheet === sheetUnderMouse) return
  sheetUnderMouse = sheet
  clearTimeout(entering)
  if (sheet) entering = setTimeout(() => sheet.classList.toggle('lit'), 70)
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

/* Every sheet gets its own frame, ruled by hand: one thin line of uneven dashes, and paper that is not cut quite straight. */
{
  const frame = (tile, number) => {
    const W = tile.offsetWidth - 12, H = tile.offsetHeight - 12
    if (W < 40 || H < 40) return
    let seed = 48271 * (number + 3) * (number + 11) % 2147483647
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < 9; i++) rnd()
    const off = k => (rnd() * 2 - 1) * k
    const n = v => v.toFixed(2)
    // A slow wave with a finer tremor on top: how far a line strays at each point of its length.
    const waver = (size, wave) => {
      const p = [rnd() * 7, rnd() * 7, rnd() * 7], w = wave * (.8 + rnd() * .5), tilt = off(size * .9)
      return (t, length) => size * (.6 * Math.sin(t / w + p[0]) + .4 * Math.sin(t / w * 2.7 + p[1]) + .16 * Math.sin(t / w * 9 + p[2])) + tilt * (t / length - .5)
    }
    // side: point along the edge, distance from the edge
    const sides = [[W, (t, d) => [t, d]], [H, (t, d) => [W - d, t]], [W, (t, d) => [W - t, H - d]], [H, (t, d) => [d, H - t]]]
    let ink = '', points = ''
    for (const [length, at] of sides) {
      const drift = waver(.8, 64), xy = (t, d) => { const [x, y] = at(t, d); return n(x) + ' ' + n(y) }
      const count = Math.round((length - 16) / 15), step = (length - 16) / count
      for (let i = 0; i < count; i++) {
        const a = 8 + step * (i + .25) + off(.8), b = a + step * .5 + off(1.1), d = 7 + off(.2), h = .55 + off(.12)
        const da = d + drift(a, length), db = d + drift(b, length) + off(.25)
        ink += `M${xy(a, da - h)}L${xy(b, db - h + off(.1))}L${xy(b + off(.3), db + h)}L${xy(a + off(.3), da + h + off(.1))}Z`
      }
      const cut = waver(1.15, 48), corner = t => Math.min(1, t / 26, (length + 12 - t) / 26)
      for (let t = 0; t < length + 12; t += 11) { const [x, y] = at(t - 6, -6 + Math.max(0, .9 + cut(t, length) * corner(t))); points += `${n(x + 6)}px ${n(y + 6)}px,` }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path fill="#1d2233" d="${ink}"/></svg>`
    tile.style.setProperty('--frame', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`)
    tile.style.setProperty('--cut', `polygon(${points.slice(0, -1)})`)
    tile.classList.add('framed')
  }
  const all = [...document.querySelectorAll('.tile, .atlas')]
  const sized = new ResizeObserver(list => list.forEach(({ target }) => frame(target, all.indexOf(target))))
  all.forEach(tile => sized.observe(tile))
}

/* Every few seconds a thin shooting star crosses the sky behind the sheets. Paper hides the sky, so each star takes the
   most open of several random paths: the name, sheets that are star charts, and the space around the page.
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
      if (!sheet || sheet.classList.contains('intro') !== sheet.classList.contains('lit')) open++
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
    const box = tile.getBoundingClientRect(), shift = tile.clientLeft;
    tile.querySelectorAll(':scope > .scan').forEach((c) => c.remove());
    tile.classList.add('probe'); tile.classList.remove('scanned');
    const lit = tile.classList.contains('lit'), runs = letters(tile, box), colours = {};
    for (const on of [false, true]) {
      tile.classList.toggle('lit', on);
      colours[on !== tile.classList.contains('intro')] = runs.map((r) => getComputedStyle(r.el).color);
    }
    tile.classList.toggle('lit', lit);
    const sheets = [];
    // Large type gets fewer pixels, so that all sizes look equally crisp.
    for (const [from, to, scale] of [[0, 22, 1.8], [22, 31, 1.6], [31, 999, 1.3]]) {
      const part = runs.map((r, i) => [r, i]).filter(([r]) => r.size >= from && r.size < to && r.marks.length);
      if (!part.length) continue;
      const all = part.flatMap(([r]) => r.marks), top = Math.floor(Math.min(...all.map((m) => m[2]))) - 4, bottom = Math.ceil(Math.max(...all.map((m) => m[2] + m[3]))) + 4;
      const left = Math.floor(Math.min(...all.map((m) => m[1]))) - 4, right = Math.ceil(Math.max(...all.map((m) => m[1] + m[2 + 1]))) + 4;
      const w = Math.ceil((right - left) * scale), h = Math.ceil((bottom - top) * scale);
      for (const light of tile.matches('.tile') ? [false, true] : [false]) {
        const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
        canvas.className = light ? 'scan light' : 'scan'; canvas.width = w; canvas.height = h; canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = `left:${left - shift}px;top:${top}px;width:${w / scale}px;height:${h / scale}px`;
        ctx.scale(scale, scale); ctx.lineJoin = 'round';
        for (const [r, i] of part) {
          ctx.font = r.font; ctx.fillStyle = ctx.strokeStyle = colours[light][i]; ctx.lineWidth = r.size * .012;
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
    if ([...m.addedNodes, ...m.removedNodes].some((n) => n.className?.includes?.('scan'))) return;
    const tile = (m.target.closest ? m.target : m.target.parentElement)?.closest('.tile, .viewer, .atlas');
    if (tile) later(tile);
  }));
  document.fonts.ready.then(() => document.querySelectorAll('.tile, .viewer, .atlas, footer').forEach((tile) => {
    resized.observe(tile);
    changed.observe(tile, { childList: true, characterData: true, subtree: true, attributeFilter: ['aria-pressed'] });
  }));
})();
