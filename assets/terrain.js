// Sample a terrain in horizontal strips. Nearer strips mask the grid behind them.
(() => {
  const canvas = document.getElementById('terrain')
  const ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const { sin, cos, exp } = Math
  const bell = x => exp(-x * x)
  let xShift = 0, yShift = 0, aimX = 0, aimY = 0, frame

  function draw() {
    const scale = Math.min(devicePixelRatio, 2)
    const w = canvas.clientWidth, h = canvas.clientHeight
    canvas.width = w * scale
    canvas.height = h * scale
    ctx.scale(canvas.width / 1000, canvas.height / 400)
    const light = document.documentElement.dataset.theme === 'light'
    const ink = light ? '0,128,115' : '79,247,197'
    const base = light ? '#f5faf9' : '#090f12'
    const color = alpha => 'rgba(' + ink + ',' + alpha + ')'
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 1000, 400)
    ctx.fillStyle = color(.32)
    for (let x = 0; x < 1000; x += 20) {
      for (let y = 0; y < 400; y += 20) ctx.fillRect(x,y,1.4,1.4)
    }
    ctx.strokeStyle = color(.5)
    ctx.lineWidth = 1
    for (const [x,y] of [[200,180],[360,100],[540,60],[800,120],[940,40],[860,240]]) {
      ctx.beginPath()
      ctx.moveTo(x-5,y); ctx.lineTo(x+5,y)
      ctx.moveTo(x,y-5); ctx.lineTo(x,y+5)
      ctx.stroke()
    }
    let previous = []
    for (let row = 0; row <= 76; row++) {
      const z = row / 76
      const points = []
      for (let i = -75; i <= 75; i++) {
        const u = 500 + i * 9
        const x = 500 + (u-500) * (.85 + z*.45) + (z-.5)*125 + xShift*(z-.65)
        const ridge = (center, width, depth, height, spread) =>
          height * bell((u-center) / width) * bell((z-depth) / spread)
        const mountain = ridge(625,144,.34,204,.18) + ridge(348,126,.42,126,.17)
          + ridge(896,151,.54,152,.22) + ridge(495,170,.77,95,.16)
          + ridge(110,105,.7,54,.27)
        const folds = 18*sin(u/74+z*9) + 9*sin(u/37-z*7) + 5*cos(u/19+z*11)
        const y = 221 + z*206 - mountain - folds*(.35+mountain/156) + yShift*(.5-z)
        points.push([x,y])
      }
      ctx.beginPath()
      for (const [x,y] of points) ctx.lineTo(x,y)
      ctx.lineTo(1500,550)
      ctx.lineTo(-500,550)
      ctx.fillStyle = base
      ctx.fill()
      ctx.strokeStyle = color(.2 + .48*sin(z*3))
      ctx.lineWidth = .94
      ctx.stroke()
      ctx.beginPath()
      if (previous.length) points.forEach(([x,y],i) => {
        ctx.moveTo(x,y)
        ctx.lineTo(...previous[i])
      })
      ctx.strokeStyle = color(.22 + .19*sin(z*3))
      ctx.stroke()
      points.forEach(([x,y],i) => {
        if ((row*31+i*13)%79 > 2) return
        ctx.fillStyle = color(.96)
        ctx.fillRect(x-1.2,y-1.2,2.4,2.4)
      })
      previous = points
    }
  }
  function move() {
    frame = 0
    xShift += (aimX-xShift)*.14
    yShift += (aimY-yShift)*.14
    draw()
    if (Math.abs(xShift-aimX)+Math.abs(yShift-aimY) > .25) frame = requestAnimationFrame(move)
  }
  function aim(x, y) {
    if (reduce.matches) return
    aimX = x
    aimY = y
    if (!frame) frame = requestAnimationFrame(move)
  }
  canvas.parentElement.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return
    const rect = canvas.getBoundingClientRect()
    aim(((event.clientX-rect.left)/rect.width-.5)*78, (event.clientY-rect.top-rect.height/2)*.18)
  })
  canvas.parentElement.addEventListener('pointerleave', () => aim(0,0))
  new ResizeObserver(draw).observe(canvas)
  new MutationObserver(draw).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']})
})()
