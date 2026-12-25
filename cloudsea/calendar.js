// Treat Berlin calendar dates as civil days, with Monday at the top.
function renderCalendar() {
  const {live, backtest} = forecast.verification
  const picker = el('year')
  const grid = el('days')
  const dateKeys = [...Object.keys(backtest), ...Object.keys(live)].sort()
  const years = [...new Set(dateKeys.map(d=>d.slice(0,4)))].reverse()
  const year = Number(picker.value || years[0])
  const latest = dateKeys.filter(d=>d.startsWith(String(year))).pop()
  let selected = grid.querySelector('[aria-pressed=true]')?.dataset.date
  if (!selected?.startsWith(String(year))) selected = latest
  picker.replaceChildren(...years.map(y=>new Option(y,y,false,Number(y)===year)))
  picker.setAttribute('aria-label',t('年份','Year'))
  picker.onchange = renderCalendar
  el('calendar-title').textContent = t('云海预测日历','Forecast calendar')
  const labels = {
    hit: t('有云海 · 正确','Cloud sea · Correct'),
    clear: t('无云海 · 正确','No cloud sea · Correct'),
    falseAlarm: t('无云海 · 误报','No cloud sea · False alarm'),
    miss: t('有云海 · 漏报','Cloud sea · Miss'),
    pending: t('待验证','Pending'),
    inconclusive: t('无法验证','Inconclusive'),
    empty: t('无预测','No forecast')
  }
  const descriptions = {
    hit: t('预测有云海，实际出现','Predicted a cloud sea and one occurred'),
    clear: t('预测无云海，实际未出现','Predicted no cloud sea and none occurred'),
    falseAlarm: t('预测有云海，实际未出现','Predicted a cloud sea but none occurred'),
    miss: t('预测无云海，实际出现','Predicted no cloud sea but one occurred'),
    pending: t('等待观测结束或照片识别完成','Awaiting observations or image analysis'),
    inconclusive: t('全天没有可判断的照片，可能有大雾或冰雪覆盖镜头','No usable photos all day, possibly due to dense fog or ice and snow on the lens'),
    empty: t('当天没有预测记录','No forecast for this day')
  }
  const official = t('正式预报','Issued forecasts')
  const replay = t('历史回测','Backtest')
  const counts = Object.fromEntries(Object.keys(labels).map(key=>[key,0]))
  const totals = el('totals')
  totals.replaceChildren()
  totals.setAttribute('aria-label',year+t(' 年云海预报表现',' cloud sea forecast performance'))
  const header = totals.createTHead().insertRow()
  for (const title of t(['来源','准确率','精确率','召回率'],['Source','Accuracy','Precision','Recall'])) {
    const th = document.createElement('th')
    th.scope = 'col'
    th.textContent = title
    header.append(th)
  }
  const body = totals.createTBody()
  for (const [source,records] of [[official,live],[replay,backtest]]) {
    const results = Object.entries(records).filter(([date])=>date.startsWith(String(year)))
    if (!results.length) continue
    const count = key => results.filter(([,kind])=>kind===key).length
    const hit = count('hit'), clear = count('clear'), miss = count('miss'), falseAlarm = count('falseAlarm')
    const row = body.insertRow()
    const label = document.createElement('th')
    label.scope = 'row'
    label.textContent = source
    row.append(label)
    function rate(n,d) {
      const cell = row.insertCell()
      if (!d) {
        cell.textContent = t('暂无','N/A')
        return
      }
      cell.textContent = (100*n/d).toFixed(1)+'%'
      const fraction = document.createElement('small')
      fraction.textContent = n+' / '+d
      cell.append(fraction)
    }
    rate(hit+clear,hit+clear+miss+falseAlarm)
    rate(hit,hit+falseAlarm)
    rate(hit,hit+miss)
  }
  el('metric-note').textContent = t(
    '精确率表示强烈推荐的日子里有多少真的出现了云海。召回率表示实际有云海的日子里有多少被提前强烈推荐。',
    'Precision is the share of strong recommendations that saw a cloud sea. Recall is the share of cloud sea days that received a strong recommendation.'
  )

  const start = Date.UTC(year,0,1)
  const offset = (new Date(start).getUTCDay()+6)%7
  const length = (Date.UTC(year+1,0,1)-start)/86400000
  grid.style.setProperty('--weeks', Math.ceil((length+offset)/7))
  grid.replaceChildren()
  function label(text,column,row) {
    const span = document.createElement('span')
    span.textContent = text
    if (column === 1) span.className = "weekday"
    span.style.gridColumn = column
    span.style.gridRow = row
    grid.append(span)
  }
  t(['一','二','三','四','五','六','日'],['Mon','Tue','Wed','Thu','Fri','Sat','Sun']).forEach((name,i)=>label(name,1,2+i))
  const cells = []
  function select(button) {
    const old = grid.querySelector('[aria-pressed=true]')
    if (old) {
      old.tabIndex = -1
      old.setAttribute('aria-pressed','false')
    }
    button.tabIndex = 0
    button.setAttribute('aria-pressed','true')
    el('day-detail').textContent = button.title
  }
  for(let i=0;i<length;i++) {
    const date = new Date(start+i*86400000)
    const key = date.toISOString().slice(0,10)
    const column = 2+Math.floor((i+offset)/7)
    if (date.getUTCDate()===1) {
      label(t((date.getUTCMonth()+1)+'月',date.toLocaleString('en',{month:'short',timeZone:'UTC'})),column+' / span 3',1)
    }
    const kind = live[key] || backtest[key] || 'empty'
    counts[kind]++
    const source = key==='2026-12-22' && backtest[key] ? t('历史回测（固定模型回放）','Backtest (fixed-model replay)') : live[key] ? official : backtest[key] ? replay : ''
    const button = document.createElement('button')
    button.dataset.kind = kind
    button.dataset.date = key
    button.style.gridColumn = column
    button.style.gridRow = 2+(i+offset)%7
    button.title = [key,source,labels[kind],descriptions[kind]].filter(Boolean).join(' · ')
    button.setAttribute('aria-label',button.title)
    button.setAttribute('aria-pressed','false')
    button.tabIndex = -1
    button.onclick = () => select(button)
    button.onfocus = () => select(button)
    button.onkeydown = event=>{
      const delta = {ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1}[event.key]
      if (!delta) return
      event.preventDefault()
      cells[i+delta]?.focus()
    }
    grid.append(button)
    cells.push(button)
    if (key===selected) select(button)
  }
  const scroller = grid.parentElement
  const current = grid.querySelector('[aria-pressed=true]')
  scroller.scrollLeft = current.getBoundingClientRect().left-scroller.getBoundingClientRect().left-scroller.clientWidth/2+scroller.scrollLeft
  el('legend').replaceChildren(...Object.entries(labels).map(([kind,name])=>{
    const span = document.createElement('span')
    const swatch = document.createElement('i')
    swatch.dataset.kind = kind
    span.append(swatch, name+(kind==='empty'?'':' '+counts[kind]))
    return span
  }))
  el('visibility-title').textContent = t('无法验证 · 镜头遮挡示例','Inconclusive · Obstructed webcam view')
  el('visibility-photo').alt = t('Wank 摄像头画面一片灰白，无法看清山谷。点击查看原图。','A grey haze obscures the valley at Wank. Open the full photo.')
  el('visibility-note').textContent = t(
    '山顶大雾或镜头被冰雪覆盖时，可能看不清山谷。只有全天都没有可判断的照片，日历才会显示斜纹。示例照片仅展示一个时刻的画面。',
    'Dense fog or ice and snow on the lens can hide the valley. Stripes mean no photo was usable all day. This example shows a single moment.'
  )
  el('rules').textContent = t(
    '黄色表示实际有云海，灰色表示实际无云海。✓ 表示预测正确，× 表示预测错误。仅强烈推荐算预测有云海，其余均算预测无云海。每半小时采样一次，连续 3 张出现云海才算有云海。观测结束后，只要有一张可判断的照片，未达到这个标准就算无云海。三项指标只统计已验证的预报。',
    'Yellow means a cloud sea occurred, grey means none. ✓ marks a correct forecast and × an error. Only a strong recommendation predicts a cloud sea. A cloud sea must appear in three consecutive half-hour samples. Once observations are complete, any day with at least one usable photo but no such sequence counts as no cloud sea. All three metrics use verified forecasts only.'
  )
  if(year===2026) el('rules').textContent += t(
    ' 1 月 1 日至 12 月 21 日为滚动回测，12 月 22 日为固定模型回放，12 月 23 日起为正式预报。',
    ' The backtest covers Jan 1–Dec 21 with a rolling model and Dec 22 with a fixed model. Issued forecasts start Dec 23.'
  )
}
