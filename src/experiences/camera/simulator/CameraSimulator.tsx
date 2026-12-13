import { useEffect, useRef, useState } from 'react'
import type { ReactNode, PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { Aperture, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Box, Camera, ChevronLeft, ChevronRight, Download, Focus, Grid2X2, Image, Layers, Menu, Power, RotateCcw, Trash2, X } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { Scene } from '../../../engine/rendering/Scene'
import { LiveCapture, initialPose } from './LiveCapture'
import type { FocusRequest, Pose, ScreenMode } from './LiveCapture'
import { apertures, changeLens, cycleValue, defaultSettings, isoValues, lenses, resolveExposure, scenarios, shutterLabel, shutterSpeeds } from './photography'
import type { ExposureMode, LensId, SceneId, Settings } from './photography'
import type { PhysicalCameraActions } from '../CameraModel'
import { InstrumentIcon } from './InstrumentIcons'
import type { Glyph } from './InstrumentIcons'
import { InstrumentPicker } from './InstrumentPicker'
import { firmwarePages, screenHit } from './Firmware'
import { applyRecipe, recipesFor, recipeSteps } from './presets'
import type { Recipe, GuideStep } from './presets'
import { SceneGuide } from './SceneGuide'
import { PhotoAnalysisPanel } from './PhotoAnalysisPanel'
import { relativeExposure } from './photoAnalysis'
import type { PhotoAnalysis } from './photoAnalysis'
import type { MenuPage } from './Firmware'
import './simulator.css'

type StudyMode='explore'|'anatomy'|'optics'
interface Photo {id:number;image:string;scene:string;focal:number;aperture:number;shutter:number;iso:number;whiteBalance:number;focus:number;mode:ExposureMode;analysis:PhotoAnalysis}
// Conserva los ajustes y fotografías al volver a los otros modos del laboratorio.
let sessionSettings:Settings=applyRecipe(defaultSettings,recipesFor('sunset')[0])
let sessionRecipe='golden'
let sessionPhotos:Photo[]=[]
let sessionScene:SceneId='sunset'
let sessionPose:Pose={...initialPose}
let sessionHistogram=false
let sessionReference:number|null=null
const exposureModes:ExposureMode[]=['M','A','S','P']
const modeNames:Record<ExposureMode,string>={M:'Manual',A:'Prioridad de apertura',S:'Prioridad de obturación',P:'Programa automático'}
const menuPages=firmwarePages.map(p=>p.id)
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))

