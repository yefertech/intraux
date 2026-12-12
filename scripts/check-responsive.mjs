import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const origin='http://127.0.0.1:4173'
const output='test-results/responsive'
await mkdir(output,{recursive:true})
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'],{stdio:'inherit'})
let browser
try {
  for(let i=0;i<60;i++){
    try { if((await fetch(origin)).ok) break } catch {}
    if(i===59) throw new Error('Vite preview did not start')
    await new Promise(r=>setTimeout(r,500))
  }
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  for(const [width,height] of [[1440,900],[768,1024],[390,844],[320,720]]){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<521,hasTouch:width<851})
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    async function verify(label){
      await page.evaluate(()=>document.fonts.ready)
      await page.locator('canvas').waitFor({state:'visible',timeout:30000})
      await page.waitForTimeout(650)
      const metrics=await page.evaluate(()=>{
        const canvas=document.querySelector('canvas')
        const title=document.querySelector('h1')
        return {viewport:innerWidth,document:document.documentElement.scrollWidth,canvas:canvas?.getBoundingClientRect().width,face:[...document.fonts].some(f=>f.family.includes('Google Sans Variable')&&f.status==='loaded'),title:title&&getComputedStyle(title).fontFamily}
      })
      assert.ok(metrics.document<=metrics.viewport+1,`${label} overflows: ${JSON.stringify(metrics)}`)
      assert.ok(metrics.canvas>200,`${label} canvas too small`)
      assert.ok(metrics.face&&metrics.title.includes('Google Sans Variable'),`${label} font not loaded`)
      assert.equal(await page.locator('.scene-error').count(),0)
      assert.deepEqual(errors,[])
      console.log(label,JSON.stringify(metrics))
    }
    await page.goto(origin,{waitUntil:'networkidle'})
    await verify(`${width} home`)
    await page.screenshot({path:`${output}/${width}-home.png`,fullPage:true})
    await page.getByRole('button',{name:/Despiece/}).click()
    assert.equal(await page.locator('#preview-spread').inputValue(),'100')
    await page.getByRole('button',{name:/Ensamblada/}).click()
    assert.equal(await page.locator('#preview-spread').inputValue(),'0')
    await page.getByRole('link',{name:/Abrir la experiencia/}).click()
    await page.waitForURL('**/experience/camera')
    await verify(`${width} lab`)
    await page.screenshot({path:`${output}/${width}-lab.png`,fullPage:true})
    await page.getByRole('button',{name:/Desensamblar/}).click()
    assert.equal(await page.locator('#assembly').inputValue(),'100')
    await page.getByRole('button',{name:/Sensor CMOS/}).click()
    assert.equal(await page.getByRole('button',{name:/Sensor CMOS/}).getAttribute('aria-pressed'),'true')
    await page.getByRole('button',{name:/Óptica/}).filter({has:page.locator('svg')}).last().click()
    await page.locator('#aperture').selectOption('8')
    assert.equal(await page.locator('.optics-value').textContent(),'f/8')
    await verify(`${width} optics`)
    await context.close()
  }
} finally {
  await browser?.close()
  server.kill()
}
