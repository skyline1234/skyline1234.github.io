const el = id => document.getElementById(id)
const {day,issue,end,level,score,periods,hours} = forecast
let english = location.hash === '#en' || (!location.hash && !navigator.language.startsWith('zh'))
const t = (zh,en) => english ? en : zh
const slider = el('slider')
const units = ['%', ' °C', ' m/s', ' mm']
let metric = 0
slider.max = hours.length - 1
slider.value = Math.floor(hours.length/2)
const clock = h => String(h).padStart(2,'0')+':00'

const hero = document.querySelector('.hero')
const comparison = el('comparison')
function showValley(visible) {
  comparison.setAttribute('aria-pressed', visible)
}
hero.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') showValley(true)
})
hero.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse') showValley(false)
})
comparison.addEventListener('click', event => {
  // On desktop the pointer alone controls the view. Taps and keyboard clicks toggle it.
  if (event.detail && event.pointerType === 'mouse') return
  showValley(comparison.getAttribute('aria-pressed') !== 'true')
})

function statusText() {
  const expired = Date.now() >= Date.parse(end)
  el('archive').hidden = !expired
  el('archive').textContent = t('历史预报 · 已过期','Archived forecast · Expired')
}

function render() {
  const locale = t('zh-CN','en-GB')
  document.documentElement.lang = locale
  const format = (date,options) => new Date(date).toLocaleDateString(locale,{timeZone:'Europe/Berlin', ...options})
  el('back').textContent = t('个人主页','Home')
  el('lang').textContent = t('English','中文')
  comparison.setAttribute('aria-label', t('查看无云海的山谷','Show the valley without a cloud sea'))
  el('place').textContent = t('德国 · 巴伐利亚阿尔卑斯山','Bavarian Alps, Germany')
  el('title').textContent = t('Wank 云海预报','Wank cloud sea forecast')
  document.title = 'CloudSea · '+el('title').textContent
  el('date').textContent = format(day,{dateStyle:'full'})
  statusText()
  renderCalendar()
  el('level').textContent = level === 2 ? t('强烈推荐','Strongly recommended') : t('不推荐','Not recommended')
  el('score').textContent = t('模型评分 ','Model score ')+score.toFixed(3)
  el('target').textContent = t('预测完整云海能否持续至少 1 小时。','Will a continuous blanket of clouds fill the valley below the peaks for at least one hour?')
  const issued = format(issue,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
  el('stamp').textContent = t('起报时间 '+issued+' · 柏林当地时间 · 评分不代表概率','Issued '+issued+' · Berlin time · The score is not a probability.')
  el('hourly').textContent = t('山谷逐小时预报','Hourly valley forecast')
  const names = t(['相对湿度','气温','风速','降水量'],['Humidity','Temperature','Wind','Precipitation'])
  el('metrics').replaceChildren(...names.map((name,i)=>{
    const button = document.createElement('button')
    button.textContent = name
    button.onclick = () => { metric=i; draw() }
    return button
  }))
  el('summary').textContent = t('分时段预报','Valley conditions by period')
  const headings = t(['时段','气温','湿度','低云量','风速','降水'],['Period','Temp.','RH','Low cloud','Wind','Precip.'])
  const labels = t(['夜间','上午','下午'],['Night','AM','PM'])
  const ranges = ['18–06','06–12','12–'+end.slice(11,13)]
  document.querySelector('thead').innerHTML = '<tr>'+headings.map((name,i)=>'<th>'+name+['',' °C',' %',' %',' m/s',' mm'][i]+'</th>').join('')+'</tr>'
  document.querySelector('tbody').innerHTML = periods.map((row,i)=>
    '<tr><td>'+labels[i]+'<small>'+ranges[i]+'</small></td>'+row.map((v,j)=>'<td>'+v.toFixed(j===1||j===2?0:1)+'</td>').join('')+'</tr>').join('')
  el('note').textContent = t('夜间从前一天 18 时开始。降水量按时段累计，其他各项为平均值。','Night begins at 18:00 the evening before. Precipitation is a total. Other values are averages.')
  el('how').textContent = t('如何理解预报？','How to read this forecast')
  el('description').textContent = t('当低云连成一片覆盖山谷、山峰露出云层时，视为完整云海。模型结合山顶温度观测和 GFS 气象预报，判断次日白天是否会出现长云海。图表展示山谷气象条件，不能据此确定云海出现的具体时刻。','A sea of clouds forms when low clouds cover the valley and the peaks remain visible above them. This forecast combines summit temperatures with GFS weather forecasts for the following day. The hourly chart shows valley weather, not the timing of a cloud sea.')
  draw()
}

function draw() {
  const svg = el('chart')
  const width = svg.clientWidth
  const bottom = svg.clientHeight-32
  const values = hours.map(h=>h[metric+1])
  const low = Math.min(0,...values)
  const high = metric===0 ? 100 : Math.max(0,...values)
  const step = Math.max(1,Math.ceil((high-low)*10/4))/10
  const x = i=>56+(width-74)*i/(hours.length-1)
  const y = v=>bottom-(v-low)/(4*step)*(bottom-16)
  const selected = Number(slider.value)
  const buttons = [...el('metrics').children]
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===metric))
  const value = clock(hours[selected][0])+'　'+values[selected]+units[metric]
  el('reading').textContent = value
  slider.setAttribute('aria-label', buttons[metric].textContent)
  slider.setAttribute('aria-valuetext',value)
  const path = values.map((v,i)=>x(i)+','+y(v)).join(' ')
  let html = '<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="#248887" stop-opacity=".20"/><stop offset="1" stop-color="#248887" stop-opacity=".02"/></linearGradient></defs>'
  for(let i=0;i<=4;i++) {
    const v = low+i*step
    html += `<path stroke="#dfe7ea" d="M56 ${y(v)} H${width-18}"/><text x="44" y="${y(v)+4}" text-anchor="end">${+v.toFixed(2)}${metric===0?'%':''}</text>`
  }
  html += `<polygon points="56,${bottom} ${path} ${width-18},${bottom}" fill="url(#wash)"/><polyline points="${path}" fill="none" stroke="#126c70" stroke-width="2.4"/><path stroke="#588f91" stroke-dasharray="4 4" d="M${x(selected)} 16V${bottom}"/>`
  values.forEach((v,i)=>{
    html += `<circle cx="${x(i)}" cy="${y(v)}" r="${i===selected?5:3}" stroke="#126c70" stroke-width="2" fill="${i===selected?'#126c70':'white'}"/>`
    if(i%(width<470?3:width<750?2:1)===0) html+=`<text x="${x(i)}" y="${bottom+24}" text-anchor="middle">${clock(hours[i][0])}</text>`
  })
  svg.innerHTML = html
}
slider.oninput = draw
slider.onpointermove = event=>{
  if(event.pointerType!=='mouse') return
  const bounds = slider.getBoundingClientRect()
  slider.value = Math.round((event.clientX-bounds.left-8)/(bounds.width-16)*slider.max)
  draw()
}
el('lang').onclick = ()=>{
  english=!english
  history.replaceState(null,'',english?'#en':'#zh')
  render()
}
render()
window.addEventListener('resize',draw)
setInterval(statusText,60000)
