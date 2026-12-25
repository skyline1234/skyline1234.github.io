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

// The sheet under the cursor changes between paper and star chart, also when scrolling brings a new one there.
const pointer = { x: -1, y: -1 }
let litSheet
function findSheet() {
  const sheet = pointer.x < 0 ? null : document.elementFromPoint(pointer.x, pointer.y)?.closest('.tile')
  if (sheet === litSheet) return
  litSheet?.classList.remove('lit')
  sheet?.classList.add('lit')
  litSheet = sheet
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

/* All text, redrawn as a small scan of a printed page: few pixels, soft steps, uneven ink, light rims. */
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

  function print(ctx, w, h, lift) {
    const image = ctx.getImageData(0, 0, w, h), d = image.data, a = new Float32Array(w * h), soft = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++)
      soft[i] = (a[i] * 4 + (a[i - 1] + a[i + 1] + a[i - w] + a[i + w]) * 2 + a[i - w - 1] + a[i - w + 1] + a[i + w - 1] + a[i + w + 1]) / 16;
    for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
      const around = Math.max(soft[i], soft[i - 1], soft[i + 1], soft[i - w], soft[i + w]);
      if (around < .02) { d[i * 4 + 3] = 0; continue; }
      const g = (y % N) * N + x % N, ink = Math.min(1, (a[i] * .62 + soft[i] * .55) * (1 + grain[0][g] * .22));
      const q = a[i] > .02 ? i : [i - 1, i + 1, i - w, i + w].find((j) => a[j] > .02) ?? i;
      const pale = src[q * 4] + src[q * 4 + 1] + src[q * 4 + 2] > 380;   // light ink has no rim
      const rim = pale ? 0 : Math.max(0, around - ink) * .6, all = ink + rim * (1 - ink), edge = (soft[i + 1] - soft[i - 1]) * 34;
      const c = [grain[1][g] * 26 + edge, grain[2][g] * 16 - edge * .5, grain[1][g] * -14 - edge * .3];
      for (let k = 0; k < 3; k++) {
        const base = src[q * 4 + k] + (pale ? 0 : [26, 24, 14][k] * lift) + c[k];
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
    // Large type gets fewer pixels, so that every size has 12 to 17 of them in a capital, like the scan.
    for (const [from, to, scale] of [[0, 22, .95], [22, 31, .86], [31, 999, .62]]) {
      const part = runs.map((r, i) => [r, i]).filter(([r]) => r.size >= from && r.size < to && r.marks.length);
      if (!part.length) continue;
      const all = part.flatMap(([r]) => r.marks), top = Math.floor(Math.min(...all.map((m) => m[2]))) - 4, bottom = Math.ceil(Math.max(...all.map((m) => m[2] + m[3]))) + 4;
      const w = Math.ceil(box.width * scale), h = Math.ceil((bottom - top) * scale);
      for (const light of tile.matches('.tile') ? [false, true] : [false]) {
        const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
        canvas.className = light ? 'scan light' : 'scan'; canvas.width = w; canvas.height = h; canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = `left:${-shift}px;top:${top}px;width:${w / scale}px;height:${h / scale}px`;
        ctx.scale(scale, scale); ctx.lineJoin = 'round';
        for (const [r, i] of part) {
          ctx.font = r.font; ctx.fillStyle = ctx.strokeStyle = colours[light][i]; ctx.lineWidth = r.size * (r.size < 22 ? .03 : .014);
          const m = ctx.measureText('H'), up = m.fontBoundingBoxAscent, tall = up + m.fontBoundingBoxDescent;
          for (const [s, x, y, height] of r.marks) { const b = y - top + (height - tall) / 2 + up; ctx.fillText(s, x, b); ctx.strokeText(s, x, b); }
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        src = ctx.getImageData(0, 0, w, h).data;
        print(ctx, w, h, scale > .9 ? .6 : 1);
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
    const tile = (m.target.closest ? m.target : m.target.parentElement)?.closest('.tile, .viewer');
    if (tile) later(tile);
  }));
  document.fonts.ready.then(() => document.querySelectorAll('.tile, .viewer, .label, footer').forEach((tile) => {
    resized.observe(tile);
    changed.observe(tile, { childList: true, characterData: true, subtree: true, attributeFilter: ['aria-pressed'] });
  }));
})();