function Parameter({label,value,children}:{label:string;value?:string;children:ReactNode}){
  return <label className="sim-param"><span>{label}{value&&<strong>{value}</strong>}</span>{children}</label>
}
function beep(){
  try{const ctx=new AudioContext();const oscillator=ctx.createOscillator();const gain=ctx.createGain();oscillator.type='triangle';oscillator.frequency.setValueAtTime(680,ctx.currentTime);gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.09);oscillator.connect(gain).connect(ctx.destination);oscillator.start();oscillator.stop(ctx.currentTime+.1);oscillator.onended=()=>{void ctx.close()}}catch{/* El sonido es opcional. */}
}
export function CameraSimulator({brand,onExit}:{brand:ReactNode;onExit:(mode:StudyMode)=>void}){
  const reduced=useReducedMotion()
  const [settings,setSettings]=useState<Settings>(()=>({...sessionSettings}))
  const [scenario,setScenario]=useState<SceneId>(sessionScene)
  const [recipeId,setRecipeId]=useState(sessionRecipe)
  const [guideIndex,setGuideIndex]=useState<number|null>(null)
  const [pose,setPose]=useState<Pose>(()=>({...sessionPose}))
  const [view,setView]=useState<'finder'|'body'>('finder')
  const [powered,setPowered]=useState(true)
  const [screenMode,setScreenMode]=useState<ScreenMode>('live')
  const [menuPage,setMenuPage]=useState<MenuPage>('capture')
  const [menuSelection,setMenuSelection]=useState(0)
  const [observerAngle,setObserverAngle]=useState(0)
  const bodyClickBlocked=useRef(0)
  const [dialTarget,setDialTarget]=useState<'aperture'|'shutter'|'iso'>('aperture')
  const [dialAngle,setDialAngle]=useState(0)
  const [photos,setPhotos]=useState<Photo[]>(()=>sessionPhotos)
  const [reviewId,setReviewId]=useState<number|null>(sessionPhotos[0]?.id??null)
  const [captureId,setCaptureId]=useState(0)
  const [focusRequest,setFocusRequest]=useState<FocusRequest|null>(null)
  const [focusPoint,setFocusPoint]=useState<{x:number;y:number}|null>(null)
  const [countdown,setCountdown]=useState(0)
  const [busy,setBusy]=useState(false)
  const [pressed,setPressed]=useState(false)
  const [notice,setNotice]=useState('')
  const [histogram,setHistogram]=useState(sessionHistogram)
  const [analysis,setAnalysis]=useState<PhotoAnalysis|null>(null)
  const [referenceId,setReferenceId]=useState<number|null>(sessionReference)
  const captureLock=useRef(false)
  const timer=useRef<ReturnType<typeof setInterval>|null>(null)
  const feedbackTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const shutterTimer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const drag=useRef<{x:number;y:number;distance:number}|null>(null)
  const focusId=useRef(0)
  const photoId=useRef(Math.max(0,...sessionPhotos.map(p=>p.id)))
  useEffect(()=>{sessionSettings=settings;sessionPhotos=photos;sessionScene=scenario;sessionRecipe=recipeId;sessionPose=pose;sessionHistogram=histogram;sessionReference=referenceId},[settings,photos,scenario,recipeId,pose,histogram,referenceId])
  const sceneInfo=scenarios.find(s=>s.id===scenario)??scenarios[0]
  const sceneRecipes=recipesFor(scenario)
  const recipe=sceneRecipes.find(p=>p.id===recipeId)??sceneRecipes[0]
  const steps=recipeSteps(recipe)
  const recipeActive=Object.entries(recipe.settings).every(([key,value])=>settings[key as keyof Settings]===value)
  const lens=lenses.find(l=>l.id===settings.lens)??lenses[1]
  const exposure=resolveExposure(settings,sceneInfo.ev)
  const review=photos.find(p=>p.id===reviewId)??photos[0]
  const reviewIndex=review?photos.findIndex(p=>p.id===review.id):-1
  const reference=photos.find(p=>p.id===referenceId)
  const comparison=reference&&review&&reference.id!==review.id?relativeExposure(reference,review):null

  function patch(next:Partial<Settings>){setSettings(s=>({...s,...next}))}
  function notify(text:string){
    setNotice(text)
    if(feedbackTimer.current)clearTimeout(feedbackTimer.current)
    feedbackTimer.current=setTimeout(()=>setNotice(''),2400)
  }
  function stopTimer(){
    if(timer.current){clearInterval(timer.current);timer.current=null}
    setCountdown(0)
  }
  useEffect(()=>()=>{if(timer.current)clearInterval(timer.current);if(feedbackTimer.current)clearTimeout(feedbackTimer.current);if(shutterTimer.current)clearTimeout(shutterTimer.current)},[])
  function focusAt(x=0,y=0){
    if(!powered||screenMode!=='live')return
    setFocusRequest({id:++focusId.current,x,y})
    setFocusPoint({x:(x+1)*50,y:(1-y)*50})
  }
  function focusResult(distance:number){patch({focus:Math.round(distance*10)/10,autofocus:true});notify('Enfoque · '+distance.toFixed(1)+' m')}
  function aimRecipe(p:Recipe){
    if(p.id==='moon')setPose(old=>({...old,yaw:Math.atan2(15,133),pitch:Math.atan2(24,Math.hypot(15,133))}))
    else if(p.id==='stars')setPose(old=>({...old,yaw:.1,pitch:.26}))
  }
  function applySelectedRecipe(p:Recipe){
    stopTimer();setRecipeId(p.id);setSettings(s=>applyRecipe(s,p));setFocusPoint(null);setFocusRequest(null);aimRecipe(p);notify('Preset aplicado · '+p.title)
  }
  function chooseScene(id:SceneId){
    stopTimer();setGuideIndex(null);setAnalysis(null);setScenario(id);setPose({...initialPose,pitch:id==='astro'?.26:0,yaw:id==='astro'?.1:0});setObserverAngle(0);setFocusPoint(null);setFocusRequest(null);setScreenMode('live')
    const next=recipesFor(id)[0];setRecipeId(next.id);setSettings(s=>applyRecipe(s,next));notify('Preset aplicado · '+next.title)
  }
  function startGuide(){if(!powered)return;stopTimer();setScreenMode('live');setView('finder');setGuideIndex(0)}
  function applyStep(step:GuideStep){
    if(!step.patch)return
    const next=step.patch
    setSettings(s=>{
      const base=next.lens?changeLens(s,next.lens):s
      return {...base,...next,...(next.aperture!==undefined||next.shutter!==undefined?{mode:'M' as const}:{} )}
    })
    if(next.focus!==undefined){setFocusRequest(null);setFocusPoint(null)}
    if(step.aim)aimRecipe(recipe)
    notify('Ajuste aplicado · '+step.value)
  }
  function move(forward:number,side:number,vertical=0){
    setPose(p=>({...p,x:clamp(p.x+Math.sin(p.yaw)*forward+Math.cos(p.yaw)*side,-18,18),z:clamp(p.z-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*side,-15,20),y:clamp(p.y+vertical,.65,5)}))
  }
  function pan(dx:number,dy:number){setPose(p=>({...p,yaw:p.yaw-dx*.004,pitch:clamp(p.pitch+dy*.004,-1.42,1.42)}))}
  function togglePower(){
    if(powered){setGuideIndex(null);stopTimer();captureLock.current=false;setBusy(false);setPressed(false);if(shutterTimer.current)clearTimeout(shutterTimer.current)}
    setPowered(!powered);setScreenMode('live');notify(powered?'Cámara apagada':'Cámara encendida')
  }
  function doCapture(){
    if(captureLock.current)return
    captureLock.current=true
    setCountdown(0);setPressed(true);setBusy(true);setCaptureId(n=>n+1)
    if(settings.sound)beep()
    if(shutterTimer.current)clearTimeout(shutterTimer.current)
    shutterTimer.current=setTimeout(()=>setPressed(false),160)
  }
  function requestCapture(){
    if(!powered||busy||captureLock.current)return
    if(countdown){stopTimer();notify('Temporizador cancelado');return}
    if(screenMode!=='live'){setScreenMode('live');return}
    if(photos.length>=12){notify('Memoria llena · elimina una foto de la galería');return}
    if(settings.timer){
      let remaining=settings.timer
      setCountdown(remaining)
      timer.current=setInterval(()=>{remaining--;setCountdown(remaining);if(remaining<=0){if(timer.current)clearInterval(timer.current);timer.current=null;doCapture()}},1000)
    }else doCapture()
  }
  function savePhoto(image:string,analysis:PhotoAnalysis){
    const photo={id:++photoId.current,image,scene:sceneInfo.name,focal:settings.focal,aperture:exposure.aperture,shutter:exposure.shutter,iso:settings.iso,whiteBalance:settings.whiteBalance,focus:settings.focus,mode:settings.mode,analysis}
    setPhotos(items=>items.length<12?[photo,...items]:items);setReviewId(photo.id);captureLock.current=false;setBusy(false);notify('Fotografía guardada')
  }
  function captureError(message:string){captureLock.current=false;setBusy(false);notify(message)}
  function toggleMenu(){if(powered){stopTimer();setGuideIndex(null);setMenuSelection(0);setScreenMode(s=>s==='menu'?'live':'menu')}}
  function togglePlayback(){if(powered){stopTimer();setGuideIndex(null);setScreenMode(s=>s==='playback'?'live':'playback')}}
  function nextReview(step:number){
    if(!photos.length)return
    setReviewId(photos[(Math.max(0,reviewIndex)+step+photos.length)%photos.length].id)
  }
  function removeReview(){
    if(!review)return
    if(referenceId===review.id)setReferenceId(null)
    const next=photos.filter(p=>p.id!==review.id);setPhotos(next);setReviewId(next[0]?.id??null);notify('Fotografía eliminada')
  }
  function downloadReview(){
    if(!review)return
    const a=document.createElement('a');a.href=review.image;a.download='IntraUX-M01-'+review.id+'.png';a.click()
  }
  function cycleMode(){if(powered){const mode=exposureModes[(exposureModes.indexOf(settings.mode)+1)%4];patch({mode});notify(mode+' · '+modeNames[mode])}}
  function turnDial(){
    if(!powered)return
    setDialAngle(a=>a+Math.PI/6)
    if(screenMode==='menu'){if(menuSelection===2){setMenuPage(p=>menuPages[(menuPages.indexOf(p)+1)%menuPages.length]);setMenuSelection(0)}else setMenuSelection(i=>i+1);return}
    if(screenMode==='playback'){nextReview(1);return}
    if(dialTarget==='iso'||settings.mode==='P')patch({iso:cycleValue(isoValues,settings.iso)})
    else if(settings.mode==='S'||(settings.mode==='M'&&dialTarget==='shutter'))patch({shutter:cycleValue(shutterSpeeds,settings.shutter)})
    else patch({aperture:cycleValue(apertures.filter(a=>a>=lens.aperture),settings.aperture)})
  }
  function activateMenuRow(page:MenuPage,index:number){
    if(!powered)return
    if(page==='capture'){
      if(index===0)cycleMode()
      else if(index===1)patch({timer:[0,2,5,10][([0,2,5,10].indexOf(settings.timer)+1)%4]})
      else setDialTarget(t=>({aperture:'shutter',shutter:'iso',iso:'aperture'} as const)[t])
    }else if(page==='exposure'){
      if(index===0){if(settings.mode==='S'||settings.mode==='P'){notify('La apertura es automática en este modo');return}patch({aperture:cycleValue(apertures.filter(v=>v>=lens.aperture),settings.aperture)})}
      else if(index===1){if(settings.mode==='A'||settings.mode==='P'){notify('La velocidad es automática en este modo');return}patch({shutter:cycleValue(shutterSpeeds,settings.shutter)})}
      else patch({iso:cycleValue(isoValues,settings.iso)})
    }else if(page==='optics'){
      if(index===0){const next=lenses[(lenses.findIndex(l=>l.id===settings.lens)+1)%lenses.length];setSettings(s=>changeLens(s,next.id))}
      else if(index===1){if(lens.min===lens.max){notify('Este objetivo tiene focal fija');return}patch({focal:settings.focal>=lens.max?lens.min:Math.min(lens.max,settings.focal+10)})}
      else patch({whiteBalance:cycleValue([2800,3400,4500,5500,6500,7500],settings.whiteBalance)})
    }else if(page==='display'){
      if(index===0)patch({grid:!settings.grid})
      else if(index===1)setView(v=>v==='body'?'finder':'body')
      else patch({autofocus:!settings.autofocus})
    }else if(index===0)patch({sound:!settings.sound})
    else if(index===1){setSettings({...defaultSettings});setDialTarget('aperture');notify('Ajustes restablecidos')}
    else setScreenMode('playback')
  }
  function confirm(){
    if(!powered)return
    if(screenMode==='menu')activateMenuRow(menuPage,menuSelection)
    else if(screenMode==='playback')setScreenMode('live')
    else focusAt()
  }
  function touchScreen(u:number,v:number){
    if(!powered)return
    const hit=screenHit(screenMode,u,v)
    if(!hit)return
    switch(hit.kind){
      case 'menu':toggleMenu();break
      case 'playback':togglePlayback();break
      case 'back':setScreenMode('live');break
      case 'previous':nextReview(-1);break
      case 'next':nextReview(1);break
      case 'confirm':confirm();break
      case 'tab':setMenuPage(hit.page);setMenuSelection(0);break
      case 'row':setMenuSelection(hit.index);activateMenuRow(menuPage,hit.index);break
      case 'focus':if(settings.autofocus)focusAt(hit.x,hit.y);break
    }
  }
  const rawActions:Omit<PhysicalCameraActions,'screen'>={
    shutter:requestCapture,mode:cycleMode,dial:turnDial,power:togglePower,menu:toggleMenu,confirm,playback:togglePlayback,
    display:()=>{if(powered)patch({grid:!settings.grid})},
    focus:()=>{if(powered){if(settings.autofocus)focusAt();else patch({focus:settings.focus>=100?1:Math.min(100,settings.focus+1)})}},
  }
  const actions:PhysicalCameraActions={...rawActions,...Object.fromEntries(Object.entries(rawActions).map(([key,action])=>[key,()=>{if(performance.now()>=bodyClickBlocked.current)action()}])),
    screen:(u:number,v:number)=>{if(performance.now()>=bodyClickBlocked.current)touchScreen(u,v)}
  }
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if(guideIndex!==null)return
      const target=e.target as HTMLElement|null
      if(target?.closest('input,select,textarea,[contenteditable]')||e.code==='Space'&&(e.repeat||target?.closest('button,a')))return
      if(e.key==='Escape'){setScreenMode('live');stopTimer();return}
      if(screenMode!=='live'&&e.code!=='Space')return
      if(e.code==='Space'){e.preventDefault();requestCapture()}
      else if(e.key.toLowerCase()==='w'){e.preventDefault();move(.55,0)}
      else if(e.key.toLowerCase()==='s'){e.preventDefault();move(-.55,0)}
      else if(e.key.toLowerCase()==='a'){e.preventDefault();move(0,-.55)}
      else if(e.key.toLowerCase()==='d'){e.preventDefault();move(0,.55)}
      else if(e.key==='ArrowLeft'){e.preventDefault();pan(16,0)}
      else if(e.key==='ArrowRight'){e.preventDefault();pan(-16,0)}
      else if(e.key==='ArrowUp'){e.preventDefault();pan(0,16)}
      else if(e.key==='ArrowDown'){e.preventDefault();pan(0,-16)}
      else if(e.key.toLowerCase()==='f')focusAt()
      else if(e.key.toLowerCase()==='q')move(0,0,.3)
      else if(e.key.toLowerCase()==='e')move(0,0,-.3)
    }
    window.addEventListener('keydown',keys);return()=>window.removeEventListener('keydown',keys)
  })
  function pointerDown(e:ReactPointerEvent<HTMLDivElement>){
    if(!powered||screenMode!=='live')return
    e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,distance:0}
  }
  function pointerMove(e:ReactPointerEvent<HTMLDivElement>){
    if(!drag.current)return
    const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y
    drag.current.distance+=Math.abs(dx)+Math.abs(dy);drag.current.x=e.clientX;drag.current.y=e.clientY
    if(drag.current.distance>3)pan(dx,dy)
  }
  function pointerUp(e:ReactPointerEvent<HTMLDivElement>){
    if(!drag.current)return
    if(drag.current.distance<5){
      const rect=e.currentTarget.getBoundingClientRect(),w=Math.min(rect.width,rect.height*1.5),h=w/1.5
      const x=(e.clientX-rect.left-(rect.width-w)/2)/w*2-1,y=1-(e.clientY-rect.top-(rect.height-h)/2)/h*2
      if(Math.abs(x)<=1&&Math.abs(y)<=1&&settings.autofocus)focusAt(x,y)
    }
    drag.current=null
  }
  function finderMenuTap(e:ReactPointerEvent<HTMLDivElement>){
    const rect=e.currentTarget.getBoundingClientRect(),w=Math.min(rect.width,rect.height*1.5),h=w/1.5
    const u=(e.clientX-rect.left-(rect.width-w)/2)/w,v=(e.clientY-rect.top-(rect.height-h)/2)/h
    touchScreen(u,v)
  }
  function bodyDown(e:ReactPointerEvent<HTMLDivElement>){
    if(view!=='body'||!powered||screenMode!=='live'||e.button!==0)return
    drag.current={x:e.clientX,y:e.clientY,distance:0}
  }
  function bodyMove(e:ReactPointerEvent<HTMLDivElement>){
    if(view!=='body'||!drag.current)return
    pointerMove(e)
  }
  function bodyEnd(){
    if(view!=='body'||!drag.current)return
    if(drag.current.distance>4)bodyClickBlocked.current=performance.now()+250
    drag.current=null
  }
  const heading=((Math.round(pose.yaw*180/Math.PI)%360)+360)%360
  const menuText=screenMode==='menu'?['MENÚ · '+(firmwarePages.find(p=>p.id===menuPage)?.label??'Captura'),...(menuPage==='capture'?['Modo: '+settings.mode+' · '+modeNames[settings.mode],'Temporizador: '+settings.timer+' s','Dial: '+({aperture:'Apertura',shutter:'Velocidad',iso:'ISO'}[dialTarget])]:menuPage==='exposure'?['Apertura: f/'+exposure.aperture,'Velocidad: '+shutterLabel(exposure.shutter),'ISO: '+settings.iso]:menuPage==='optics'?['Objetivo: '+lens.name,'Distancia focal: '+settings.focal+' mm','Balance de blancos: '+settings.whiteBalance+' K']:menuPage==='display'?['Rejilla: '+(settings.grid?'Activada':'Desactivada'),'Vista: '+(view==='body'?'Cuerpo':'Visor'),'Enfoque: '+(settings.autofocus?'AF':'MF')]:['Sonido: '+(settings.sound?'Activado':'Desactivado'),'Restablecer: valores de fábrica','Galería: '+photos.length+'/12 fotografías']),'DIAL: cambiar página  ·  OK: seleccionar']:screenMode==='playback'?['REPRODUCCIÓN',photos.length?photos.length+' fotografías':'Sin fotografías','Pulsa MENU o PLAY para volver']:['VISTA EN DIRECTO']
  const meter=clamp(exposure.meter,-3,3)
  const live=powered&&screenMode==='live'
  return <main className="lab lab-workbench sim-lab">
    <header className="lab-nav">{brand}<div className="lab-title"><span>EXPERIENCIA 001</span><strong>La cámara fotográfica</strong></div><Link to="/" className="back-link" aria-label="Volver al catálogo"><ArrowLeft size={17}/><span>Catálogo</span></Link></header>
    <div className="sim-grid">
      <section className="sim-stage" aria-label="Simulador fotográfico">
        <div className="sim-stage-bar"><div><span className="sim-live-dot" data-on={live}/><strong>{sceneInfo.name}</strong><span className="sim-stage-sub">{view==='finder'?'Visor digital':'Cuerpo de cámara'}</span></div><div className="sim-view-toggle">{live&&<button type="button" aria-label="Mostrar histograma" title="Histograma en directo" aria-pressed={histogram} onClick={()=>setHistogram(v=>!v)}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 3v18h18M5 17l4-8 3 5 3-9 5 12"/></svg><span className="histogram-label">Histograma</span></button>}<button type="button" aria-pressed={view==='finder'} onClick={()=>setView('finder')}><Focus size={16}/> Visor</button><button type="button" aria-pressed={view==='body'} onClick={()=>setView('body')}><Camera size={16}/> Cámara</button></div></div>
        <div className="sim-screen">
          <div className="sim-canvas" data-view={view} onPointerDownCapture={bodyDown} onPointerMoveCapture={bodyMove} onPointerUpCapture={bodyEnd} onPointerLeave={bodyEnd} onPointerCancel={bodyEnd} onWheel={e=>{if(view==='body'&&powered&&screenMode==='live')move(e.deltaY<0?.6:-.6,0)}}><Scene rearView controlsEnabled={false}><LiveCapture settings={settings} scenario={scenario} pose={pose} view={view} powered={powered} screenMode={screenMode} captureId={captureId} focusRequest={focusRequest} onFocus={focusResult} onCapture={savePhoto} histogram={histogram} onHistogram={setAnalysis} onError={captureError} actions={actions} photo={review?.image} menuText={menuText} dialAngle={dialAngle} pressed={pressed} observerAngle={observerAngle} menuSelection={menuSelection} menuPage={menuPage}/></Scene></div>
          {view==='finder'&&live&&<div className="finder-interaction" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={()=>{drag.current=null}} onWheel={e=>move(e.deltaY<0?.6:-.6,0)}>
            <div className="finder-frame">
              {settings.grid&&<div className="finder-thirds" aria-hidden="true"/>}
              <span className="finder-corner tl"/><span className="finder-corner tr"/><span className="finder-corner bl"/><span className="finder-corner br"/>
              <div className="finder-top"><button type="button" className="finder-touch-button" aria-label="Abrir menú en visor" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={toggleMenu}><InstrumentIcon name="system" size={19}/></button><span>{settings.mode} · {settings.autofocus?'AF':'MF'}</span><span>{settings.focal} mm</span><span>3:2</span><button type="button" className="finder-touch-button" aria-label="Abrir galería en visor" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={togglePlayback}><InstrumentIcon name="playback" size={19}/></button></div>
              <div className="finder-bottom"><strong>{shutterLabel(exposure.shutter)}</strong><strong>F{exposure.aperture}</strong><strong>ISO {settings.iso}</strong><span>{settings.whiteBalance} K</span></div>
              <div className="focus-reticle" style={{left:(focusPoint?.x??50)+'%',top:(focusPoint?.y??50)+'%'}} aria-hidden="true"/>
            </div>
          </div>}
          {view==='finder'&&powered&&screenMode!=='live'&&<div className="finder-interaction finder-menu-touch" onPointerUp={finderMenuTap}><div className="finder-frame">{screenMode==='playback'&&review&&<div className="finder-playback-bar">{[{label:'Volver al visor',action:()=>setScreenMode('live')},{label:'Anterior',action:()=>nextReview(-1)},{label:'Siguiente',action:()=>nextReview(1)}].map(({label,action})=><button type="button" key={label} onPointerUp={e=>e.stopPropagation()} onClick={action}>{label}</button>)}</div>}</div></div>}
          {view==='body'&&<><div className="body-hint">Arrastra para orientar · toca la LCD o los controles físicos.</div><div className="sim-observer" aria-label="Ángulo de observación"><span>Ver el cuerpo</span><button type="button" aria-label="Observar lado izquierdo" onClick={()=>setObserverAngle(a=>a+Math.PI/4)}><ChevronLeft size={17}/></button><button type="button" aria-label="Observar pantalla posterior" onClick={()=>setObserverAngle(0)}><InstrumentIcon name="display" size={17}/></button><button type="button" aria-label="Observar lado derecho" onClick={()=>setObserverAngle(a=>a-Math.PI/4)}><ChevronRight size={17}/></button></div></>}
          {live&&<div className="sim-movement" aria-label="Mover cámara"><button type="button" aria-label="Avanzar" onClick={()=>move(.65,0)}><ArrowUp size={17}/></button><button type="button" aria-label="Desplazar a la izquierda" onClick={()=>move(0,-.65)}><ArrowLeft size={17}/></button><button type="button" aria-label="Retroceder" onClick={()=>move(-.65,0)}><ArrowDown size={17}/></button><button type="button" aria-label="Desplazar a la derecha" onClick={()=>move(0,.65)}><ArrowRight size={17}/></button></div>}
          <AnimatePresence>{pressed&&!reduced&&<motion.div className="shutter-flash" initial={{opacity:.75}} animate={{opacity:0}} exit={{opacity:0}} transition={{duration:.16}}/>}{countdown>0&&<motion.div className="sim-countdown" key={countdown} initial={{opacity:0,scale:reduced?1:1.2}} animate={{opacity:1,scale:1}} exit={{opacity:0}}>{countdown}</motion.div>}</AnimatePresence>
          {live&&<div className="sim-position" data-heading={heading} data-position={pose.x.toFixed(2)+','+pose.y.toFixed(2)+','+pose.z.toFixed(2)}><svg width="27" height="27" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" opacity=".6"/><g transform={'rotate('+heading+' 14 14)'}><path d="M14 3 18 17 14 14 10 17Z" fill="#c4ed9a"/></g></svg><span>{heading}° · {Math.round(pose.pitch*180/Math.PI)}°<small>X {pose.x.toFixed(1)} · Z {pose.z.toFixed(1)} m</small></span><div><button type="button" aria-label="Elevar cámara" onClick={()=>move(0,0,.3)}>+</button><button type="button" aria-label="Bajar cámara" onClick={()=>move(0,0,-.3)}>−</button></div></div>}
          {live&&histogram&&<div className="live-analysis-wrap"><PhotoAnalysisPanel analysis={analysis} live/></div>}
          <div className="sim-notice" aria-live="polite">{notice}</div>
        </div>
        <div className="sim-stage-foot"><span>{view==='finder'?'Arrastra para mirar · toca para enfocar · WASD para desplazarte':'Arrastra para apuntar · WASD para moverte · cambia el ángulo para ver los botones'}</span><button type="button" onClick={()=>{setPose({...initialPose,pitch:scenario==='astro'?(recipe.id==='moon'?Math.atan2(24,Math.hypot(15,133)):.26):0,yaw:scenario==='astro'?(recipe.id==='moon'?Math.atan2(15,133):.1):0});setObserverAngle(0);setFocusPoint(null);setFocusRequest(null)}}><RotateCcw size={15}/> Restablecer vista</button></div>
      </section>
      <aside className="sim-panel" aria-label="Controles de la cámara">
        <div className="sim-device-head"><div><strong>M–01</strong><small>{powered?'Cámara encendida':'Cámara apagada'}</small></div><button type="button" aria-label={powered?'Apagar cámara':'Encender cámara'} title={powered?'Apagar cámara':'Encender cámara'} aria-pressed={powered} onClick={togglePower}><Power size={21}/></button></div>
        <div className="sim-device-tabs"><button type="button" aria-pressed={screenMode==='live'} disabled={!powered} onClick={()=>{stopTimer();setScreenMode('live')}}><Camera size={16}/> Captura</button><button type="button" aria-pressed={screenMode==='menu'} disabled={!powered} onClick={toggleMenu}><Menu size={16}/> Menú</button><button type="button" aria-pressed={screenMode==='playback'} disabled={!powered} onClick={togglePlayback}><Image size={16}/> Galería</button></div>
        <div className="sim-panel-reading">
          <InstrumentPicker<SceneId> label="Escenario" icon={scenario} value={scenario} options={scenarios.map(s=>({value:s.id,label:s.name,icon:s.id,detail:s.id==='astro'?'Cielo profundo':undefined}))} onChange={chooseScene} wide/>
          <p className="sim-help">{sceneInfo.description}</p>
          {powered&&screenMode==='live'&&<section className="sim-recipe" aria-label="Presets y guía fotográfica">
            <div className="sim-recipe-head"><InstrumentIcon name={scenario} size={22}/><div><small>Configuración recomendada</small><strong>{recipe.title}</strong></div><span data-applied={recipeActive}>{recipeActive?'Aplicada':'Personalizada'}</span></div>
            {sceneRecipes.length>1&&<div className="sim-recipe-options">{sceneRecipes.map(p=><button type="button" key={p.id} aria-pressed={recipe.id===p.id} onClick={()=>{setGuideIndex(null);setRecipeId(p.id)}}>{p.title}</button>)}</div>}
            <p>{recipe.goal}</p>
            <div className="sim-recipe-values"><span>f/{recipe.settings.aperture}</span><span>{shutterLabel(recipe.settings.shutter)}</span><span>ISO {recipe.settings.iso}</span></div>
            <div className="sim-recipe-actions"><button type="button" onClick={()=>applySelectedRecipe(recipe)}><InstrumentIcon name="check" size={17}/> Aplicar preset</button><button type="button" onClick={startGuide}><InstrumentIcon name="focus" size={17}/> Guía paso a paso</button></div>
            {recipe.note&&<small className="sim-recipe-note">{recipe.note}</small>}
          </section>}
          {!powered?<p className="sim-off-text">Enciende la cámara para utilizar el visor y los controles.</p>:screenMode==='live'?<>
            <div className="sim-section-title"><span>Modo de exposición</span><small>{modeNames[settings.mode]}</small></div>
            <div className="exposure-modes">{exposureModes.map(m=><button type="button" key={m} aria-label={m+' · '+modeNames[m]} aria-pressed={settings.mode===m} onClick={()=>patch({mode:m})}>{m}</button>)}</div>
            <InstrumentPicker<LensId> label="Objetivo" icon="lens" value={settings.lens} options={lenses.map(l=>({value:l.id,label:l.name,icon:(l.id==='wide'?'wide':l.id==='tele'||l.id==='zoom'?'tele':'lens') as Glyph}))} onChange={id=>setSettings(s=>changeLens(s,id))} wide/>
            {lens.min!==lens.max&&<Parameter label="Distancia focal" value={settings.focal+' mm'}><input aria-label="Distancia focal" type="range" min={lens.min} max={lens.max} value={settings.focal} onChange={e=>patch({focal:Number(e.target.value)})}/></Parameter>}
            <div className="sim-param-grid">
              <InstrumentPicker<number> label="Apertura" icon="aperture" value={exposure.aperture} disabled={settings.mode==='S'||settings.mode==='P'} options={apertures.filter(a=>a>=lens.aperture).map(a=>({value:a,label:'f/'+a}))} onChange={a=>{patch({aperture:a});setDialTarget('aperture')}}/>
              <InstrumentPicker<number> label="Velocidad de obturación" icon="shutter" value={exposure.shutter} disabled={settings.mode==='A'||settings.mode==='P'} options={shutterSpeeds.map(s=>({value:s,label:shutterLabel(s)}))} onChange={s=>{patch({shutter:s});setDialTarget('shutter')}}/>
              <InstrumentPicker<number> label="ISO" icon="iso" value={settings.iso} options={isoValues.map(i=>({value:i,label:'ISO '+i}))} onChange={i=>{patch({iso:i});setDialTarget('iso')}}/>
              <InstrumentPicker<number> label="Balance de blancos" icon="wb" value={settings.whiteBalance} options={[2800,3400,4500,5500,6500,7500].map(t=>({value:t,label:t+' K',icon:t<4000?'wb':t>6000?'night':'sunset'}))} onChange={t=>patch({whiteBalance:t})}/>
            </div>
            <div className="sim-meter"><div className="sim-section-title"><span>Exposímetro</span><strong>{exposure.meter>0?'+':''}{exposure.meter.toFixed(1)} EV</strong></div><div className="meter-scale"><div className="meter-ticks"/><i style={{left:(meter+3)/6*100+'%'}}/></div><div className="meter-labels"><span>−3</span><span>0</span><span>+3</span></div></div>
            {settings.mode!=='M'&&<Parameter label="Compensación" value={settings.compensation.toFixed(1)+' EV'}><input aria-label="Compensación de exposición" type="range" min={-3} max={3} step={.5} value={settings.compensation} onChange={e=>patch({compensation:Number(e.target.value)})}/></Parameter>}
            <div className="sim-focus-head"><span>Enfoque · {settings.focus>=100?'∞':settings.focus.toFixed(1)+' m'}</span><div><button type="button" aria-pressed={settings.autofocus} onClick={()=>{patch({autofocus:true});focusAt()}}>AF</button><button type="button" aria-pressed={!settings.autofocus} onClick={()=>{setFocusRequest(null);setFocusPoint(null);patch({autofocus:false})}}>MF</button></div></div>
            {!settings.autofocus&&<Parameter label="Distancia de enfoque"><input aria-label="Distancia de enfoque" type="range" min={.5} max={100} step={.5} value={Math.min(settings.focus,100)} onChange={e=>patch({focus:Number(e.target.value)})}/></Parameter>}
            <p className="sim-help">{settings.mode==='M'?'Ajusta apertura, velocidad e ISO hasta equilibrar la exposición.':settings.mode==='A'?'Tú eliges la apertura; la cámara ajusta la velocidad.':settings.mode==='S'?'Tú eliges la velocidad; la cámara ajusta la apertura.':'La cámara propone apertura y velocidad; puedes ajustar ISO y compensación.'}</p>
          </>:screenMode==='menu'?<>
            <div className="sim-menu-tabs">{firmwarePages.map(p=><button key={p.id} type="button" aria-pressed={menuPage===p.id} onClick={()=>{setMenuPage(p.id);setMenuSelection(0)}}><InstrumentIcon name={p.icon} size={16}/>{p.label}</button>)}</div>
            {menuPage==='capture'&&<><InstrumentPicker<ExposureMode> label="Modo" icon="mode" value={settings.mode} options={exposureModes.map(m=>({value:m,label:m+' · '+modeNames[m]}))} onChange={mode=>patch({mode})} wide/><InstrumentPicker<number> label="Temporizador" icon="timer" value={settings.timer} options={[0,2,5,10].map(t=>({value:t,label:t?t+' segundos':'Desactivado'}))} onChange={timer=>patch({timer})} wide/><InstrumentPicker<'aperture'|'shutter'|'iso'> label="Función del dial" icon="dial" value={dialTarget} options={[{value:'aperture',label:'Apertura',icon:'aperture'},{value:'shutter',label:'Velocidad',icon:'shutter'},{value:'iso',label:'Sensibilidad ISO',icon:'iso'}]} onChange={setDialTarget} wide/></>}
            {menuPage==='exposure'&&<>{['Apertura','Velocidad','ISO'].map((label,i)=><button key={label} type="button" className="sim-menu-option" onClick={()=>activateMenuRow('exposure',i)}><InstrumentIcon name={(['aperture','shutter','iso'] as const)[i]}/>{label}<strong>{['f/'+exposure.aperture,shutterLabel(exposure.shutter),String(settings.iso)][i]}</strong></button>)}</>}
            {menuPage==='optics'&&<>{['Objetivo','Focal','Balance de blancos'].map((label,i)=><button key={label} type="button" className="sim-menu-option" onClick={()=>activateMenuRow('optics',i)}><InstrumentIcon name={(['lens','tele','wb'] as const)[i]}/>{label}<strong>{[lens.name,settings.focal+' mm',settings.whiteBalance+' K'][i]}</strong></button>)}</>}
            {menuPage==='display'&&<><button className="sim-menu-option" type="button" aria-pressed={settings.grid} onClick={()=>patch({grid:!settings.grid})}><Grid2X2 size={18}/> Rejilla de composición <strong>{settings.grid?'Sí':'No'}</strong></button><button className="sim-menu-option" type="button" onClick={()=>setView(v=>v==='body'?'finder':'body')}><InstrumentIcon name="display"/> Vista de cámara <strong>{view==='body'?'Cuerpo':'Visor'}</strong></button><button className="sim-menu-option" type="button" aria-pressed={settings.autofocus} onClick={()=>patch({autofocus:!settings.autofocus})}><InstrumentIcon name="focus"/> Enfoque <strong>{settings.autofocus?'AF':'MF'}</strong></button><p className="sim-help">La cuadrícula no aparece en la fotografía.</p></>}
            {menuPage==='system'&&<><button className="sim-menu-option" type="button" aria-pressed={settings.sound} onClick={()=>patch({sound:!settings.sound})}><InstrumentIcon name="sound"/> Sonido de disparo <strong>{settings.sound?'Sí':'No'}</strong></button><button className="sim-menu-option" type="button" onClick={()=>{setSettings({...defaultSettings});setDialTarget('aperture');notify('Ajustes restablecidos')}}><RotateCcw size={16}/> Restablecer ajustes</button><button className="sim-menu-option" type="button" onClick={()=>setScreenMode('playback')}><InstrumentIcon name="playback"/> Galería <strong>{photos.length}/12</strong></button></>}
            <button className="sim-menu-return" type="button" onClick={()=>setScreenMode('live')}>Volver al visor <ChevronRight size={15}/></button>
          </>:<>
            <div className="sim-section-title"><span>Fotografías de esta sesión</span><strong>{photos.length}/12</strong></div>
            {review?<><img className="sim-review" src={review.image} alt={'Fotografía de '+review.scene}/><div className="sim-review-meta"><strong>{review.scene}</strong><span>{review.focal} mm · f/{review.aperture} · {shutterLabel(review.shutter)} · ISO {review.iso}</span><span>{review.mode} · {review.whiteBalance} K · Enfoque {review.focus>=100?'∞':review.focus.toFixed(1)+' m'}</span></div><div className="sim-review-actions"><button type="button" aria-label="Fotografía anterior" onClick={()=>nextReview(-1)}><ChevronLeft size={19}/></button><button type="button" aria-label="Descargar fotografía" onClick={downloadReview}><Download size={19}/></button><button type="button" aria-label="Eliminar fotografía" onClick={removeReview}><Trash2 size={19}/></button><button type="button" aria-label="Fotografía siguiente" onClick={()=>nextReview(1)}><ChevronRight size={19}/></button></div><div className="sim-filmstrip">{photos.map(p=><button type="button" key={p.id} aria-label={'Ver fotografía '+p.id} aria-pressed={review.id===p.id} onClick={()=>setReviewId(p.id)}><img src={p.image} alt=""/></button>)}</div><div className="photo-compare-actions"><button type="button" aria-pressed={referenceId===review.id} onClick={()=>setReferenceId(referenceId===review.id?null:review.id)}><InstrumentIcon name="check" size={16}/>{referenceId===review.id?'Quitar referencia':'Fijar como referencia'}</button>{reference&&reference.id!==review.id&&<button type="button" onClick={()=>setReferenceId(null)}>Cerrar comparación</button>}</div>
            {reference&&reference.id!==review.id&&<section className="photo-comparison" aria-label="Comparación de fotografías"><div><figure><img src={reference.image} alt="Fotografía de referencia"/><figcaption>A · Referencia<br/>f/{reference.aperture} · {shutterLabel(reference.shutter)} · ISO {reference.iso}</figcaption></figure><figure><img src={review.image} alt="Fotografía seleccionada"/><figcaption>B · Actual<br/>f/{review.aperture} · {shutterLabel(review.shutter)} · ISO {review.iso}</figcaption></figure></div><p><strong>{comparison!==null&&comparison>0?'+':''}{comparison?.toFixed(1)} EV</strong> de diferencia por ajustes de exposición (B respecto a A). No mide cambios de luz ni encuadre.</p>{reference.scene!==review.scene&&<small>Escenarios distintos: la comparación de luminosidad no es directa.</small>}</section>}
            <PhotoAnalysisPanel analysis={review.analysis}/></>:<p className="sim-off-text">Aún no hay fotografías. Regresa a captura y utiliza el disparador.</p>}
            <p className="sim-help">Las imágenes se conservan durante esta sesión, incluso al regresar a Anatomía. Descárgalas antes de recargar. Al llenar la memoria, elimina una foto para seguir disparando.</p>
          </>}
        </div>
        <div className="sim-device-foot"><button type="button" title="Enfoque automático" aria-label="Enfoque automático" disabled={!live} onClick={()=>focusAt()}><Focus size={20}/></button><button type="button" className="sim-shutter" aria-label={countdown?'Cancelar temporizador':'Disparar fotografía'} disabled={!powered||busy} onClick={requestCapture}>{countdown?<X size={23}/>:<Camera size={23}/>}<span>{countdown?'Cancelar':busy?'Guardando':'Disparar'}</span></button><button type="button" title="Revisar fotografías" aria-label="Revisar fotografías" disabled={!powered} onClick={togglePlayback}><Image size={20}/><small>{photos.length}</small></button></div>
      </aside>
    </div>
    <section className="lab-controls sim-controls" aria-label="Controles del laboratorio">
      <div className="mode-switch">{([{id:'explore',name:'Explorar',Icon:Box},{id:'anatomy',name:'Desensamblar',Icon:Layers},{id:'optics',name:'Óptica',Icon:Aperture}] as const).map(({id,name,Icon})=><button key={id} type="button" aria-pressed={false} onClick={()=>onExit(id)}><Icon size={19}/><span>{name}</span></button>)}<button type="button" aria-pressed={true} onClick={()=>{setView('finder');setScreenMode('live')}}><Camera size={19}/><span>Probar</span></button></div>
      <span className="sim-disclaimer">Simulación didáctica · exposición, enfoque y movimiento aproximados.</span>
    </section>
    {guideIndex!==null&&powered&&screenMode==='live'&&<SceneGuide recipe={recipe} steps={steps} index={guideIndex} onClose={()=>setGuideIndex(null)} onPrevious={()=>setGuideIndex(i=>Math.max(0,(i??0)-1))} onNext={()=>{if(guideIndex===steps.length-1){setGuideIndex(null);notify('Recorrido completado · prueba tu fotografía');document.querySelector<HTMLButtonElement>('.sim-shutter')?.focus({preventScroll:true})}else setGuideIndex(guideIndex+1)}} onApply={()=>applyStep(steps[guideIndex])}/>}
  </main>
}
