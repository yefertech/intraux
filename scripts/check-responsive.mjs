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
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',isMobile:width<521,hasTouch:width<851})
    const page=await context.newPage()
    page.setDefaultTimeout(60000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('browser:',m.text())})
    const fontResponses=[]
    page.on('response',r=>{if(r.url().endsWith('/fonts/google-sans-latin.woff2'))fontResponses.push(r.status())})
    async function screenshot(name){
      try{await page.screenshot({path:`${output}/${width}-${name}.png`,fullPage:true,timeout:20000})}catch(e){console.warn('Captura de diagnóstico no disponible:',e.message)}
    }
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
    await verify(`${width} home`)
    const preview=page.locator('.entry-art img')
    await preview.waitFor({state:'visible'})
    await page.waitForFunction(()=>document.querySelector('.entry-art img')?.getAttribute('data-preview')==='render',null,{timeout:60000})
    assert.match(await preview.getAttribute('src'),/^data:image\/(webp|png);base64,/)
    assert.equal(await page.locator('canvas').count(),1,'El catálogo no debe crear un segundo visor')
    await screenshot('home')
    await page.getByRole('button',{name:/Despiece/}).click()
    assert.equal(await page.locator('#preview-spread').inputValue(),'100')
    await page.getByRole('button',{name:/Ensamblada/}).click()
    assert.equal(await page.locator('#preview-spread').inputValue(),'0')
    await page.getByRole('link',{name:/Abrir la experiencia/}).click()
    await page.waitForURL('**/experience/camera')
    await verify(`${width} lab`)
    await verifyWorkbench()
    await screenshot('lab')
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
    await page.getByRole('button',{name:'Probar',exact:true}).click()
    await page.getByRole('region',{name:'Simulador fotográfico'}).waitFor({state:'visible'})
    await page.getByRole('button',{name:'Escenario',exact:true}).click()
    await page.getByRole('button',{name:'Playa',exact:true}).click()
    if(width===1440){
      await page.getByRole('button',{name:'Guía paso a paso'}).click()
      const guide=page.getByRole('dialog',{name:'Guía fotográfica'})
      await guide.getByText('Modo de exposición',{exact:true}).waitFor()
      await guide.getByRole('button',{name:'Aplicar este ajuste'}).click()
      await guide.getByRole('button',{name:'Siguiente'}).click()
      await guide.getByText('El objetivo',{exact:true}).waitFor()
      await guide.getByRole('button',{name:'Cerrar guía'}).click()
      await page.getByRole('button',{name:'Abrir menú en visor'}).click()
      const frame=await page.locator('.finder-menu-touch .finder-frame').boundingBox()
      assert.ok(frame)
      await page.mouse.click(frame.x+frame.width*.31,frame.y+frame.height*.20)
      await page.locator('.sim-menu-tabs button').filter({hasText:'Exposición'}).getAttribute('aria-pressed').then(v=>assert.equal(v,'true'))
      await page.mouse.click(frame.x+frame.width*.5,frame.y+frame.height*.68)
      await page.mouse.click(frame.x+frame.width*.2,frame.y+frame.height*.96)
      await page.getByRole('button',{name:'Guía paso a paso'}).waitFor()
    }
    if(width===1440){
      await page.getByRole('button',{name:'Mostrar histograma'}).click()
      await page.getByRole('region',{name:'Histograma en directo'}).waitFor()
      await page.getByRole('button',{name:'Mostrar histograma'}).click()
    }
    await page.getByRole('button',{name:'Objetivo',exact:true}).click()
    await page.getByRole('button',{name:'24–70 mm f/2.8',exact:true}).click()
    await page.getByLabel('Distancia focal',{exact:true}).fill('70')
    await page.getByRole('button',{name:'ISO',exact:true}).click()
    await page.getByRole('button',{name:'ISO 400',exact:true}).click()
    await page.getByRole('button',{name:'P · Programa automático',exact:true}).click()
    // Compara el visor real (sin HUD) con el PNG; detecta una conversión
    // gamma duplicada incluso si ambas imágenes tienen las dimensiones correctas.
    let liveReference
    if(width===1440){
      const frame=await page.locator('.finder-frame').boundingBox()
      assert.ok(frame)
      const hide=await page.addStyleTag({content:'.finder-interaction,.sim-position,.sim-movement,.sim-notice,.shutter-flash{visibility:hidden!important}'})
      try{
        const clip={x:Math.ceil(frame.x)+2,y:Math.ceil(frame.y)+2,width:Math.floor(frame.width)-4,height:Math.floor(frame.height)-4}
        liveReference='data:image/png;base64,'+(await page.screenshot({clip,timeout:60000})).toString('base64')
      }finally{await hide.evaluate(el=>el.remove())}
    }
    await page.getByRole('button',{name:'Disparar fotografía'}).click()
    await page.waitForFunction(()=>document.querySelector('.sim-shutter')?.textContent?.includes('Disparar'),null,{timeout:60000})
    await page.getByRole('button',{name:'Galería',exact:true}).click()
    await page.locator('.sim-review').waitFor({state:'visible'})
    assert.match(await page.locator('.sim-review').getAttribute('src'),/^data:image\/png;base64,/)
    const imageStats=await page.locator('.sim-review').evaluate(async img=>{
      await img.decode();const c=document.createElement('canvas');c.width=16;c.height=16
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0,16,16)
      const data=ctx.getImageData(0,0,16,16).data
      const colors=new Set();for(let i=0;i<data.length;i+=4)colors.add(data[i]+','+data[i+1]+','+data[i+2])
      return {width:img.naturalWidth,height:img.naturalHeight,colors:colors.size}
    })
    assert.ok(imageStats.width===960&&imageStats.height===640&&imageStats.colors>8,JSON.stringify(imageStats))
    if(liveReference){
      const fidelity=await page.locator('.sim-review').evaluate(async (img,reference)=>{
        const source=new Image();source.src=reference
        await Promise.all([source.decode(),img.decode()])
        const canvas=document.createElement('canvas');canvas.width=48;canvas.height=32
        const ctx=canvas.getContext('2d')
        ctx.drawImage(source,0,0,48,32);const a=ctx.getImageData(0,0,48,32).data
        ctx.clearRect(0,0,48,32);ctx.drawImage(img,0,0,48,32);const b=ctx.getImageData(0,0,48,32).data
        const diffs=[];let signed=0
        for(let y=2;y<30;y++)for(let x=2;x<46;x++){
          const i=(y*48+x)*4
          let d=0;for(let k=0;k<3;k++){d+=Math.abs(a[i+k]-b[i+k]);signed+=b[i+k]-a[i+k]}
          diffs.push(d/3)
        }
        diffs.sort((a,b)=>a-b)
        return {median:diffs[Math.floor(diffs.length/2)],brightnessDelta:signed/(diffs.length*3)}
      },liveReference)
      assert.ok(fidelity.median<10&&Math.abs(fidelity.brightnessDelta)<10,'El PNG no conserva los colores del visor: '+JSON.stringify(fidelity))
      console.log('Fidelidad visor/PNG',JSON.stringify(fidelity))
    }
    if(width===1440){
      await page.getByRole('region',{name:'Histograma de fotografía'}).waitFor()
      await page.getByRole('button',{name:'Fijar como referencia'}).click()
      const beforeImage=await page.locator('.sim-review').getAttribute('src')
      await page.getByRole('button',{name:'Captura',exact:true}).click()
      await page.getByRole('button',{name:'Cámara',exact:true}).click()
      const bounds=await page.locator('.sim-canvas').boundingBox()
      assert.ok(bounds)
      const heading=await page.locator('.sim-position').getAttribute('data-heading')
      await page.mouse.move(bounds.x+bounds.width*.48,bounds.y+bounds.height*.43)
      await page.mouse.down()
      await page.mouse.move(bounds.x+bounds.width*.48+160,bounds.y+bounds.height*.43+20,{steps:10})
      await page.mouse.up()
      assert.notEqual(await page.locator('.sim-position').getAttribute('data-heading'),heading)
      await page.getByRole('button',{name:'Avanzar',exact:true}).click()
      await page.getByRole('button',{name:'Disparar fotografía'}).click()
      await page.waitForFunction(()=>document.querySelector('.sim-shutter')?.textContent?.includes('Disparar'),null,{timeout:60000})
      await page.getByRole('button',{name:'Galería',exact:true}).click()
      await page.locator('.sim-review').waitFor({state:'visible'})
      assert.equal(await page.locator('.sim-filmstrip button').count(),2)
      await page.getByRole('region',{name:'Comparación de fotografías'}).waitFor()
      await page.getByRole('button',{name:'Cerrar comparación'}).click()
      const difference=await page.locator('.sim-review').evaluate(async (img,previous)=>{
        const old=new Image();old.src=previous;await Promise.all([old.decode(),img.decode()])
        const c=document.createElement('canvas');c.width=24;c.height=16
        const ctx=c.getContext('2d')
        ctx.drawImage(old,0,0,24,16);const a=ctx.getImageData(0,0,24,16).data
        ctx.clearRect(0,0,24,16);ctx.drawImage(img,0,0,24,16);const b=ctx.getImageData(0,0,24,16).data
        let sum=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)sum+=Math.abs(a[i+k]-b[i+k])
        return sum/(24*16*3)
      },beforeImage)
      assert.ok(difference>2,'La fotografía no cambió después de orientar y desplazar la cámara: '+difference)
    }
    await page.getByRole('button',{name:'Menú',exact:true}).click()
    await page.locator('.sim-menu-tabs').getByRole('button',{name:'Captura',exact:true}).click()
    await page.getByRole('button',{name:'Temporizador',exact:true}).click()
    await page.getByRole('button',{name:'2 segundos',exact:true}).click()
    await page.getByRole('button',{name:'Apagar cámara',exact:true}).click()
    assert.equal(await page.getByRole('button',{name:'Disparar fotografía'}).isDisabled(),true)
    await page.getByRole('button',{name:'Encender cámara',exact:true}).click()
    await page.getByRole('button',{name:'Cámara',exact:true}).click()
    await page.getByRole('button',{name:'Escenario',exact:true}).click()
    await page.getByRole('button',{name:'Luna y estrellas',exact:true}).click()
    assert.equal(await page.locator('.sim-panel select').count(),0)
    const poseBefore=await page.locator('.sim-position').getAttribute('data-position')
    await page.getByRole('button',{name:'Avanzar',exact:true}).click()
    const poseAfter=await page.locator('.sim-position').getAttribute('data-position')
    assert.notEqual(poseBefore,poseAfter)
    await page.getByRole('button',{name:'Observar lado izquierdo',exact:true}).click()
    assert.equal(await page.locator('.sim-position').getAttribute('data-position'),poseAfter)
    if(width===1440){
      const stage=await page.locator('.sim-canvas').boundingBox()
      const heading=await page.locator('.sim-position').getAttribute('data-heading')
      await page.mouse.move(stage.x+stage.width*.48,stage.y+stage.height*.48)
      await page.mouse.down();await page.mouse.move(stage.x+stage.width*.48+100,stage.y+stage.height*.48+30,{steps:8});await page.mouse.up()
      assert.notEqual(await page.locator('.sim-position').getAttribute('data-heading'),heading)
    }
    await screenshot('simulator')
    if(width>=851){
      const fit=await page.evaluate(()=>({height:innerHeight,document:document.documentElement.scrollHeight,bottom:document.querySelector('.sim-controls').getBoundingClientRect().bottom}))
      assert.ok(fit.document<=fit.height+1&&fit.bottom<=fit.height+1,JSON.stringify(fit))
    }
    await page.getByRole('button',{name:'Explorar',exact:true}).click()
    await page.getByRole('heading',{name:'Exploración libre'}).waitFor({state:'visible'})
    await context.close()
  }
} finally {
  await browser?.close()
  server.kill()
}
