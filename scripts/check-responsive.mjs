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
  for(const [width,height] of [[1440,900],[1366,650],[1024,600],[768,1024],[390,844],[320,720]]){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<521,hasTouch:width<851})
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('browser:',m.text())})
    const fontResponses=[]
    page.on('response',r=>{if(r.url().endsWith('/fonts/google-sans-latin.woff2'))fontResponses.push(r.status())})
    async function verify(label){
      await page.evaluate(()=>document.fonts.ready)
      await page.locator('canvas').waitFor({state:'visible',timeout:30000})
      await page.waitForTimeout(650)
      const metrics=await page.evaluate(()=>{
        const canvas=document.querySelector('canvas')
        const title=document.querySelector('h1')
        return {viewport:innerWidth,document:document.documentElement.scrollWidth,canvas:canvas?.getBoundingClientRect().width,face:[...document.fonts].some(f=>f.family.includes('Google Sans')&&f.status==='loaded'),title:title&&getComputedStyle(title).fontFamily}
      })
      assert.ok(metrics.document<=metrics.viewport+1,`${label} overflows: ${JSON.stringify(metrics)}`)
      assert.ok(metrics.canvas>200,`${label} canvas too small`)
      assert.ok(metrics.face&&metrics.title.includes('Google Sans'),`${label} font not loaded`)
      assert.ok(fontResponses.some(s=>s===200||s===304),label+' local font request missing')
      assert.equal(await page.locator('.scene-error').filter({visible:true}).count(),0,label+' WebGL fallback: '+await page.locator('.scene-error').allTextContents()+' errors: '+errors.join('; '))
      assert.deepEqual(errors,[])
      console.log(label,JSON.stringify(metrics))
    }
    async function verifyWorkbench(){
      if(width<851)return
      const layout=await page.evaluate(()=>{
        const rect=selector=>document.querySelector(selector).getBoundingClientRect()
        const controls=rect('.lab-controls'),tray=rect('.parts-panel'),view=rect('.viewport')
        const parts=[...document.querySelectorAll('.part')].map(el=>el.getBoundingClientRect())
        return {height:innerHeight,document:document.documentElement.scrollHeight,bottom:controls.bottom,trayBottom:tray.bottom,viewHeight:view.height,partsVisible:parts.every(p=>p.left>=0&&p.right<=innerWidth+1&&p.top>=0&&p.bottom<=innerHeight+1)}
      })
      assert.ok(layout.document<=layout.height+1,JSON.stringify(layout))
      assert.ok(layout.bottom<=layout.height+1&&layout.trayBottom<=layout.height+1,JSON.stringify(layout))
      assert.ok(layout.viewHeight>=200&&layout.partsVisible,JSON.stringify(layout))
    }
    await page.goto(origin,{waitUntil:'networkidle'})
    await page.screenshot({path:`${output}/${width}-home.png`,fullPage:true})
    await verify(`${width} home`)
    const preview=page.locator('.entry-art img')
    await preview.waitFor({state:'visible'})
    await page.waitForFunction(()=>document.querySelector('.entry-art img')?.getAttribute('data-preview')==='render',null,{timeout:15000})
    assert.match(await preview.getAttribute('src'),/^data:image\/(webp|png);base64,/)
    assert.equal(await page.locator('canvas').count(),1,'El catálogo no debe crear un segundo visor')
    await page.screenshot({path:`${output}/${width}-home.png`,fullPage:true})
    await page.getByRole('button',{name:/Despiece/}).click()
    assert.equal(await page.locator('#preview-spread').inputValue(),'100')
    await page.getByRole('button',{name:/Ensamblada/}).click()
    assert.equal(await page.locator('#preview-spread').inputValue(),'0')
    await page.getByRole('link',{name:/Abrir la experiencia/}).click()
    await page.waitForURL('**/experience/camera')
    await page.screenshot({path:`${output}/${width}-lab.png`,fullPage:true})
    await verify(`${width} lab`)
    await verifyWorkbench()
    await page.screenshot({path:`${output}/${width}-lab.png`,fullPage:true})
    await page.getByRole('button',{name:/Desensamblar/}).click()
    assert.equal(await page.locator('#assembly').inputValue(),'100')
    await page.getByRole('button',{name:/Sensor CMOS/}).click()
    assert.equal(await page.getByRole('button',{name:/Sensor CMOS/}).getAttribute('aria-pressed'),'true')
    await page.getByRole('button',{name:'Mecanismo',exact:true}).click()
    await page.getByText('Cómo funciona',{exact:true}).waitFor({state:'visible'})
    await page.getByRole('button',{name:'En práctica',exact:true}).click()
    await page.getByText('Ejemplo fotográfico',{exact:true}).waitFor({state:'visible'})
    await verifyWorkbench()
    await page.getByRole('button',{name:'Óptica',exact:true}).click()
    await page.locator('#aperture').selectOption('8')
    assert.equal(await page.locator('.optics-value').textContent(),'f/8')
    await verify(`${width} optics`)
    await verifyWorkbench()
    await context.close()
  }
} finally {
  await browser?.close()
  server.kill()
}
