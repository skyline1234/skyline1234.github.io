const languages = document.querySelector('.languages')
const dialog = document.querySelector('dialog')
const large = dialog.querySelector('img')
const pictures = [...document.querySelectorAll('.picture')]
const translations = document.querySelectorAll('[data-zh]')

function setLanguage(lang) {
  document.documentElement.lang = lang
  for (const element of translations) {
    const attr = element.matches('img') ? 'alt' : element.matches('button') ? 'aria-label' : null
    element.dataset.en ??= attr ? element.getAttribute(attr) : element.textContent
    if (attr) element.setAttribute(attr, element.dataset[lang])
    else element.textContent = element.dataset[lang]
  }
  for (const button of languages.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.value === lang)
  }
}

let language = navigator.language.startsWith('zh') ? 'zh' : 'en'
try { language = localStorage.getItem('gallery-language') || language } catch {}
setLanguage(language === 'zh' ? 'zh' : 'en')
languages.hidden = false
for (const button of languages.querySelectorAll('button')) {
  button.onclick = () => {
    setLanguage(button.value)
    try { localStorage.setItem('gallery-language', button.value) } catch {}
  }
}

let current = 0
function showImage(index) {
  current = (index + pictures.length) % pictures.length
  const link = pictures[current]
  large.src = link.href
  large.alt = link.querySelector('img').alt
}

pictures.forEach((link, index) => {
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.showModal) return
    event.preventDefault()
    showImage(index)
    dialog.showModal()
  }
})
dialog.querySelector('.prev').onclick = () => showImage(current - 1)
dialog.querySelector('.next').onclick = () => showImage(current + 1)
dialog.onclick = event => {
  if (event.target === dialog || event.target === large || event.target.matches('.close')) dialog.close()
}
dialog.onkeydown = event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === 'ArrowLeft') showImage(current - 1)
  if (event.key === 'ArrowRight') showImage(current + 1)
}
