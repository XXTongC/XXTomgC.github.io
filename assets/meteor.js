// Keep the browser cursor. Only draw the light it leaves behind.
(() => {
  const allowed = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)')
  const toggle = document.querySelector('#trail-switch')
  const canvas = document.createElement('canvas')
  canvas.id = 'meteor-trail'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;background:transparent'
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  let enabled = true
  try { enabled = localStorage.getItem('meteor') !== 'off' } catch {}
  let frame = 0, distance = 0
  const path = [], sparks = []
  const life = 190, length = 194

  function reset() {
    cancelAnimationFrame(frame)
    frame = distance = path.length = sparks.length = 0
    ctx.clearRect(0, 0, innerWidth, innerHeight)
  }
  function resize() {
    reset()
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = Math.ceil(innerWidth * scale)
    canvas.height = Math.ceil(innerHeight * scale)
    ctx.scale(scale, scale)
  }
  function move(event) {
    if (event.pointerType !== 'mouse' || event.buttons) return
    const x = event.clientX, y = event.clientY, time = performance.now()
    const last = path.at(-1)
    if (last) {
      const step = Math.hypot(x - last.x, y - last.y)
      if (step < 1) return
      if (time - last.time > 100 || step > 250) path.length = 0
      else {
        distance += step
        if (step > 4) {
          sparks.push({x:last.x, y:last.y, time, drift:Math.random() * 16 - 8})
          if (sparks.length > 24) sparks.shift()
        }
      }
    }
    path.push({x, y, time, distance})
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function draw() {
    const now = performance.now()
    frame = 0
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    while (path.length && (now - path[0].time > life || distance - path[0].distance > length)) path.shift()
    while (sparks.length && now - sparks[0].time > 410) sparks.shift()
    if (!path.length && !sparks.length) return

    const light = document.documentElement.dataset.theme === 'light' || document.body.id === 'top'
    const tint = light ? '#396ed4' : '#84caff'
    const core = light ? '#4263be' : '#fff9eb'
    ctx.lineCap = 'round'
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i]
      const strength = (1 - (now - a.time) / life) * (1 - (distance - a.distance) / length)
      ctx.beginPath()
      ctx.moveTo(a.x,a.y)
      ctx.lineTo(b.x,b.y)
      ctx.globalAlpha = strength * .23
      ctx.strokeStyle = tint
      ctx.lineWidth = 7 * strength
      ctx.stroke()
      ctx.globalAlpha = strength
      ctx.strokeStyle = core
      ctx.lineWidth = 2 * strength
      ctx.stroke()
    }
    for (const spark of sparks) {
      const age = (now - spark.time) / 410
      const x = Math.round(spark.x + age * spark.drift)
      const y = Math.round(spark.y + age * (10 + spark.drift))
      ctx.fillStyle = tint
      ctx.globalAlpha = .84 * (1 - age)
      ctx.fillRect(x,y,1.6,1.6)
      if (spark.drift > 4) {
        ctx.fillRect(x-2,y,5,1)
        ctx.fillRect(x,y-2,1,5)
      }
    }
    if (path.length > 1) {
      const head = path.at(-1)
      ctx.globalAlpha = 1 - (now - head.time) / life
      const glow = ctx.createRadialGradient(head.x,head.y,0,head.x,head.y,12)
      glow.addColorStop(0,core)
      glow.addColorStop(.2,tint)
      glow.addColorStop(1,tint+'00')
      ctx.fillStyle = glow
      ctx.fillRect(head.x-12,head.y-12,24,24)
    }
    ctx.globalAlpha = 1
    frame = requestAnimationFrame(draw)
  }

  function sync() {
    if (toggle) {
      toggle.hidden = !allowed.matches
      toggle.textContent = enabled ? '关闭流星拖尾' : '开启流星拖尾'
    }
    const active = allowed.matches && enabled
    if (active === canvas.isConnected) return
    if (active) {
      document.body.append(canvas)
      resize()
      addEventListener('pointermove', move, {passive:true})
      addEventListener('resize', resize)
      addEventListener('blur', reset)
      document.addEventListener('visibilitychange', reset)
    } else {
      removeEventListener('pointermove', move)
      removeEventListener('resize', resize)
      removeEventListener('blur', reset)
      document.removeEventListener('visibilitychange', reset)
      reset()
      canvas.remove()
    }
  }
  if (toggle) toggle.onclick = () => {
    enabled = !enabled
    try { localStorage.setItem('meteor', enabled ? 'on' : 'off') } catch {}
    sync()
  }
  allowed.addEventListener('change',sync)
  sync()
})()
