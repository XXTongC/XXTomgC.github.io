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
  let frame = 0, distance = 0, nextSpark = 0
  const path = [], sparks = []
  const life = 190, length = 194

  function reset() {
    cancelAnimationFrame(frame)
    frame = distance = nextSpark = path.length = sparks.length = 0
    ctx.clearRect(0, 0, innerWidth, innerHeight)
  }
  function resize() {
    reset()
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = Math.ceil(innerWidth * scale)
    canvas.height = Math.ceil(innerHeight * scale)
    ctx.scale(scale, scale)
  }
  // Space dust along the path, independently of the mouse's reporting rate.
  function scatter(last, dx, dy, step, time) {
    const ux = dx / step, uy = dy / step
    const speed = Math.min(1, step / Math.max(1, time - last.time))
    while (nextSpark < step) {
      const spread = (Math.random() - .5) * (32 + 24 * speed)
      const drift = (Math.random() - .5) * 18 - 9 * speed
      const glint = Math.random() < .18
      sparks.push({
        x:last.x + ux * nextSpark, y:last.y + uy * nextSpark,
        vx:ux * drift - uy * spread, vy:uy * drift + ux * spread,
        time, life:1200 + Math.random() * 450,
        size:glint ? 1.35 : .6 + Math.random() * .6,
        glint, phase:Math.random() * Math.PI * 2
      })
      if (sparks.length > 120) sparks.shift()
      nextSpark += 7 + Math.random() * 8
    }
    nextSpark -= step
  }
  function move(event) {
    if (event.pointerType !== 'mouse' || event.buttons) return
    const x = event.clientX, y = event.clientY, time = performance.now()
    const last = path.at(-1)
    if (last) {
      const dx = x - last.x, dy = y - last.y
      const step = Math.hypot(dx, dy)
      if (step < 1) return
      if (time - last.time > 100 || step > 250) path.length = nextSpark = 0
      else {
        scatter(last, dx, dy, step, time)
        // Let long strokes taper smoothly even between widely spaced events.
        for (let d = 8; d < step; d += 8) {
          const t = d / step
          path.push({x:last.x + dx*t, y:last.y + dy*t,
            time:last.time + (time - last.time)*t, distance:distance + d})
        }
        distance += step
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
    for (let i = sparks.length - 1; i >= 0; i--) {
      if (now - sparks[i].time >= sparks[i].life) sparks.splice(i, 1)
    }
    if (!path.length && !sparks.length) return

    const light = document.documentElement.dataset.theme === 'light' || document.body.id === 'top'
    const tint = light ? '#396ed4' : '#84caff'
    const core = light ? '#4263be' : '#fff9eb'
    ctx.lineCap = 'round'
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i]
      const strength = (1 - (now - a.time) / life) * (1 - (distance - a.distance) / length)
      if (strength <= 0) continue
      ctx.beginPath()
      ctx.moveTo(a.x,a.y)
      ctx.lineTo(b.x,b.y)
      ctx.globalAlpha = strength * .14
      ctx.strokeStyle = tint
      ctx.lineWidth = 7 * strength
      ctx.stroke()
      ctx.globalAlpha = strength
      ctx.strokeStyle = core
      ctx.lineWidth = 1.65 * strength
      ctx.stroke()
    }
    for (const spark of sparks) {
      const age = (now - spark.time) / spark.life
      // Air resistance slows the initial scatter; gravity gently takes over.
      const travel = 1 - (1 - age) ** 3
      const x = spark.x + spark.vx * travel
      const y = spark.y + spark.vy * travel + 30 * age * age
      const pulse = .83 + .17 * Math.sin(spark.phase + age * 11)
      const alpha = pulse * (1 - age * age * (3 - 2 * age))
      const radius = spark.size * (1 - .38 * age)
      ctx.fillStyle = tint
      ctx.globalAlpha = alpha * .14
      ctx.beginPath()
      ctx.arc(x, y, radius * 2.3, 0, Math.PI * 2)
      ctx.fill()
      if (spark.glint) {
        const ray = radius * pulse * 3
        ctx.globalAlpha = alpha * .78
        ctx.fillRect(x - ray, y - .45, ray * 2, .9)
        ctx.fillRect(x - .45, y - ray, .9, ray * 2)
      }
      ctx.globalAlpha = alpha
      ctx.fillStyle = spark.glint ? core : tint
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fill()
    }
    if (path.length > 1) {
      const head = path.at(-1)
      ctx.globalAlpha = (light ? .55 : 1) * (1 - (now - head.time) / life)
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
