// Run against a locally served Jekyll build.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')

async function check(page) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/unreal/frame-lifecycle/')
  const text = selector => page.locator(selector).innerText()
  const set = (id, value) => page.locator('#'+id).evaluate((el, v) => {
    el.value = v
    el.dispatchEvent(new Event('input', {bubbles:true}))
  }, value)
  assert.equal(await page.locator('.lab').count(), 8, 'Expected eight working experiments')
  const resolutions = () => page.locator('#resolutionStats b').allTextContents()
  assert.deepEqual(await resolutions(), ['1920 × 1080','2560 × 1440','3840 × 2160'])
  assert.match(await text('#scaleReport'),/75%.*66.67%/)
  await set('sceneHeight',800)
  assert.deepEqual(await resolutions(),['1422 × 800','2560 × 1440','3840 × 2160'])
  assert.match(await text('#scaleReport'),/55.56%/)
  await page.locator('#upscale [data-mode="direct"]').click()
  assert.deepEqual(await resolutions(),['1920 × 1080','3840 × 2160','3840 × 2160'])
  assert.match(await text('#scaleReport'),/跳过.*二次/)
  assert.match(await text('#scaleReport'),/2.25/)
  assert.match(await text('#sampleWeights'),/37.5%.*12.5%.*37.5%.*12.5%/s)
  assert.match(await text('#pixelReport'),/0.425/)
  const patch=page.locator('#pixelGrid')
  await patch.scrollIntoViewIfNeeded()
  const rect=await patch.boundingBox()
  await page.mouse.move(rect.x+rect.width*.25,rect.y+rect.height*.5)
  await page.mouse.down()
  await page.mouse.move(rect.x+rect.width*.75,rect.y+rect.height*.25)
  await page.mouse.up()
  assert.equal(await page.inputValue('#pixelX'),'75')
  assert.equal(await page.inputValue('#pixelY'),'25')
  assert.equal(await text('#combinedValue'),'0.588')
  for (const [x,y,v] of [[0,0,0.2],[100,0,0.6],[0,100,0.4],[100,100,1],[50,50,0.55]]) {
    await set('pixelX',x)
    await set('pixelY',y)
    assert.equal(Number(await text('#combinedValue')),v)
  }
  const frames = selector => page.locator(selector+' .slot b').allTextContents()
  for (const [hz, ms, two, three] of [
    [50,21,'01122334','01234567'], [60,17,'01122334','01234567'],
    [100,10,'12345678','12345678'], [60,8,'12345678','12345678']
  ]) {
    await set('refresh',hz)
    await set('renderMs',ms)
    for (const [selector, ids] of [['#double',two],['#triple',three]]) {
      assert.deepEqual(await frames(selector), [...ids].map(id=>'F'+id))
    }
  }
  assert.match(await text('#swap .live'), /排队|等候/)
  assert.match(await text('#pipeline .live'), /31 ms/)
  assert.match(await text('#pipeline .live'), /83.33/)
  assert.match(await text('#pipeline .live'), /GPU 前等 16 ms/)
  assert.doesNotMatch(await text('#pipeline .live'), /GT 前等/)
  assert.match(await text('#stageStats'), /47 ms/)
  await set('gpuMs',6)
  assert.match(await text('#pipeline .live'), /GT/)
  assert.match(await text('#pipeline .live'), /125 FPS/)
  assert.doesNotMatch(await text('#pipeline .live'), /前等/)
  await set('rtMs',14)
  assert.match(await text('#pipeline .live'), /RT 前等 24 ms/)
  assert.match(await text('#stageStats'), /56 ms/)
  await set('sampleAt',24)
  assert.match(await text('#sample .live'), /错过.*输入|未采到/)
  await set('sampleAt',31)
  assert.match(await text('#sample .live'), /40 ms/)
  await set('workMs',10)
  assert.match(await text('#sample .live'), /60 ms/)
  await set('scanRow',75)
  assert.match(await text('#sampleStats'), /75 ms/)
  assert.match(await text('#motion .live'), /800.*1200/)
  await set('displaySwing',2)
  assert.match(await text('#motion .live'), /1000.*1000/)
  await set('displaySwing',-2)
  assert.match(await text('#motion .live'), /666.66|666.67/)
  assert.match(await text('#says'), /2 ms/)
  await set('stop',27)
  assert.match(await text('#says'), /恰好/)
  await set('stop',28)
  assert.match(await text('#says'), /40 ms/)
  await set('stop',65)
  assert.match(await text('#stats'), /4 次/)
  await page.locator('#lab1 [data-case="exercise"]').click()
  assert.match(await text('#says'), /55 ms/)
  await set('reserve',2)
  assert.match(await text('#says'), /38.33/)
  for (const [v,mode] of [[40,'吸收'],[70,'吸收'],[71,'缓解'],[90,'缓解'],[100,'缓解'],[101,'直通'],[120,'直通']]) {
    await set('peak',v)
    assert.equal(await text('#dvalues div:first-child b'),mode)
  }
  await page.locator('[data-set="90"]').click()
  await set('round',2)
  assert.match(await text('#windowDetail'), /24 ms.*21.8 ms/s)
  await set('round',6)
  assert.match(await text('#windowDetail'), /14.991/)
  await page.locator('[data-set="120"]').click()
  await set('round',1)
  assert.match(await text('#windowDetail'), /直通/)
  assert.equal(await page.locator('#windowCells span').count(),10)
  await page.locator('[data-set="40"]').click()
  await page.locator('#dtplot').evaluate(el => {
    const {x,y}=new DOMPoint(79.6,80).matrixTransform(el.getScreenCTM())
    el.dispatchEvent(new MouseEvent('click',{clientX:x,clientY:y}))
  })
  assert.equal(await page.inputValue('#round'),'2')
  assert.match(await text('#windowCells span:last-child'), /21$/)
  const deviation=await page.evaluate(()=>{
    let worst=0
    for (let h=20;h<=155;h++) for (let n=0;n<=9;n++) {
      let diff=0
      for (const v of filterSamples(h,n)) {
        diff+=v.x-v.y
        worst=Math.max(worst,Math.abs(v.total-1000/6-diff))
      }
    }
    return worst
  })
  assert.ok(deviation < 1e-8,'Time must be conserved across all 24 rounds')
  assert.match(await text('#queues .live'), /19 ms/)
  await set('aoMs',3)
  assert.match(await text('#queues .live'), /15 ms/)
  await set('baseMs',1)
  assert.match(await text('#queues .live'), /14 ms/)
  await set('aoMs',1)
  assert.match(await text('#queues .live'), /同时/)
  assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('a[href^="#"]')).filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)),[])
  const figures = page.locator('figure img')
  assert.ok(await figures.count() >= 27)
  const flow=await page.locator('#renderPath img').getAttribute('src')
  const diagram=decodeURIComponent(flow.split(',')[1])
  for(const pass of ['Geometry','DoF','TSR','Motion Blur','Bloom','Tonemap','Upscale','UI','Back Buffer']) {
    assert.ok(diagram.includes(pass),'Missing stage '+pass)
  }
  await figures.evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
  await page.locator('figure button').nth(1).click()
  await page.locator('#pop[open]').waitFor()
  await page.keyboard.press('Escape')
  for (const width of [1366,768,375,320]) {
    await page.setViewportSize({width,height:800})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'overflow '+width)
  }
  await page.selectOption('#pick','#lab2')
  await page.waitForURL('**/#lab2')
  assert.deepEqual(errors,[])
}

;(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined})
  try {
    const page=await browser.newPage({baseURL:process.env.BLOG_URL || 'http://127.0.0.1:4107'})
    page.setDefaultTimeout(3500)
    await check(page)
    console.log('Frame lifecycle diagrams, navigation and experiments passed')
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
